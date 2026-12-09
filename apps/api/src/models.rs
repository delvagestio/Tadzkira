use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use utoipa::{IntoParams, ToSchema};
use uuid::Uuid;

#[derive(Debug, Serialize, ToSchema)]
pub struct HealthResponse {
    pub status: String,
    pub database: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct QuranSurahDto {
    pub id: i32,
    pub name_arabic: String,
    pub name_latin: String,
    pub name_translation_id: String,
    pub revelation_place: String,
    pub total_ayahs: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct QuranAyahDto {
    pub id: i32,
    pub surah_id: i32,
    pub ayah_number: i32,
    pub text_arabic: String,
    pub tajweed_spans: serde_json::Value,
    pub transliteration_id: String,
    pub translation_id: String,
    pub audio_url: Option<String>,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct SurahDetailResponse {
    pub surah: QuranSurahDto,
    pub ayahs: Vec<QuranAyahDto>,
}

#[derive(Debug, Deserialize, IntoParams)]
pub struct QuranSearchQuery {
    pub q: String,
    pub limit: Option<i64>,
}

#[derive(Debug, Deserialize, IntoParams)]
pub struct DuaFilterQuery {
    pub category: Option<String>,
    pub q: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct ReferenceSourceDto {
    pub id: Uuid,
    pub authority_code: String,
    pub title: String,
    pub author_or_mursyid: String,
    pub citation_details: String,
    pub verification_note: String,
    pub is_verified: bool,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct DailyDuaDto {
    pub id: Uuid,
    pub reference_source_id: Uuid,
    pub category: String,
    pub sort_order: i32,
    pub title: String,
    pub text_arabic: String,
    pub transliteration_id: String,
    pub translation_id: String,
    pub benefit_note: Option<String>,
    pub status: String,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct TqnCategoryDto {
    pub id: String,
    pub name: String,
    pub schedule_cycle: String,
    pub sort_order: i32,
}

#[derive(Debug, Deserialize, IntoParams)]
pub struct TqnFilterQuery {
    pub category: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct TqnContentDto {
    pub id: Uuid,
    pub category_id: String,
    pub reference_source_id: Uuid,
    pub authority_code: String,
    pub citation_details: String,
    pub step_order: i32,
    pub title: String,
    pub text_arabic: String,
    pub transliteration_id: String,
    pub translation_id: String,
    pub default_repeat_count: i32,
    pub status: String,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct MaulidSectionDto {
    pub id: Uuid,
    pub reference_source_id: Uuid,
    pub book_name: String,
    pub section_order: i32,
    pub title: String,
    pub text_arabic: String,
    pub transliteration_id: String,
    pub translation_id: String,
    pub status: String,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct SunnahPrayerGuideDto {
    pub id: Uuid,
    pub reference_source_id: Uuid,
    pub authority_code: String,
    pub citation_details: String,
    pub sort_order: i32,
    pub prayer_name: String,
    pub rakaat_count: i32,
    pub recommended_time: String,
    pub niat_arabic: String,
    pub niat_latin: String,
    pub niat_translation_id: String,
    pub procedure_steps: serde_json::Value,
    pub status: String,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct AdminLoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize, ToSchema)]
pub struct AdminMeResponse {
    pub id: Uuid,
    pub email: String,
    pub display_name: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct CreateReferenceSourceRequest {
    pub authority_code: String,
    pub title: String,
    pub author_or_mursyid: String,
    pub citation_details: String,
    pub verification_note: Option<String>,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpsertTqnContentRequest {
    pub category_id: String,
    pub reference_source_id: Uuid,
    pub step_order: i32,
    pub title: String,
    pub text_arabic: String,
    pub transliteration_id: String,
    pub translation_id: String,
    pub default_repeat_count: i32,
    pub status: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpsertSunnahGuideRequest {
    pub reference_source_id: Uuid,
    pub sort_order: i32,
    pub prayer_name: String,
    pub rakaat_count: i32,
    pub recommended_time: String,
    pub niat_arabic: String,
    pub niat_latin: String,
    pub niat_translation_id: String,
    pub procedure_steps: Vec<String>,
    pub status: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpsertMaulidRequest {
    pub reference_source_id: Uuid,
    pub book_name: String,
    pub section_order: i32,
    pub title: String,
    pub text_arabic: String,
    pub transliteration_id: String,
    pub translation_id: String,
    pub status: String,
}

#[derive(Debug, Deserialize, ToSchema)]
pub struct UpsertDuaRequest {
    pub reference_source_id: Uuid,
    pub category: String,
    pub sort_order: i32,
    pub title: String,
    pub text_arabic: String,
    pub transliteration_id: String,
    pub translation_id: String,
    pub benefit_note: Option<String>,
    pub status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow, ToSchema)]
pub struct ContentRevisionDto {
    pub id: Uuid,
    pub admin_id: Uuid,
    pub entity_type: String,
    pub entity_id: Uuid,
    pub action: String,
    pub summary: String,
    pub created_at: DateTime<Utc>,
}
