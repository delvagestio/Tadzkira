use std::env;

#[derive(Clone, Debug)]
pub struct AppConfig {
    pub database_url: String,
    pub bind_host: String,
    pub port: u16,
    pub cors_allowed_origins: Vec<String>,
    pub admin_email: String,
    pub admin_password_hash: String,
    pub cookie_secure: bool,
    pub enable_openapi_spec: bool,
}

impl AppConfig {
    /// Load configuration from environment variables without hardcoded secrets.
    pub fn from_env() -> Result<Self, String> {
        dotenvy::dotenv().ok();

        let database_url = env::var("DATABASE_URL")
            .map_err(|_| "DATABASE_URL wajib diisi pada environment atau .env".to_string())?;
        let bind_host = env::var("BIND_HOST")
            .ok()
            .map(|v| v.trim().to_string())
            .filter(|v| !v.is_empty())
            .unwrap_or_else(|| "0.0.0.0".to_string());
        let port = env::var("PORT")
            .ok()
            .and_then(|v| v.parse::<u16>().ok())
            .unwrap_or(8080);
        let cors_allowed_origins = env::var("CORS_ALLOWED_ORIGINS")
            .unwrap_or_else(|_| "http://localhost:5173".to_string())
            .split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();
        let admin_email = env::var("ADMIN_EMAIL")
            .map_err(|_| "ADMIN_EMAIL wajib diisi pada environment atau .env".to_string())?;
        let admin_password_hash = env::var("ADMIN_PASSWORD_HASH").map_err(|_| {
            "ADMIN_PASSWORD_HASH wajib diisi (buat via `cargo run --bin hash_password`)".to_string()
        })?;

        let cookie_secure = env::var("COOKIE_SECURE")
            .map(|v| v.eq_ignore_ascii_case("true"))
            .unwrap_or(false);
        let enable_openapi_spec = env::var("ENABLE_OPENAPI_SPEC")
            .map(|v| !v.eq_ignore_ascii_case("false"))
            .unwrap_or(true);

        Ok(Self {
            database_url,
            bind_host,
            port,
            cors_allowed_origins,
            admin_email,
            admin_password_hash,
            cookie_secure,
            enable_openapi_spec,
        })
    }
}
