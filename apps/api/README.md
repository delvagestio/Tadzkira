# Tadzkira Rust API & PostgreSQL Backend (`apps/api/`)

> Low-footprint Rust Axum REST API and PostgreSQL 17 backend serving verified Al-Qur'an Tajweed, Doa Harian, Amaliah TQN PP Suryalaya, Maulid Nabi, Sholat Sunnah (*Abah Anom*), and single-admin CMS curation.

## Modules & Endpoints
- **Core (`src/`):** `config.rs`, `error.rs`, `models.rs`, `auth.rs` (Argon2id + SHA-256 cookie sessions + CSRF Origin + login rate limiter), `tajweed.rs` (UTF-16 Tajweed markup parser & Arabic diacritic stripper), `openapi.rs` (`utoipa` OpenAPI 3.1), `routes/public.rs`, `routes/admin.rs`.
- **Binaries (`src/bin/`):**
  - `tadzkira-api`: HTTP server exposing `/api/v1/*`.
  - `hash_password`: CLI helper generating `$argon2id$...` password hashes for `.env`.
  - `migrate_and_seed`: Idempotent SQLx migrator and verified dataset importer (`3` canonical `reference_sources`, `114` Surahs, `6,236` Ayahs with UTF-16 `tajweed_spans`, `108` Doa Harian, `3` TQN categories; zero dummy TQN/Abah Anom rows).

## Commands
```bash
cp .env.example .env
cargo run --bin hash_password
cargo run --bin migrate_and_seed
cargo clippy --all-targets -- -D warnings
cargo test
cargo test --test live_api_integration -- --ignored
```
