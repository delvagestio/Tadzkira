use argon2::{
    password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use axum::http::{header, HeaderMap};
use chrono::{Duration, Utc};
use rand::{rngs::OsRng, RngCore};
use sha2::{Digest, Sha256};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::Instant,
};
use uuid::Uuid;

use crate::error::AppError;

pub const SESSION_COOKIE_NAME: &str = "tadzkira_admin_session";
const SESSION_TTL_HOURS: i64 = 24 * 7;
const RATE_LIMIT_MAX_ATTEMPTS: usize = 5;
const RATE_LIMIT_WINDOW_SECS: u64 = 300;

/// Hash a password cleanly using Argon2id with a random cryptographic salt.
pub fn hash_password_argon2id(password: &str) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    Argon2::default()
        .hash_password(password.as_bytes(), &salt)
        .map(|h| h.to_string())
        .map_err(|err| format!("Gagal mengacak kata sandi: {err}"))
}

/// Verify an incoming password against a stored Argon2id hash.
pub fn verify_password_argon2id(password: &str, stored_hash: &str) -> bool {
    let Ok(parsed) = PasswordHash::new(stored_hash) else {
        return false;
    };
    Argon2::default()
        .verify_password(password.as_bytes(), &parsed)
        .is_ok()
}

/// Generate a random 32-byte session token (hex) paired with its SHA-256 hash.
pub fn generate_session_token() -> (String, String) {
    let mut bytes = [0u8; 32];
    OsRng.fill_bytes(&mut bytes);
    let raw = hex::encode(bytes);
    let hashed = hash_session_token(&raw);
    (raw, hashed)
}

pub fn hash_session_token(raw_token: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(raw_token.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn build_session_cookie(raw_token: &str, secure: bool, clear: bool) -> String {
    let max_age = if clear { 0 } else { SESSION_TTL_HOURS * 3600 };
    let val = if clear { "" } else { raw_token };
    let secure_attr = if secure { "; Secure" } else { "" };
    format!(
        "{SESSION_COOKIE_NAME}={val}; Path=/; HttpOnly; SameSite=Lax; Max-Age={max_age}{secure_attr}"
    )
}

pub fn extract_session_token(headers: &HeaderMap) -> Option<String> {
    let cookie_header = headers.get(header::COOKIE)?.to_str().ok()?;
    for part in cookie_header.split(';') {
        let trimmed = part.trim();
        if let Some(value) = trimmed.strip_prefix(&format!("{SESSION_COOKIE_NAME}=")) {
            if !value.is_empty() {
                return Some(value.to_string());
            }
        }
    }
    None
}

/// Enforce Origin allowlist on cookie-authenticated state-changing requests (CSRF guard).
pub fn verify_csrf_origin(headers: &HeaderMap, allowed_origins: &[String]) -> Result<(), AppError> {
    let origin = headers
        .get(header::ORIGIN)
        .and_then(|v| v.to_str().ok())
        .map(str::trim);

    match origin {
        Some(orig) if allowed_origins.iter().any(|allowed| allowed == orig) => Ok(()),
        Some(_) => Err(AppError::Forbidden(
            "Origin permintaan tidak terdaftar dalam daftar izin.".to_string(),
        )),
        None => Err(AppError::Forbidden(
            "Header Origin wajib disertakan pada permintaan perubahan data admin.".to_string(),
        )),
    }
}

/// Validate that TQN Amaliah and Sholat Sunnah (Abah Anom) only accept PP_SURYALAYA sources.
pub fn ensure_pp_suryalaya_authority(authority_code: &str) -> Result<(), AppError> {
    if authority_code == "PP_SURYALAYA" {
        Ok(())
    } else {
        Err(AppError::BadRequest(
            "Konten Amaliah TQN dan Sholat Sunnah Abah Anom wajib merujuk sumber resmi PP_SURYALAYA."
                .to_string(),
        ))
    }
}

#[derive(Clone, Default)]
pub struct LoginRateLimiter {
    attempts: Arc<Mutex<HashMap<String, Vec<Instant>>>>,
}

impl LoginRateLimiter {
    pub fn check_and_record(&self, key: &str) -> Result<(), AppError> {
        let mut guard = self
            .attempts
            .lock()
            .map_err(|_| AppError::Forbidden("Rate limiter lock error".to_string()))?;
        let now = Instant::now();
        let entries = guard.entry(key.to_string()).or_default();
        entries.retain(|ts| now.duration_since(*ts).as_secs() < RATE_LIMIT_WINDOW_SECS);
        if entries.len() >= RATE_LIMIT_MAX_ATTEMPTS {
            return Err(AppError::TooManyRequests);
        }
        entries.push(now);
        Ok(())
    }

    pub fn clear(&self, key: &str) {
        if let Ok(mut guard) = self.attempts.lock() {
            guard.remove(key);
        }
    }
}

#[derive(Clone, Debug)]
pub struct AuthenticatedAdmin {
    pub id: Uuid,
    pub email: String,
    pub display_name: String,
}

pub fn session_expiry() -> chrono::DateTime<Utc> {
    Utc::now() + Duration::hours(SESSION_TTL_HOURS)
}
