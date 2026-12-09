use std::{
    collections::HashMap,
    fs,
    path::{Path, PathBuf},
    process,
    time::Duration,
};

use serde::Deserialize;
use sha2::{Digest, Sha256};
use sqlx::{postgres::PgPoolOptions, PgPool};
use tadzkira_api::{
    config::AppConfig,
    ensure_configured_admin,
    tajweed::{parse_tajweed_markup, transliterate_arabic_to_latin},
};
use uuid::Uuid;

const PP_SURYALAYA_SOURCE_ID: &str = "11111111-1111-4111-8111-111111111101";
const KEMENAG_RI_SOURCE_ID: &str = "11111111-1111-4111-8111-111111111102";
const OFFICIAL_VERIFIED_SOURCE_ID: &str = "11111111-1111-4111-8111-111111111103";

#[derive(Debug, Deserialize)]
struct MyQuranSurahResponse {
    data: Vec<MyQuranSurahItem>,
}

#[derive(Debug, Deserialize)]
struct MyQuranSurahItem {
    number: String,
    #[serde(default)]
    name_id: String,
    #[serde(default)]
    name_short: String,
    #[serde(default)]
    translation_id: String,
    #[serde(default)]
    revelation_id: String,
}

#[derive(Debug, Deserialize)]
struct AlQuranCloudResponse {
    data: AlQuranCloudData,
}

#[derive(Debug, Deserialize)]
struct AlQuranCloudData {
    surahs: Vec<AlQuranCloudSurah>,
}

#[derive(Debug, Deserialize)]
struct AlQuranCloudSurah {
    number: i32,
    #[serde(default)]
    name: String,
    #[serde(default, rename = "revelationType")]
    revelation_type: String,
    ayahs: Vec<AlQuranCloudAyah>,
}

#[derive(Debug, Deserialize)]
struct AlQuranCloudAyah {
    number: i32,
    text: String,
    #[serde(rename = "numberInSurah")]
    number_in_surah: i32,
}

#[derive(Debug, Deserialize)]
struct MyQuranDoaResponse {
    data: Vec<MyQuranDoaItem>,
}

#[derive(Debug, Deserialize)]
struct MyQuranDoaItem {
    #[serde(default)]
    doa: Option<String>,
    #[serde(default)]
    ayat: Option<String>,
    #[serde(default)]
    latin: Option<String>,
    #[serde(default)]
    artinya: Option<String>,
    #[serde(default)]
    judul: Option<String>,
    #[serde(default)]
    source: Option<String>,
}

fn sanitize_sqlx_error(context: &str, err: &sqlx::Error) -> String {
    match err {
        sqlx::Error::Io(io_err) => format!(
            "{context} (kategori: {:?} pada port target). Pastikan layanan PostgreSQL aktif dan mengizinkan koneksi dari jaringan ini.",
            io_err.kind()
        ),
        sqlx::Error::PoolTimedOut => format!(
            "{context} (kategori: PoolTimedOut pada port target). Pastikan layanan PostgreSQL aktif dan mengizinkan koneksi dari jaringan ini."
        ),
        sqlx::Error::Tls(_) => format!(
            "{context} (kategori: TlsError). Periksa pengaturan SSL/TLS server PostgreSQL."
        ),
        sqlx::Error::Database(db_err) => format!(
            "{context} (kode DB: {:?}): {}",
            db_err.code(),
            db_err.message()
        ),
        _ => format!("{context} (gagal operasi PostgreSQL; periksa konfigurasi koneksi target)."),
    }
}

fn seed_cache_dir() -> PathBuf {
    let local = Path::new("target/seed-cache");
    if local.exists() {
        return local.to_path_buf();
    }
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target/seed-cache")
}

fn load_json_file<T: serde::de::DeserializeOwned>(path: &Path) -> Result<T, String> {
    let raw = fs::read_to_string(path)
        .map_err(|e| format!("Gagal membaca file seed {}: {}", path.display(), e))?;
    serde_json::from_str(&raw)
        .map_err(|e| format!("Gagal mem-parse JSON seed {}: {}", path.display(), e))
}

fn normalize_revelation_place(myquran_val: &str, alquran_val: &str) -> &'static str {
    let combined = format!(
        "{} {}",
        myquran_val.trim().to_ascii_lowercase(),
        alquran_val.trim().to_ascii_lowercase()
    );
    if combined.contains("makk") || combined.contains("mecc") {
        "Makkiyah"
    } else {
        "Madaniyah"
    }
}

fn map_dua_category(source: &str) -> &'static str {
    match source.trim().to_ascii_lowercase().as_str() {
        "quran" => "Al-Qur'an",
        "hadits" => "Hadits",
        "pilihan" => "Doa Pilihan",
        "harian" => "Doa Harian",
        "ibadah" => "Doa Ibadah",
        "haji" => "Doa Haji & Umrah",
        _ => "Doa Lainnya",
    }
}

fn deterministic_dua_uuid(index: usize, title: &str) -> Uuid {
    let mut hasher = Sha256::new();
    hasher.update(format!("tadzkira-doa:{index}:{}", title.trim()).as_bytes());
    let digest = hasher.finalize();
    let mut bytes = [0u8; 16];
    bytes.copy_from_slice(&digest[..16]);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    Uuid::from_bytes(bytes)
}

async fn upsert_reference_sources(pool: &PgPool) -> Result<(), sqlx::Error> {
    let sources = [
        (
            Uuid::parse_str(PP_SURYALAYA_SOURCE_ID).expect("valid PP Suryalaya UUID"),
            "PP_SURYALAYA",
            "Pustaka Amaliah TQN Pondok Pesantren Suryalaya",
            "Syekh Ahmad Shohibulwafa Tajul Arifin (Abah Anom)",
            "Rujukan Resmi Pondok Pesantren Suryalaya, Tasikmalaya",
            "Sumber otoritatif tunggal untuk Amaliah TQN dan Sholat Sunnah Abah Anom",
        ),
        (
            Uuid::parse_str(KEMENAG_RI_SOURCE_ID).expect("valid Kemenag UUID"),
            "KEMENAG_RI",
            "Mushaf Al-Qur'an Standar Indonesia & Kumpulan Doa Kemenag RI",
            "Lajnah Pentashihan Mushaf Al-Qur'an Kemenag RI",
            "LPMQ Kementerian Agama Republik Indonesia & MyQuran v2",
            "Teks Arab Uthmani Tajweed, terjemahan Bahasa Indonesia, dan 108 Doa Harian",
        ),
        (
            Uuid::parse_str(OFFICIAL_VERIFIED_SOURCE_ID).expect("valid Official UUID"),
            "OFFICIAL_VERIFIED",
            "Kitab Maulid Nabi Muhammad S.A.W. Terverifikasi",
            "Ulama Ahlussunnah wal Jamaah",
            "Kitab Maulid Al-Barzanji, Ad-Diba'i, dan Simthud Durar",
            "Rujukan resmi teks Maulid Nabi S.A.W.",
        ),
    ];

    for (id, code, title, author, citation, note) in sources {
        sqlx::query(
            "INSERT INTO reference_sources
             (id, authority_code, title, author_or_mursyid, citation_details, verification_note, is_verified)
             VALUES ($1, $2, $3, $4, $5, $6, TRUE)
             ON CONFLICT (id) DO UPDATE
               SET authority_code = EXCLUDED.authority_code,
                   title = EXCLUDED.title,
                   author_or_mursyid = EXCLUDED.author_or_mursyid,
                   citation_details = EXCLUDED.citation_details,
                   verification_note = EXCLUDED.verification_note,
                   is_verified = TRUE",
        )
        .bind(id)
        .bind(code)
        .bind(title)
        .bind(author)
        .bind(citation)
        .bind(note)
        .execute(pool)
        .await?;
    }

    Ok(())
}

async fn seed_quran(pool: &PgPool, cache_dir: &Path) -> Result<(usize, usize), String> {
    let myquran_surahs: MyQuranSurahResponse = load_json_file(&cache_dir.join("myquran-surahs.json"))?;
    let quran_tajweed: AlQuranCloudResponse = load_json_file(&cache_dir.join("quran-tajweed.json"))?;
    let quran_id: AlQuranCloudResponse = load_json_file(&cache_dir.join("quran-id.json"))?;

    let mut meta_map: HashMap<i32, MyQuranSurahItem> = HashMap::new();
    for item in myquran_surahs.data {
        if let Ok(num) = item.number.trim().parse::<i32>() {
            meta_map.insert(num, item);
        }
    }

    let mut id_translation_map: HashMap<(i32, i32), String> = HashMap::new();
    for surah in &quran_id.data.surahs {
        for ayah in &surah.ayahs {
            id_translation_map.insert(
                (surah.number, ayah.number_in_surah),
                ayah.text.trim().to_string(),
            );
        }
    }

    let mut total_surahs = 0usize;
    let mut ids: Vec<i32> = Vec::with_capacity(6250);
    let mut surah_ids: Vec<i32> = Vec::with_capacity(6250);
    let mut ayah_numbers: Vec<i32> = Vec::with_capacity(6250);
    let mut text_arabics: Vec<String> = Vec::with_capacity(6250);
    let mut text_plains: Vec<String> = Vec::with_capacity(6250);
    let mut tajweed_spans_col: Vec<serde_json::Value> = Vec::with_capacity(6250);
    let mut transliterations: Vec<String> = Vec::with_capacity(6250);
    let mut translations: Vec<String> = Vec::with_capacity(6250);
    let mut audio_urls: Vec<String> = Vec::with_capacity(6250);

    for surah in &quran_tajweed.data.surahs {
        let meta = meta_map.get(&surah.number);
        let name_arabic = meta
            .map(|m| m.name_short.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| surah.name.trim())
            .to_string();
        let name_latin = meta
            .map(|m| m.name_id.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or("Surah")
            .to_string();
        let name_translation_id = meta
            .map(|m| m.translation_id.trim())
            .filter(|s| !s.is_empty())
            .unwrap_or(&name_latin)
            .to_string();
        let revelation_place = normalize_revelation_place(
            meta.map(|m| m.revelation_id.as_str()).unwrap_or(""),
            &surah.revelation_type,
        );
        let total_ayahs = surah.ayahs.len() as i32;

        sqlx::query(
            "INSERT INTO quran_surahs
             (id, name_arabic, name_latin, name_translation_id, revelation_place, total_ayahs)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (id) DO UPDATE
               SET name_arabic = EXCLUDED.name_arabic,
                   name_latin = EXCLUDED.name_latin,
                   name_translation_id = EXCLUDED.name_translation_id,
                   revelation_place = EXCLUDED.revelation_place,
                   total_ayahs = EXCLUDED.total_ayahs",
        )
        .bind(surah.number)
        .bind(&name_arabic)
        .bind(&name_latin)
        .bind(&name_translation_id)
        .bind(revelation_place)
        .bind(total_ayahs)
        .execute(pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menyimpan surah Al-Qur'an", &e))?;

        total_surahs += 1;

        for ayah in &surah.ayahs {
            let parsed = parse_tajweed_markup(&ayah.text);
            let spans_json = serde_json::to_value(&parsed.tajweed_spans)
                .map_err(|e| format!("Gagal serialisasi tajweed_spans: {e}"))?;
            let translation_id = id_translation_map
                .get(&(surah.number, ayah.number_in_surah))
                .cloned()
                .unwrap_or_default();

            ids.push(ayah.number);
            surah_ids.push(surah.number);
            ayah_numbers.push(ayah.number_in_surah);
            text_arabics.push(parsed.text_arabic);
            text_plains.push(parsed.text_arabic_plain);
            tajweed_spans_col.push(spans_json);
            transliterations.push(parsed.transliteration_id);
            translations.push(translation_id);
            audio_urls.push(format!(
                "https://cdn.islamic.network/quran/audio/128/ar.alafasy/{}.mp3",
                ayah.number
            ));
        }
    }

    let total_ayahs = ids.len();
    for start in (0..total_ayahs).step_by(500) {
        let end = (start + 500).min(total_ayahs);
        sqlx::query(
            "INSERT INTO quran_ayahs
             (id, surah_id, ayah_number, text_arabic, text_arabic_plain, tajweed_spans, transliteration_id, translation_id, audio_url)
             SELECT * FROM UNNEST(
                 $1::int4[],
                 $2::int4[],
                 $3::int4[],
                 $4::text[],
                 $5::text[],
                 $6::jsonb[],
                 $7::text[],
                 $8::text[],
                 $9::text[]
             )
             ON CONFLICT (id) DO UPDATE
               SET surah_id = EXCLUDED.surah_id,
                   ayah_number = EXCLUDED.ayah_number,
                   text_arabic = EXCLUDED.text_arabic,
                   text_arabic_plain = EXCLUDED.text_arabic_plain,
                   tajweed_spans = EXCLUDED.tajweed_spans,
                   transliteration_id = EXCLUDED.transliteration_id,
                   translation_id = EXCLUDED.translation_id,
                   audio_url = EXCLUDED.audio_url",
        )
        .bind(&ids[start..end])
        .bind(&surah_ids[start..end])
        .bind(&ayah_numbers[start..end])
        .bind(&text_arabics[start..end])
        .bind(&text_plains[start..end])
        .bind(&tajweed_spans_col[start..end])
        .bind(&transliterations[start..end])
        .bind(&translations[start..end])
        .bind(&audio_urls[start..end])
        .execute(pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menyimpan batch ayat Al-Qur'an", &e))?;
    }

    Ok((total_surahs, total_ayahs))
}

async fn seed_duas(pool: &PgPool, cache_dir: &Path) -> Result<usize, String> {
    let doa_resp: MyQuranDoaResponse = load_json_file(&cache_dir.join("myquran-doa.json"))?;
    let kemenag_source_id =
        Uuid::parse_str(KEMENAG_RI_SOURCE_ID).expect("valid Kemenag source UUID");
    let mut inserted = 0usize;

    for (idx, item) in doa_resp.data.into_iter().enumerate() {
        let arabic = item.doa.unwrap_or_default().trim().to_string();
        let title = item.judul.unwrap_or_default().trim().to_string();
        let translation = item.artinya.unwrap_or_default().trim().to_string();
        if arabic.is_empty() || title.is_empty() || translation.is_empty() {
            continue;
        }

        let latin_raw = item.latin.unwrap_or_default();
        let transliteration = if !latin_raw.trim().is_empty() {
            latin_raw.trim().to_string()
        } else {
            transliterate_arabic_to_latin(&arabic)
        };
        let benefit_note = item
            .ayat
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_string);
        let category = map_dua_category(item.source.as_deref().unwrap_or("lainnya"));
        let id = deterministic_dua_uuid(idx + 1, &title);
        let sort_order = (idx + 1) as i32;

        sqlx::query(
            "INSERT INTO daily_duas
             (id, reference_source_id, category, sort_order, title, text_arabic, transliteration_id, translation_id, benefit_note, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'published')
             ON CONFLICT (id) DO UPDATE
               SET reference_source_id = EXCLUDED.reference_source_id,
                   category = EXCLUDED.category,
                   sort_order = EXCLUDED.sort_order,
                   title = EXCLUDED.title,
                   text_arabic = EXCLUDED.text_arabic,
                   transliteration_id = EXCLUDED.transliteration_id,
                   translation_id = EXCLUDED.translation_id,
                   benefit_note = EXCLUDED.benefit_note,
                   status = 'published',
                   updated_at = NOW()",
        )
        .bind(id)
        .bind(kemenag_source_id)
        .bind(category)
        .bind(sort_order)
        .bind(&title)
        .bind(&arabic)
        .bind(&transliteration)
        .bind(&translation)
        .bind(benefit_note)
        .execute(pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menyimpan doa harian", &e))?;

        inserted += 1;
    }

    Ok(inserted)
}

async fn run() -> Result<(), String> {
    let config = AppConfig::from_env()?;
    let cache_dir = seed_cache_dir();

    println!("Menghubungkan ke PostgreSQL target...");
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(8))
        .connect(&config.database_url)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal terhubung ke PostgreSQL", &e))?;

    println!("Menjalankan migrasi SQLx...");
    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .map_err(|e| format!("Gagal menjalankan migrasi database: {e}"))?;

    ensure_configured_admin(&pool, &config)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menyinkronkan admin konfigurasi", &e))?;

    upsert_reference_sources(&pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal memperbarui reference_sources", &e))?;

    let (seeded_surahs, seeded_ayahs) = seed_quran(&pool, &cache_dir).await?;
    let seeded_duas = seed_duas(&pool, &cache_dir).await?;

    let ref_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM reference_sources")
        .fetch_one(&pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menghitung reference_sources", &e))?;
    let surah_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM quran_surahs")
        .fetch_one(&pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menghitung quran_surahs", &e))?;
    let ayah_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM quran_ayahs")
        .fetch_one(&pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menghitung quran_ayahs", &e))?;
    let dua_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM daily_duas")
        .fetch_one(&pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menghitung daily_duas", &e))?;
    let tqn_cat_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM tqn_amaliah_categories")
        .fetch_one(&pool)
        .await
        .map_err(|e| sanitize_sqlx_error("Gagal menghitung tqn_amaliah_categories", &e))?;

    println!(
        "Migrasi & seeding selesai: processed=({seeded_surahs} surah, {seeded_ayahs} ayat, {seeded_duas} doa) | DB counts => reference_sources={ref_count}, quran_surahs={surah_count}, quran_ayahs={ayah_count}, daily_duas={dua_count}, tqn_amaliah_categories={tqn_cat_count}"
    );

    Ok(())
}

#[tokio::main]
async fn main() {
    if let Err(msg) = run().await {
        eprintln!("{msg}");
        process::exit(1);
    }
}
