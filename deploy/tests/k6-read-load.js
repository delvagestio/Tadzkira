import http from "k6/http";
import { check } from "k6";

export const options = {
  vus: 10,
  duration: "8s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<50"],
  },
};

const BASE_URL = __ENV.API_BASE_URL || "http://127.0.0.1:8080";

export default function () {
  const endpoints = [
    "/api/v1/health",
    "/api/v1/quran/surahs",
    "/api/v1/quran/surahs/1",
    "/api/v1/quran/search?q=penyayang",
    "/api/v1/duas",
    "/api/v1/tqn/categories",
  ];

  for (const path of endpoints) {
    const res = http.get(`${BASE_URL}${path}`);
    check(res, {
      "status is 200": (r) => r.status === 200,
    });
  }
}
