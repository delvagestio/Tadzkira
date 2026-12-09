use axum::{
    extract::{Path, Query, State},
    Json,
};

use crate::{
    error::AppError,
    models::{
        DailyDuaDto, DuaFilterQuery, HealthResponse, MaulidSectionDto, QuranAyahDto,
        QuranSearchQuery, QuranSurahDto, SunnahPrayerGuideDto, SurahDetailResponse,
        TqnCategoryDto, TqnContentDto, TqnFilterQuery,
    },
    state::AppState,
};

/// Healthcheck endpoint verifying API availability and PostgreSQL connectivity.
#[utoipa::path(
    get,
    path = "/api/v1/health",
    responses(
        (status = 200, description = "Service healthy", body = HealthResponse),
        (status = 500, description = "Database connectivity failure", body = crate::error::ErrorBody)
    ),
    tag = "Public"
)]
pub async fn health(State(state): State<AppState>) -> Result<Json<HealthResponse>, AppError> {
    sqlx::query_scalar::<_, i32>("SELECT 1")
        .fetch_one(&state.pool)
        .await?;

    Ok(Json(HealthResponse {
        status: "ok".to_string(),
        database: "connected".to_string(),
    }))
}

/// List all 114 Al-Qur'an Surahs.
#[utoipa::path(
    get,
    path = "/api/v1/quran/surahs",
    responses(
        (status = 200, description = "List of Surahs", body = [QuranSurahDto])
    ),
    tag = "Al-Qur'an"
)]
pub async fn list_surahs(
    State(state): State<AppState>,
) -> Result<Json<Vec<QuranSurahDto>>, AppError> {
    let surahs = sqlx::query_as::<_, QuranSurahDto>(
        "SELECT id, name_arabic, name_latin, name_translation_id, revelation_place, total_ayahs
         FROM quran_surahs
         ORDER BY id ASC",
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(surahs))
}

/// Get a single Surah and all its Ayahs with Tajweed spans.
#[utoipa::path(
    get,
    path = "/api/v1/quran/surahs/{id}",
    params(
        ("id" = i32, Path, description = "Surah number (1..114)")
    ),
    responses(
        (status = 200, description = "Surah metadata and Ayahs", body = SurahDetailResponse),
        (status = 404, description = "Surah not found", body = crate::error::ErrorBody)
    ),
    tag = "Al-Qur'an"
)]
pub async fn get_surah_detail(
    State(state): State<AppState>,
    Path(id): Path<i32>,
) -> Result<Json<SurahDetailResponse>, AppError> {
    if !(1..=114).contains(&id) {
        return Err(AppError::BadRequest("Nomor surah harus antara 1 sampai 114.".to_string()));
    }

    let surah = sqlx::query_as::<_, QuranSurahDto>(
        "SELECT id, name_arabic, name_latin, name_translation_id, revelation_place, total_ayahs
         FROM quran_surahs
         WHERE id = $1",
    )
    .bind(id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or(AppError::NotFound)?;

    let ayahs = sqlx::query_as::<_, QuranAyahDto>(
        "SELECT id, surah_id, ayah_number, text_arabic, tajweed_spans, transliteration_id, translation_id, audio_url
         FROM quran_ayahs
         WHERE surah_id = $1
         ORDER BY ayah_number ASC",
    )
    .bind(id)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(SurahDetailResponse { surah, ayahs }))
}

/// Full-text search across Indonesian translations and transliterations of Al-Qur'an Ayahs.
#[utoipa::path(
    get,
    path = "/api/v1/quran/search",
    params(QuranSearchQuery),
    responses(
        (status = 200, description = "Matching Ayahs", body = [QuranAyahDto])
    ),
    tag = "Al-Qur'an"
)]
pub async fn search_quran(
    State(state): State<AppState>,
    Query(query): Query<QuranSearchQuery>,
) -> Result<Json<Vec<QuranAyahDto>>, AppError> {
    let trimmed = query.q.trim();
    if trimmed.len() < 2 {
        return Err(AppError::BadRequest(
            "Kata kunci pencarian minimal 2 karakter.".to_string(),
        ));
    }

    let limit = query.limit.unwrap_or(30).clamp(1, 100);
    let like_pattern = format!("%{trimmed}%");

    let ayahs = sqlx::query_as::<_, QuranAyahDto>(
        "SELECT id, surah_id, ayah_number, text_arabic, tajweed_spans, transliteration_id, translation_id, audio_url
         FROM quran_ayahs
         WHERE to_tsvector('indonesian', translation_id) @@ plainto_tsquery('indonesian', $1)
            OR translation_id ILIKE $2
            OR transliteration_id ILIKE $2
            OR text_arabic_plain ILIKE $2
         ORDER BY surah_id ASC, ayah_number ASC
         LIMIT $3",
    )
    .bind(trimmed)
    .bind(&like_pattern)
    .bind(limit)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(ayahs))
}

/// List published Doa Harian entries filtered by optional category or keyword.
#[utoipa::path(
    get,
    path = "/api/v1/duas",
    params(DuaFilterQuery),
    responses(
        (status = 200, description = "Published daily supplications", body = [DailyDuaDto])
    ),
    tag = "Doa Harian"
)]
pub async fn list_duas(
    State(state): State<AppState>,
    Query(query): Query<DuaFilterQuery>,
) -> Result<Json<Vec<DailyDuaDto>>, AppError> {
    let category = query
        .category
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && *s != "Semua");
    let search = query
        .q
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| format!("%{s}%"));

    let rows = sqlx::query_as::<_, DailyDuaDto>(
        "SELECT id, reference_source_id, category, sort_order, title, text_arabic, transliteration_id, translation_id, benefit_note, status, updated_at
         FROM daily_duas
         WHERE status = 'published'
           AND ($1::TEXT IS NULL OR category = $1)
           AND ($2::TEXT IS NULL OR title ILIKE $2 OR translation_id ILIKE $2)
         ORDER BY sort_order ASC, title ASC",
    )
    .bind(category)
    .bind(search)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(rows))
}

/// List Amaliah TQN PP Suryalaya cycle categories (DAILY, WEEKLY, MONTHLY).
#[utoipa::path(
    get,
    path = "/api/v1/tqn/categories",
    responses(
        (status = 200, description = "TQN Amaliah categories", body = [TqnCategoryDto])
    ),
    tag = "Amaliah TQN"
)]
pub async fn list_tqn_categories(
    State(state): State<AppState>,
) -> Result<Json<Vec<TqnCategoryDto>>, AppError> {
    let rows = sqlx::query_as::<_, TqnCategoryDto>(
        "SELECT id, name, schedule_cycle, sort_order
         FROM tqn_amaliah_categories
         ORDER BY sort_order ASC",
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(rows))
}

/// List published Amaliah TQN PP Suryalaya contents strictly verified under PP_SURYALAYA.
#[utoipa::path(
    get,
    path = "/api/v1/tqn/contents",
    params(TqnFilterQuery),
    responses(
        (status = 200, description = "Published PP Suryalaya TQN Amaliah contents", body = [TqnContentDto])
    ),
    tag = "Amaliah TQN"
)]
pub async fn list_tqn_contents(
    State(state): State<AppState>,
    Query(query): Query<TqnFilterQuery>,
) -> Result<Json<Vec<TqnContentDto>>, AppError> {
    let category = query
        .category
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty());

    let rows = sqlx::query_as::<_, TqnContentDto>(
        "SELECT c.id, c.category_id, c.reference_source_id, r.authority_code, r.citation_details,
                c.step_order, c.title, c.text_arabic, c.transliteration_id, c.translation_id,
                c.default_repeat_count, c.status, c.updated_at
         FROM tqn_amaliah_contents c
         INNER JOIN reference_sources r ON r.id = c.reference_source_id
         WHERE c.status = 'published'
           AND r.authority_code = 'PP_SURYALAYA'
           AND ($1::TEXT IS NULL OR c.category_id = $1)
         ORDER BY c.category_id ASC, c.step_order ASC",
    )
    .bind(category)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(rows))
}

/// List published Maulid Nabi S.A.W. sections.
#[utoipa::path(
    get,
    path = "/api/v1/maulid/sections",
    responses(
        (status = 200, description = "Published Maulid sections", body = [MaulidSectionDto])
    ),
    tag = "Maulid Nabi"
)]
pub async fn list_maulid_sections(
    State(state): State<AppState>,
) -> Result<Json<Vec<MaulidSectionDto>>, AppError> {
    let rows = sqlx::query_as::<_, MaulidSectionDto>(
        "SELECT id, reference_source_id, book_name, section_order, title, text_arabic, transliteration_id, translation_id, status, updated_at
         FROM maulid_guides
         WHERE status = 'published'
         ORDER BY book_name ASC, section_order ASC",
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(rows))
}

/// List published Sholat Sunnah guides (Abah Anom) verified strictly under PP_SURYALAYA.
#[utoipa::path(
    get,
    path = "/api/v1/sunnah-prayers",
    responses(
        (status = 200, description = "Published Sholat Sunnah guides (Abah Anom)", body = [SunnahPrayerGuideDto])
    ),
    tag = "Sholat Sunnah"
)]
pub async fn list_sunnah_prayers(
    State(state): State<AppState>,
) -> Result<Json<Vec<SunnahPrayerGuideDto>>, AppError> {
    let rows = sqlx::query_as::<_, SunnahPrayerGuideDto>(
        "SELECT g.id, g.reference_source_id, r.authority_code, r.citation_details,
                g.sort_order, g.prayer_name, g.rakaat_count, g.recommended_time,
                g.niat_arabic, g.niat_latin, g.niat_translation_id, g.procedure_steps,
                g.status, g.updated_at
         FROM sunnah_prayer_guides g
         INNER JOIN reference_sources r ON r.id = g.reference_source_id
         WHERE g.status = 'published'
           AND r.authority_code = 'PP_SURYALAYA'
         ORDER BY g.sort_order ASC, g.prayer_name ASC",
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(rows))
}
