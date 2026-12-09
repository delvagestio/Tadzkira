use axum::{
    body::{to_bytes, Body},
    http::{Request, StatusCode},
};
use serde_json::Value;
use sqlx::postgres::PgPoolOptions;
use tadzkira_api::{auth::LoginRateLimiter, build_router, config::AppConfig, state::AppState};
use tower::ServiceExt;

async fn send_get(app: &axum::Router, uri: &str) -> (StatusCode, Value) {
    let response = app
        .clone()
        .oneshot(
            Request::builder()
                .method("GET")
                .uri(uri)
                .body(Body::empty())
                .expect("build GET request"),
        )
        .await
        .expect("execute router oneshot");

    let status = response.status();
    let bytes = to_bytes(response.into_body(), 4 * 1024 * 1024)
        .await
        .expect("read response body");
    let json: Value = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
    (status, json)
}

#[tokio::test]
#[ignore = "requires reachable PostgreSQL DATABASE_URL and seeded data"]
async fn live_api_public_and_auth_endpoints_work() {
    let config = AppConfig::from_env().expect("valid AppConfig from env/.env");
    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&config.database_url)
        .await
        .expect("connect PostgreSQL for integration test");

    let state = AppState {
        pool,
        config,
        login_limiter: LoginRateLimiter::default(),
    };
    let app = build_router(state);

    let (status, health) = send_get(&app, "/api/v1/health").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(health["database"], "connected");

    let (status, surahs) = send_get(&app, "/api/v1/quran/surahs").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(surahs.as_array().map(Vec::len), Some(114));

    let (status, fatihah) = send_get(&app, "/api/v1/quran/surahs/1").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(fatihah["ayahs"].as_array().map(Vec::len), Some(7));

    let (status, search_hits) = send_get(&app, "/api/v1/quran/search?q=penyayang").await;
    assert_eq!(status, StatusCode::OK);
    assert!(
        search_hits.as_array().map(Vec::len).unwrap_or(0) > 0,
        "expected non-empty Al-Qur'an search results"
    );

    let (status, duas) = send_get(&app, "/api/v1/duas").await;
    assert_eq!(status, StatusCode::OK);
    assert!(
        duas.as_array().map(Vec::len).unwrap_or(0) >= 100,
        "expected at least 100 seeded daily supplications"
    );

    let (status, tqn_categories) = send_get(&app, "/api/v1/tqn/categories").await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(tqn_categories.as_array().map(Vec::len), Some(3));

    let (status, _tqn_contents) = send_get(&app, "/api/v1/tqn/contents").await;
    assert_eq!(status, StatusCode::OK);

    let (status, _maulid) = send_get(&app, "/api/v1/maulid/sections").await;
    assert_eq!(status, StatusCode::OK);

    let (status, _sunnah) = send_get(&app, "/api/v1/sunnah-prayers").await;
    assert_eq!(status, StatusCode::OK);

    let (status, _unauth) = send_get(&app, "/api/v1/admin/me").await;
    assert_eq!(status, StatusCode::UNAUTHORIZED);
}
