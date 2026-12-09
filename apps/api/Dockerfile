FROM rust:1-bookworm AS builder

WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY migrations ./migrations
COPY src ./src

RUN cargo build --release --bin tadzkira-api --bin migrate_and_seed

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -r -u 10001 -s /usr/sbin/nologin tadzkira

WORKDIR /app
COPY --from=builder /app/target/release/tadzkira-api /app/tadzkira-api
COPY --from=builder /app/target/release/migrate_and_seed /app/migrate_and_seed
COPY --from=builder /app/migrations /app/migrations

USER tadzkira
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/api/v1/health || exit 1

CMD ["/app/tadzkira-api"]
