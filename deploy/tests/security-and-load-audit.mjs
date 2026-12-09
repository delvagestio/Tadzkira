import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const API_BASE = process.env.API_BASE_URL || "http://127.0.0.1:8080";
const TRUSTED_ORIGIN = process.env.TRUSTED_ORIGIN || "http://localhost:5173";
const WEB_DIST_DIR = process.env.WEB_DIST_DIR || "apps/web/dist";

function assert(condition, message) {
  if (!condition) {
    throw new Error(`SECURITY/LOAD ASSERTION FAILED: ${message}`);
  }
}

function walkFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (/\.(js|css|html|json|webmanifest)$/i.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

async function runSecurityChecks() {
  // 1. Unauthenticated /admin/me must reject with 401
  const meRes = await fetch(`${API_BASE}/api/v1/admin/me`);
  assert(meRes.status === 401, `Expected 401 on GET /api/v1/admin/me, got ${meRes.status}`);

  // 2. Security headers on API responses
  assert(
    meRes.headers.get("x-content-type-options") === "nosniff",
    "Missing x-content-type-options: nosniff"
  );
  assert(
    meRes.headers.get("x-frame-options") === "DENY",
    "Missing x-frame-options: DENY"
  );

  // 3. Missing Origin header on login must return 403
  const missingOriginRes = await fetch(`${API_BASE}/api/v1/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "audit@example.test", password: "wrong" }),
  });
  assert(
    missingOriginRes.status === 403,
    `Expected 403 on login without Origin, got ${missingOriginRes.status}`
  );

  // 4. Untrusted Origin header on login must return 403
  const evilOriginRes = await fetch(`${API_BASE}/api/v1/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://evil.example",
    },
    body: JSON.stringify({ email: "audit@example.test", password: "wrong" }),
  });
  assert(
    evilOriginRes.status === 403,
    `Expected 403 on untrusted Origin, got ${evilOriginRes.status}`
  );

  // 5. Rate limiter: 5 failed attempts return 401, 6th returns 429
  for (let i = 1; i <= 5; i += 1) {
    const attempt = await fetch(`${API_BASE}/api/v1/admin/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: TRUSTED_ORIGIN,
        "x-forwarded-for": "198.51.100.77",
      },
      body: JSON.stringify({ email: "nonexistent-audit@example.test", password: "invalid-password" }),
    });
    assert(attempt.status === 401, `Attempt ${i} expected 401, got ${attempt.status}`);
  }
  const locked = await fetch(`${API_BASE}/api/v1/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: TRUSTED_ORIGIN,
      "x-forwarded-for": "198.51.100.77",
    },
    body: JSON.stringify({ email: "nonexistent-audit@example.test", password: "invalid-password" }),
  });
  assert(locked.status === 429, `6th login attempt expected 429 rate-limit, got ${locked.status}`);

  // 6. Verify production web bundle has zero hardcoded secrets or MOCK_ leftovers
  const distFiles = walkFiles(WEB_DIST_DIR);
  const forbiddenPatterns = ["$argon2", "ADMIN_PASSWORD_HASH", "MOCK_QURAN_", "MOCK_DAILY_DUAS"];
  for (const file of distFiles) {
    const content = readFileSync(file, "utf8");
    for (const pat of forbiddenPatterns) {
      assert(!content.includes(pat), `Forbidden pattern ${pat} found in ${file}`);
    }
  }

  console.log(
    JSON.stringify({
      securityAudit: "PASS",
      checkedBundleFiles: distFiles.length,
      rateLimitTrigger: 429,
      csrfReject: 403,
      unauthReject: 401,
    })
  );
}

async function runConcurrentLoadProbe() {
  const paths = [
    "/api/v1/health",
    "/api/v1/quran/surahs",
    "/api/v1/quran/surahs/1",
    "/api/v1/quran/search?q=penyayang",
    "/api/v1/duas",
    "/api/v1/tqn/categories",
  ];
  const durations = [];
  let serverErrors = 0;
  const totalRequests = 150;
  const concurrency = 15;

  let cursor = 0;
  async function worker() {
    while (cursor < totalRequests) {
      const idx = cursor;
      cursor += 1;
      const path = paths[idx % paths.length];
      const t0 = performance.now();
      const res = await fetch(`${API_BASE}${path}`);
      await res.arrayBuffer();
      const elapsed = performance.now() - t0;
      durations.push(elapsed);
      if (res.status >= 500 || res.status !== 200) {
        serverErrors += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  durations.sort((a, b) => a - b);
  const pick = (pct) => durations[Math.min(durations.length - 1, Math.floor((durations.length * pct) / 100))];

  assert(serverErrors === 0, `Expected 0 failed requests in load probe, got ${serverErrors}`);

  console.log(
    JSON.stringify({
      loadProbeRequests: totalRequests,
      errors: serverErrors,
      p50Ms: Number(pick(50).toFixed(2)),
      p95Ms: Number(pick(95).toFixed(2)),
      p99Ms: Number(pick(99).toFixed(2)),
    })
  );
}

await runSecurityChecks();
await runConcurrentLoadProbe();
