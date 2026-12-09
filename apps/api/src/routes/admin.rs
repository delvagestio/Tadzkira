use axum::{
    extract::{Path, State},
    http::{header, HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use serde::Serialize;
use sqlx::{Postgres, Transaction};
use uuid::Uuid;

use crate::{
    auth::{
        build_session_cookie, ensure_pp_suryalaya_authority, extract_session_token,
        generate_session_token, hash_session_token, session_expiry, verify_csrf_origin,
        verify_password_argon2id, AuthenticatedAdmin,
    },
    error::AppError,
    models::{
        AdminLoginRequest, AdminMeResponse, ContentRevisionDto, CreateReferenceSourceRequest,
        DailyDuaDto, MaulidSectionDto, ReferenceSourceDto, SunnahPrayerGuideDto, TqnContentDto,
        UpsertDuaRequest, UpsertMaulidRequest, UpsertSunnahGuideRequest, UpsertTqnContentRequest,
    },
    state::AppState,
};

#[derive(sqlx::FromRow)]
struct AdminAuthRow {
    id: Uuid,
    email: String,
    password_hash: String,
    display_name: String,
}

#[derive(sqlx::FromRow)]
struct SourceAuthorityRow {
    authority_code: String,
}

async fn require_admin(
    state: &AppState,
    headers: &HeaderMap,
) -> Result<AuthenticatedAdmin, AppError> {
    let raw_token = extract_session_token(headers).ok_or(AppError::Unauthorized)?;
    let token_hash = hash_session_token(&raw_token);

    let row = sqlx::query_as::<_, AdminAuthRow>(
        "SELECT a.id, a.email, a.password_hash, a.display_name
         FROM admin_sessions s
         INNER JOIN admin_accounts a ON a.id = s.admin_id
         WHERE s.token_hash = $1 AND s.expires_at > NOW()",
    )
    .bind(token_hash)
    .fetch_optional(&state.pool)
    .await?
    .ok_or(AppError::Unauthorized)?;

    Ok(AuthenticatedAdmin {
        id: row.id,
        email: row.email,
        display_name: row.display_name,
    })
}

struct RevisionEntry<'a, T: Serialize> {
    admin_id: Uuid,
    entity_type: &'a str,
    entity_id: Uuid,
    action: &'a str,
    summary: &'a str,
    before: Option<&'a T>,
    after: Option<&'a T>,
}

async fn record_revision<T: Serialize>(
    tx: &mut Transaction<'_, Postgres>,
    entry: RevisionEntry<'_, T>,
) -> Result<(), AppError> {
    let before_json = entry
        .before
        .map(serde_json::to_value)
        .transpose()
        .map_err(|e| AppError::Internal(Box::new(e)))?;
    let after_json = entry
        .after
        .map(serde_json::to_value)
        .transpose()
        .map_err(|e| AppError::Internal(Box::new(e)))?;

    sqlx::query(
        "INSERT INTO content_revisions (admin_id, entity_type, entity_id, action, summary, snapshot_before, snapshot_after)
         VALUES ($1, $2, $3, $4, $5, $6, $7)",
    )
    .bind(entry.admin_id)
    .bind(entry.entity_type)
    .bind(entry.entity_id)
    .bind(entry.action)
    .bind(entry.summary)
    .bind(before_json)
    .bind(after_json)
    .execute(&mut **tx)
    .await?;

    Ok(())
}

async fn lookup_source_authority(
    tx: &mut Transaction<'_, Postgres>,
    source_id: Uuid,
) -> Result<String, AppError> {
    let row = sqlx::query_as::<_, SourceAuthorityRow>(
        "SELECT authority_code FROM reference_sources WHERE id = $1",
    )
    .bind(source_id)
    .fetch_optional(&mut **tx)
    .await?
    .ok_or_else(|| AppError::BadRequest("Sumber rujukan tidak ditemukan.".to_string()))?;

    Ok(row.authority_code)
}

fn validate_status(status: &str) -> Result<(), AppError> {
    if status == "draft" || status == "published" {
        Ok(())
    } else {
        Err(AppError::BadRequest(
            "Status konten harus 'draft' atau 'published'.".to_string(),
        ))
    }
}

/// Single-admin login using Argon2id password verification, rate limiting, and HttpOnly session cookie.
#[utoipa::path(
    post,
    path = "/api/v1/admin/login",
    request_body = AdminLoginRequest,
    responses(
        (status = 200, description = "Authenticated admin profile", body = AdminMeResponse),
        (status = 401, description = "Invalid credentials", body = crate::error::ErrorBody),
        (status = 429, description = "Too many login attempts", body = crate::error::ErrorBody)
    ),
    tag = "Admin"
)]
pub async fn login(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<AdminLoginRequest>,
) -> Result<impl IntoResponse, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;

    let email = payload.email.trim().to_lowercase();
    let limiter_key = headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .unwrap_or("direct")
        .to_string();
    state.login_limiter.check_and_record(&limiter_key)?;

    let admin = sqlx::query_as::<_, AdminAuthRow>(
        "SELECT id, email, password_hash, display_name
         FROM admin_accounts
         WHERE LOWER(email) = $1",
    )
    .bind(&email)
    .fetch_optional(&state.pool)
    .await?
    .ok_or(AppError::Unauthorized)?;

    if !verify_password_argon2id(&payload.password, &admin.password_hash) {
        return Err(AppError::Unauthorized);
    }

    state.login_limiter.clear(&limiter_key);

    let (raw_token, token_hash) = generate_session_token();
    let user_agent = headers
        .get(header::USER_AGENT)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_string();

    sqlx::query(
        "INSERT INTO admin_sessions (admin_id, token_hash, ip_address, user_agent, expires_at)
         VALUES ($1, $2, $3, $4, $5)",
    )
    .bind(admin.id)
    .bind(token_hash)
    .bind(&limiter_key)
    .bind(&user_agent)
    .bind(session_expiry())
    .execute(&state.pool)
    .await?;

    let cookie = build_session_cookie(&raw_token, state.config.cookie_secure, false);
    Ok((
        [(header::SET_COOKIE, cookie)],
        Json(AdminMeResponse {
            id: admin.id,
            email: admin.email,
            display_name: admin.display_name,
        }),
    ))
}

/// Logout current admin session and clear HttpOnly session cookie.
#[utoipa::path(
    post,
    path = "/api/v1/admin/logout",
    responses((status = 204, description = "Logged out")),
    tag = "Admin"
)]
pub async fn logout(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<impl IntoResponse, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;

    if let Some(raw_token) = extract_session_token(&headers) {
        let token_hash = hash_session_token(&raw_token);
        sqlx::query("DELETE FROM admin_sessions WHERE token_hash = $1")
            .bind(token_hash)
            .execute(&state.pool)
            .await?;
    }

    let cookie = build_session_cookie("", state.config.cookie_secure, true);
    Ok((StatusCode::NO_CONTENT, [(header::SET_COOKIE, cookie)]))
}

/// Return current authenticated admin profile.
#[utoipa::path(
    get,
    path = "/api/v1/admin/me",
    responses(
        (status = 200, description = "Active admin profile", body = AdminMeResponse),
        (status = 401, description = "Unauthenticated", body = crate::error::ErrorBody)
    ),
    tag = "Admin"
)]
pub async fn me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<AdminMeResponse>, AppError> {
    let admin = require_admin(&state, &headers).await?;
    Ok(Json(AdminMeResponse {
        id: admin.id,
        email: admin.email,
        display_name: admin.display_name,
    }))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/sources",
    responses((status = 200, body = [ReferenceSourceDto])),
    tag = "Admin"
)]
pub async fn list_sources(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<ReferenceSourceDto>>, AppError> {
    let _admin = require_admin(&state, &headers).await?;
    let rows = sqlx::query_as::<_, ReferenceSourceDto>(
        "SELECT id, authority_code, title, author_or_mursyid, citation_details, verification_note, is_verified, created_at
         FROM reference_sources
         ORDER BY created_at DESC",
    )
    .fetch_all(&state.pool)
    .await?;
    Ok(Json(rows))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/sources",
    request_body = CreateReferenceSourceRequest,
    responses((status = 201, body = ReferenceSourceDto)),
    tag = "Admin"
)]
pub async fn create_source(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateReferenceSourceRequest>,
) -> Result<impl IntoResponse, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;
    let admin = require_admin(&state, &headers).await?;

    if !matches!(
        payload.authority_code.as_str(),
        "PP_SURYALAYA" | "KEMENAG_RI" | "OFFICIAL_VERIFIED"
    ) {
        return Err(AppError::BadRequest(
            "authority_code tidak valid.".to_string(),
        ));
    }
    if payload.title.trim().is_empty() || payload.citation_details.trim().is_empty() {
        return Err(AppError::BadRequest(
            "Judul dan detail kutipan sumber wajib diisi.".to_string(),
        ));
    }

    let mut tx = state.pool.begin().await?;
    let created = sqlx::query_as::<_, ReferenceSourceDto>(
        "INSERT INTO reference_sources (authority_code, title, author_or_mursyid, citation_details, verification_note)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, authority_code, title, author_or_mursyid, citation_details, verification_note, is_verified, created_at",
    )
    .bind(payload.authority_code.trim())
    .bind(payload.title.trim())
    .bind(payload.author_or_mursyid.trim())
    .bind(payload.citation_details.trim())
    .bind(payload.verification_note.as_deref().unwrap_or("").trim())
    .fetch_one(&mut *tx)
    .await?;

    record_revision(
        &mut tx,
        RevisionEntry {
            admin_id: admin.id,
            entity_type: "reference_source",
            entity_id: created.id,
            action: "create",
            summary: &format!("Mendaftarkan sumber rujukan {}", created.title),
            before: None::<&ReferenceSourceDto>,
            after: Some(&created),
        },
    )
    .await?;

    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/tqn",
    request_body = UpsertTqnContentRequest,
    responses((status = 201, body = TqnContentDto)),
    tag = "Admin"
)]
pub async fn create_tqn_content(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpsertTqnContentRequest>,
) -> Result<impl IntoResponse, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;
    let admin = require_admin(&state, &headers).await?;
    validate_status(&payload.status)?;

    if payload.title.trim().is_empty() || payload.text_arabic.trim().is_empty() {
        return Err(AppError::BadRequest(
            "Judul dan teks Arab wajib diisi.".to_string(),
        ));
    }

    let mut tx = state.pool.begin().await?;
    let authority = lookup_source_authority(&mut tx, payload.reference_source_id).await?;
    ensure_pp_suryalaya_authority(&authority)?;

    let row_id = sqlx::query_scalar::<_, Uuid>(
        "INSERT INTO tqn_amaliah_contents
            (category_id, reference_source_id, step_order, title, text_arabic, transliteration_id, translation_id, default_repeat_count, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id",
    )
    .bind(payload.category_id.trim())
    .bind(payload.reference_source_id)
    .bind(payload.step_order)
    .bind(payload.title.trim())
    .bind(payload.text_arabic.trim())
    .bind(payload.transliteration_id.trim())
    .bind(payload.translation_id.trim())
    .bind(payload.default_repeat_count)
    .bind(payload.status.trim())
    .fetch_one(&mut *tx)
    .await?;

    let created = sqlx::query_as::<_, TqnContentDto>(
        "SELECT c.id, c.category_id, c.reference_source_id, r.authority_code, r.citation_details,
                c.step_order, c.title, c.text_arabic, c.transliteration_id, c.translation_id,
                c.default_repeat_count, c.status, c.updated_at
         FROM tqn_amaliah_contents c
         INNER JOIN reference_sources r ON r.id = c.reference_source_id
         WHERE c.id = $1",
    )
    .bind(row_id)
    .fetch_one(&mut *tx)
    .await?;

    record_revision(
        &mut tx,
        RevisionEntry {
            admin_id: admin.id,
            entity_type: "tqn",
            entity_id: created.id,
            action: if created.status == "published" {
                "publish"
            } else {
                "create"
            },
            summary: &format!("Menambahkan amaliah TQN: {}", created.title),
            before: None::<&TqnContentDto>,
            after: Some(&created),
        },
    )
    .await?;

    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    put,
    path = "/api/v1/admin/tqn/{id}",
    params(("id" = Uuid, Path, description = "TQN content UUID")),
    request_body = UpsertTqnContentRequest,
    responses((status = 200, body = TqnContentDto)),
    tag = "Admin"
)]
pub async fn update_tqn_content(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpsertTqnContentRequest>,
) -> Result<Json<TqnContentDto>, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;
    let admin = require_admin(&state, &headers).await?;
    validate_status(&payload.status)?;

    let mut tx = state.pool.begin().await?;
    let before = sqlx::query_as::<_, TqnContentDto>(
        "SELECT c.id, c.category_id, c.reference_source_id, r.authority_code, r.citation_details,
                c.step_order, c.title, c.text_arabic, c.transliteration_id, c.translation_id,
                c.default_repeat_count, c.status, c.updated_at
         FROM tqn_amaliah_contents c
         INNER JOIN reference_sources r ON r.id = c.reference_source_id
         WHERE c.id = $1",
    )
    .bind(id)
    .fetch_optional(&mut *tx)
    .await?
    .ok_or(AppError::NotFound)?;

    let authority = lookup_source_authority(&mut tx, payload.reference_source_id).await?;
    ensure_pp_suryalaya_authority(&authority)?;

    sqlx::query(
        "UPDATE tqn_amaliah_contents
         SET category_id = $1, reference_source_id = $2, step_order = $3, title = $4,
             text_arabic = $5, transliteration_id = $6, translation_id = $7,
             default_repeat_count = $8, status = $9, updated_at = NOW()
         WHERE id = $10",
    )
    .bind(payload.category_id.trim())
    .bind(payload.reference_source_id)
    .bind(payload.step_order)
    .bind(payload.title.trim())
    .bind(payload.text_arabic.trim())
    .bind(payload.transliteration_id.trim())
    .bind(payload.translation_id.trim())
    .bind(payload.default_repeat_count)
    .bind(payload.status.trim())
    .bind(id)
    .execute(&mut *tx)
    .await?;

    let after = sqlx::query_as::<_, TqnContentDto>(
        "SELECT c.id, c.category_id, c.reference_source_id, r.authority_code, r.citation_details,
                c.step_order, c.title, c.text_arabic, c.transliteration_id, c.translation_id,
                c.default_repeat_count, c.status, c.updated_at
         FROM tqn_amaliah_contents c
         INNER JOIN reference_sources r ON r.id = c.reference_source_id
         WHERE c.id = $1",
    )
    .bind(id)
    .fetch_one(&mut *tx)
    .await?;

    record_revision(
        &mut tx,
        RevisionEntry {
            admin_id: admin.id,
            entity_type: "tqn",
            entity_id: id,
            action: if after.status == "published" {
                "publish"
            } else {
                "update"
            },
            summary: &format!("Memperbarui amaliah TQN: {}", after.title),
            before: Some(&before),
            after: Some(&after),
        },
    )
    .await?;

    tx.commit().await?;
    Ok(Json(after))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/sunnah-prayers",
    request_body = UpsertSunnahGuideRequest,
    responses((status = 201, body = SunnahPrayerGuideDto)),
    tag = "Admin"
)]
pub async fn create_sunnah_guide(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpsertSunnahGuideRequest>,
) -> Result<impl IntoResponse, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;
    let admin = require_admin(&state, &headers).await?;
    validate_status(&payload.status)?;

    let mut tx = state.pool.begin().await?;
    let authority = lookup_source_authority(&mut tx, payload.reference_source_id).await?;
    ensure_pp_suryalaya_authority(&authority)?;

    let steps_json = serde_json::to_value(&payload.procedure_steps)
        .map_err(|e| AppError::Internal(Box::new(e)))?;

    let row_id = sqlx::query_scalar::<_, Uuid>(
        "INSERT INTO sunnah_prayer_guides
            (reference_source_id, sort_order, prayer_name, rakaat_count, recommended_time, niat_arabic, niat_latin, niat_translation_id, procedure_steps, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id",
    )
    .bind(payload.reference_source_id)
    .bind(payload.sort_order)
    .bind(payload.prayer_name.trim())
    .bind(payload.rakaat_count)
    .bind(payload.recommended_time.trim())
    .bind(payload.niat_arabic.trim())
    .bind(payload.niat_latin.trim())
    .bind(payload.niat_translation_id.trim())
    .bind(steps_json)
    .bind(payload.status.trim())
    .fetch_one(&mut *tx)
    .await?;

    let created = sqlx::query_as::<_, SunnahPrayerGuideDto>(
        "SELECT g.id, g.reference_source_id, r.authority_code, r.citation_details,
                g.sort_order, g.prayer_name, g.rakaat_count, g.recommended_time,
                g.niat_arabic, g.niat_latin, g.niat_translation_id, g.procedure_steps,
                g.status, g.updated_at
         FROM sunnah_prayer_guides g
         INNER JOIN reference_sources r ON r.id = g.reference_source_id
         WHERE g.id = $1",
    )
    .bind(row_id)
    .fetch_one(&mut *tx)
    .await?;

    record_revision(
        &mut tx,
        RevisionEntry {
            admin_id: admin.id,
            entity_type: "sunnah",
            entity_id: created.id,
            action: if created.status == "published" {
                "publish"
            } else {
                "create"
            },
            summary: &format!("Menambahkan Sholat Sunnah Abah Anom: {}", created.prayer_name),
            before: None::<&SunnahPrayerGuideDto>,
            after: Some(&created),
        },
    )
    .await?;

    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/maulid",
    request_body = UpsertMaulidRequest,
    responses((status = 201, body = MaulidSectionDto)),
    tag = "Admin"
)]
pub async fn create_maulid_section(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpsertMaulidRequest>,
) -> Result<impl IntoResponse, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;
    let admin = require_admin(&state, &headers).await?;
    validate_status(&payload.status)?;

    let mut tx = state.pool.begin().await?;
    let _authority = lookup_source_authority(&mut tx, payload.reference_source_id).await?;

    let created = sqlx::query_as::<_, MaulidSectionDto>(
        "INSERT INTO maulid_guides
            (reference_source_id, book_name, section_order, title, text_arabic, transliteration_id, translation_id, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id, reference_source_id, book_name, section_order, title, text_arabic, transliteration_id, translation_id, status, updated_at",
    )
    .bind(payload.reference_source_id)
    .bind(payload.book_name.trim())
    .bind(payload.section_order)
    .bind(payload.title.trim())
    .bind(payload.text_arabic.trim())
    .bind(payload.transliteration_id.trim())
    .bind(payload.translation_id.trim())
    .bind(payload.status.trim())
    .fetch_one(&mut *tx)
    .await?;

    record_revision(
        &mut tx,
        RevisionEntry {
            admin_id: admin.id,
            entity_type: "maulid",
            entity_id: created.id,
            action: if created.status == "published" {
                "publish"
            } else {
                "create"
            },
            summary: &format!("Menambahkan bagian Maulid: {}", created.title),
            before: None::<&MaulidSectionDto>,
            after: Some(&created),
        },
    )
    .await?;

    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    post,
    path = "/api/v1/admin/duas",
    request_body = UpsertDuaRequest,
    responses((status = 201, body = DailyDuaDto)),
    tag = "Admin"
)]
pub async fn create_dua(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpsertDuaRequest>,
) -> Result<impl IntoResponse, AppError> {
    verify_csrf_origin(&headers, &state.config.cors_allowed_origins)?;
    let admin = require_admin(&state, &headers).await?;
    validate_status(&payload.status)?;

    let mut tx = state.pool.begin().await?;
    let _authority = lookup_source_authority(&mut tx, payload.reference_source_id).await?;

    let created = sqlx::query_as::<_, DailyDuaDto>(
        "INSERT INTO daily_duas
            (reference_source_id, category, sort_order, title, text_arabic, transliteration_id, translation_id, benefit_note, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, reference_source_id, category, sort_order, title, text_arabic, transliteration_id, translation_id, benefit_note, status, updated_at",
    )
    .bind(payload.reference_source_id)
    .bind(payload.category.trim())
    .bind(payload.sort_order)
    .bind(payload.title.trim())
    .bind(payload.text_arabic.trim())
    .bind(payload.transliteration_id.trim())
    .bind(payload.translation_id.trim())
    .bind(payload.benefit_note.as_deref().map(str::trim))
    .bind(payload.status.trim())
    .fetch_one(&mut *tx)
    .await?;

    record_revision(
        &mut tx,
        RevisionEntry {
            admin_id: admin.id,
            entity_type: "dua",
            entity_id: created.id,
            action: if created.status == "published" {
                "publish"
            } else {
                "create"
            },
            summary: &format!("Menambahkan doa harian: {}", created.title),
            before: None::<&DailyDuaDto>,
            after: Some(&created),
        },
    )
    .await?;

    tx.commit().await?;
    Ok((StatusCode::CREATED, Json(created)))
}

#[utoipa::path(
    get,
    path = "/api/v1/admin/revisions",
    responses((status = 200, body = [ContentRevisionDto])),
    tag = "Admin"
)]
pub async fn list_revisions(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<ContentRevisionDto>>, AppError> {
    let _admin = require_admin(&state, &headers).await?;
    let rows = sqlx::query_as::<_, ContentRevisionDto>(
        "SELECT id, admin_id, entity_type, entity_id, action, summary, created_at
         FROM content_revisions
         ORDER BY created_at DESC
         LIMIT 100",
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(rows))
}
