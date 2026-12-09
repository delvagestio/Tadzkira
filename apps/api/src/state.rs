use sqlx::PgPool;

use crate::{auth::LoginRateLimiter, config::AppConfig};

#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub config: AppConfig,
    pub login_limiter: LoginRateLimiter,
}
