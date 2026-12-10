# Homeserver Deployment Guide — Tadzkira Phase 2

This directory contains the production container stack for running **Tadzkira Web PWA** and the **Rust Axum API** behind an HTTPS reverse proxy (Nginx, Caddy, or Cloudflare Tunnel) on your Linux homeserver.

## 1. Prerequisites
- Docker Engine + Docker Compose v2 on the Linux homeserver.
- Existing PostgreSQL instance with the `tadzkira` database already seeded (or start with `--profile bundled-db` for a fresh instance).
- A custom HTTPS domain pointing to your reverse proxy / `cloudflared` tunnel.

## 2. Configure `deploy/.env`
```bash
cp deploy/.env.example deploy/.env
chmod 600 deploy/.env
```
Update these keys in `deploy/.env`:
1. `DATABASE_URL`: point to your homeserver PostgreSQL instance (`127.0.0.1:5432/tadzkira` when using `docker-compose.homeserver.yml`, `host.docker.internal:5432/tadzkira` in bridge mode, or `db:5432/tadzkira` if using `--profile bundled-db`).
2. `BIND_HOST`: leave `0.0.0.0` for bridge networking (automatically overridden to `127.0.0.1` by `docker-compose.homeserver.yml`).
3. `CORS_ALLOWED_ORIGINS`: set to your exact HTTPS origin (`https://tadzkira.yourdomain.com`).
4. `ADMIN_EMAIL` & `ADMIN_PASSWORD_HASH`: generated via `cargo run --bin hash_password`.
5. Keep `COOKIE_SECURE=true` and `ENABLE_OPENAPI_SPEC=false` in production behind HTTPS.

## 3. Build & Start
For Linux homeservers where native PostgreSQL binds strictly to `127.0.0.1:5432` and `cloudflared` runs in host network mode:
```bash
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.homeserver.yml up -d --build
```
Or standard Docker bridge mode (with `--profile bundled-db` or bridge-accessible PostgreSQL):
```bash
docker compose -f deploy/docker-compose.yml up -d --build
```
Verify container health:
```bash
docker compose -f deploy/docker-compose.yml -f deploy/docker-compose.homeserver.yml ps
curl -fsS http://127.0.0.1:8080/api/v1/health
curl -fsS http://127.0.0.1:8088/api/v1/health
```

## 4. Point Reverse Proxy / Cloudflare Tunnel
Route public HTTPS traffic for your custom domain to `http://127.0.0.1:8088` (`tadzkira-web` Nginx container). Nginx serves the static PWA and proxies `/api/*` internally to the Rust API (`http://127.0.0.1:8080` in host-loopback mode or `http://api:8080` in bridge mode).
