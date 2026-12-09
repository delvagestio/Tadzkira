pub mod auth;
pub mod config;
pub mod error;
pub mod models;
pub mod openapi;
pub mod routes;
pub mod state;
pub mod tajweed;

use axum::{
    http::{header, HeaderValue, Method},
    routing::{get, post, put},
    Router,
};
use sqlx::PgPool;
use tower_http::{
    cors::CorsLayer,
    set_header::SetResponseHeaderLayer,
    trace::TraceLayer,
};

use crate::{config::AppConfig, openapi::openapi_json, routes::{admin, public}, state::AppState};

/// Build the full Axum application router with CORS, security headers, public, and admin routes.
pub fn build_router(state: AppState) -> Router {
    let allowed_origins: Vec<HeaderValue> = state
        .config
        .cors_allowed_origins
        .iter()
        .filter_map(|origin| HeaderValue::from_str(origin).ok())
        .collect();

    let cors = CorsLayer::new()
        .allow_origin(allowed_origins)
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION])
        .allow_credentials(true);

    let mut router = Router::new()
        .route("/api/v1/health", get(public::health))
        .route("/api/v1/quran/surahs", get(public::list_surahs))
        .route("/api/v1/quran/surahs/{id}", get(public::get_surah_detail))
        .route("/api/v1/quran/search", get(public::search_quran))
        .route("/api/v1/duas", get(public::list_duas))
        .route("/api/v1/tqn/categories", get(public::list_tqn_categories))
        .route("/api/v1/tqn/contents", get(public::list_tqn_contents))
        .route("/api/v1/maulid/sections", get(public::list_maulid_sections))
        .route("/api/v1/sunnah-prayers", get(public::list_sunnah_prayers))
        .route("/api/v1/admin/login", post(admin::login))
        .route("/api/v1/admin/logout", post(admin::logout))
        .route("/api/v1/admin/me", get(admin::me))
        .route(
            "/api/v1/admin/sources",
            get(admin::list_sources).post(admin::create_source),
        )
        .route("/api/v1/admin/tqn", post(admin::create_tqn_content))
        .route("/api/v1/admin/tqn/{id}", put(admin::update_tqn_content))
        .route(
            "/api/v1/admin/sunnah-prayers",
            post(admin::create_sunnah_guide),
        )
        .route("/api/v1/admin/maulid", post(admin::create_maulid_section))
        .route("/api/v1/admin/duas", post(admin::create_dua))
        .route("/api/v1/admin/revisions", get(admin::list_revisions));

    if state.config.enable_openapi_spec {
        router = router.route("/api/v1/openapi.json", get(openapi_json));
    }

    router
        .with_state(state)
        .layer(cors)
        .layer(SetResponseHeaderLayer::overriding(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ))
        .layer(SetResponseHeaderLayer::overriding(
            header::X_FRAME_OPTIONS,
            HeaderValue::from_static("DENY"),
        ))
        .layer(TraceLayer::new_for_http())
}

/// Synchronize the env-provisioned single admin account without touching unrelated records.
pub async fn ensure_configured_admin(pool: &PgPool, config: &AppConfig) -> Result<(), sqlx::Error> {
    sqlx::query(
        "INSERT INTO admin_accounts (email, password_hash, display_name)
         VALUES ($1, $2, 'Pengelola Tadzkira')
         ON CONFLICT (email) DO UPDATE
           SET password_hash = EXCLUDED.password_hash,
               updated_at = NOW()",
    )
    .bind(config.admin_email.trim().to_lowercase())
    .bind(config.admin_password_hash.trim())
    .execute(pool)
    .await?;

    Ok(())
}
