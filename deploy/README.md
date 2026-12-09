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
1. `DATABASE_URL`: point to your homeserver PostgreSQL instance (`host.docker.internal:5432/tadzkira` or `db:5432/tadzkira` if using `--profile bundled-db`).
2. `CORS_ALLOWED_ORIGINS`: set to your exact HTTPS origin (`https://tadzkira.yourdomain.com`).
3. `ADMIN_EMAIL` & `ADMIN_PASSWORD_HASH`: generated via `cargo run --bin hash_password`.
4. Keep `COOKIE_SECURE=true` and `ENABLE_OPENAPI_SPEC=false` in production behind HTTPS.

## 3. Build & Start
```bash
docker compose -f deploy/docker-compose.yml up -d --build
```
Verify container health:
```bash
docker compose -f deploy/docker-compose.yml ps
curl -fsS http://127.0.0.1:8080/api/v1/health
```

## 4. Point Reverse Proxy / Cloudflare Tunnel
Route public HTTPS traffic for your custom domain to `http://127.0.0.1:8088` (`tadzkira-web` Nginx container). Nginx serves the static PWA and proxies `/api/*` internally to `http://api:8080`.
