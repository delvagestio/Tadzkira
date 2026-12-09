use axum::http::{header, HeaderMap, HeaderValue};
use tadzkira_api::{
    auth::{
        build_session_cookie, ensure_pp_suryalaya_authority, extract_session_token,
        generate_session_token, hash_password_argon2id, hash_session_token,
        verify_csrf_origin, verify_password_argon2id, LoginRateLimiter,
    },
    openapi::ApiDoc,
};
use utoipa::OpenApi;

#[test]
fn argon2id_hashes_and_verifies_without_plaintext() {
    let secret = "Suryalaya-Aman-2026!";
    let hashed = hash_password_argon2id(secret).expect("Argon2id hash");
    assert!(hashed.starts_with("$argon2id$"));
    assert!(verify_password_argon2id(secret, &hashed));
    assert!(!verify_password_argon2id("wrong-password", &hashed));
}

#[test]
fn session_tokens_and_httponly_cookies_are_enforced() {
    let (raw, hashed) = generate_session_token();
    assert_eq!(raw.len(), 64);
    assert_eq!(hash_session_token(&raw), hashed);

    let cookie = build_session_cookie(&raw, true, false);
    assert!(cookie.contains("HttpOnly"));
    assert!(cookie.contains("SameSite=Lax"));
    assert!(cookie.contains("Secure"));

    let mut headers = HeaderMap::new();
    headers.insert(
        header::COOKIE,
        HeaderValue::from_str(&format!("tadzkira_admin_session={raw}")).unwrap(),
    );
    assert_eq!(extract_session_token(&headers), Some(raw));
}

#[test]
fn csrf_origin_guard_rejects_missing_or_untrusted_origins() {
    let allowed = vec!["https://tadzkira.example".to_string()];

    let empty = HeaderMap::new();
    assert!(verify_csrf_origin(&empty, &allowed).is_err());

    let mut bad = HeaderMap::new();
    bad.insert(header::ORIGIN, HeaderValue::from_static("https://evil.example"));
    assert!(verify_csrf_origin(&bad, &allowed).is_err());

    let mut ok = HeaderMap::new();
    ok.insert(
        header::ORIGIN,
        HeaderValue::from_static("https://tadzkira.example"),
    );
    assert!(verify_csrf_origin(&ok, &allowed).is_ok());
}

#[test]
fn login_rate_limiter_blocks_after_five_attempts() {
    let limiter = LoginRateLimiter::default();
    for _ in 0..5 {
        assert!(limiter.check_and_record("192.168.1.10").is_ok());
    }
    assert!(limiter.check_and_record("192.168.1.10").is_err());
    limiter.clear("192.168.1.10");
    assert!(limiter.check_and_record("192.168.1.10").is_ok());
}

#[test]
fn pp_suryalaya_authority_guard_blocks_external_sources() {
    assert!(ensure_pp_suryalaya_authority("PP_SURYALAYA").is_ok());
    assert!(ensure_pp_suryalaya_authority("KEMENAG_RI").is_err());
    assert!(ensure_pp_suryalaya_authority("OFFICIAL_VERIFIED").is_err());
}

#[test]
fn openapi_spec_exports_all_phase2_routes_cleanly() {
    let json = ApiDoc::openapi()
        .to_pretty_json()
        .expect("OpenAPI JSON serialization");
    assert!(json.contains("/api/v1/quran/surahs"));
    assert!(json.contains("/api/v1/tqn/contents"));
    assert!(json.contains("/api/v1/sunnah-prayers"));
    assert!(json.contains("/api/v1/admin/login"));

    std::fs::write("openapi.json", json).expect("Write apps/api/openapi.json");
}
