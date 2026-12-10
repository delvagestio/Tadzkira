use std::net::{IpAddr, SocketAddr};

use sqlx::postgres::PgPoolOptions;
use tadzkira_api::{
    auth::LoginRateLimiter, build_router, config::AppConfig, ensure_configured_admin,
    state::AppState,
};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() {
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "tadzkira_api=info,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = match AppConfig::from_env() {
        Ok(cfg) => cfg,
        Err(err) => {
            tracing::error!(error = %err, "Konfigurasi environment tidak lengkap");
            std::process::exit(1);
        }
    };

    let pool = PgPoolOptions::new()
        .max_connections(10)
        .connect(&config.database_url)
        .await
        .expect("Gagal terhubung ke PostgreSQL");

    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .expect("Gagal menjalankan migrasi PostgreSQL");

    ensure_configured_admin(&pool, &config)
        .await
        .expect("Gagal menyelaraskan akun admin dari environment");

    let bind_ip: IpAddr = config
        .bind_host
        .parse()
        .map_err(|_| format!("BIND_HOST tidak valid: {}", config.bind_host))
        .expect("BIND_HOST harus berupa alamat IP valid");
    let addr = SocketAddr::new(bind_ip, config.port);
    let app = build_router(AppState {
        pool,
        config,
        login_limiter: LoginRateLimiter::default(),
    });

    tracing::info!("Tadzkira API mendengarkan pada http://{addr}");
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Gagal bind port HTTP");
    axum::serve(listener, app).await.expect("Server HTTP terhenti");
}
