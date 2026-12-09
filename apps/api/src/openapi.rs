use axum::Json;
use utoipa::OpenApi;

use crate::routes::{admin, public};

#[derive(OpenApi)]
#[openapi(
    info(
        title = "Tadzkira API",
        version = "0.1.0",
        description = "Phase 2 Fullstack API for Digital Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi S.A.W., Sholat Sunnah (Abah Anom), and Single-Admin Content Governance."
    ),
    paths(
        public::health,
        public::list_surahs,
        public::get_surah_detail,
        public::search_quran,
        public::list_duas,
        public::list_tqn_categories,
        public::list_tqn_contents,
        public::list_maulid_sections,
        public::list_sunnah_prayers,
        admin::login,
        admin::logout,
        admin::me,
        admin::list_sources,
        admin::create_source,
        admin::create_tqn_content,
        admin::update_tqn_content,
        admin::create_sunnah_guide,
        admin::create_maulid_section,
        admin::create_dua,
        admin::list_revisions
    )
)]
pub struct ApiDoc;

pub async fn openapi_json() -> Json<utoipa::openapi::OpenApi> {
    Json(ApiDoc::openapi())
}
