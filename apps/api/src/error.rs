use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;
use utoipa::ToSchema;

#[derive(Debug, Serialize, ToSchema)]
pub struct ErrorBody {
    pub error: String,
}

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("Permintaan tidak valid: {0}")]
    BadRequest(String),
    #[error("Sesi atau kredensial tidak valid")]
    Unauthorized,
    #[error("Akses ditolak: {0}")]
    Forbidden(String),
    #[error("Data tidak ditemukan")]
    NotFound,
    #[error("Terlalu banyak percobaan masuk, coba lagi beberapa saat")]
    TooManyRequests,
    #[error("Kesalahan internal server")]
    Internal(#[source] anyhow_like::BoxError),
}

pub mod anyhow_like {
    pub type BoxError = Box<dyn std::error::Error + Send + Sync>;
}

impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        if let Some(db_err) = err.as_database_error() {
            if let Some(code) = db_err.code() {
                if code == "23503" {
                    return Self::BadRequest(
                        "Sumber rujukan tidak dapat dihapus karena masih digunakan bacaan."
                            .to_string(),
                    );
                }
                if code == "P0001" {
                    return Self::BadRequest(
                        "Pelanggaran aturan sumber: wajib memakai sumber resmi PP_SURYALAYA."
                            .to_string(),
                    );
                }
            }
        }
        Self::Internal(Box::new(err))
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match &self {
            Self::BadRequest(msg) => (StatusCode::BAD_REQUEST, msg.clone()),
            Self::Unauthorized => (
                StatusCode::UNAUTHORIZED,
                "Email, kata sandi, atau sesi admin tidak valid.".to_string(),
            ),
            Self::Forbidden(msg) => (StatusCode::FORBIDDEN, msg.clone()),
            Self::NotFound => (StatusCode::NOT_FOUND, "Data tidak ditemukan.".to_string()),
            Self::TooManyRequests => (
                StatusCode::TOO_MANY_REQUESTS,
                "Terlalu banyak percobaan masuk. Tunggu beberapa menit.".to_string(),
            ),
            Self::Internal(err) => {
                tracing::error!(error = %err, "Internal server error");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "Terjadi kesalahan pada server.".to_string(),
                )
            }
        };

        (status, Json(ErrorBody { error: message })).into_response()
    }
}
