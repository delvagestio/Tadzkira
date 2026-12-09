import { describe, expect, it } from "vitest";
import { INDONESIA_CITIES } from "../indonesiaCities";
import {
  buildLocationPreference,
  calculateDistanceKm,
  formatCoordinatesLabel,
  hasLocationShifted,
} from "../location";

describe("location", () => {
  it("bundles all 514 Indonesian regencies and cities with valid coordinates and Kemenag RI IDs", () => {
    expect(INDONESIA_CITIES.length).toBe(514);
    for (const [name, lat, lon, kemenagCityId] of INDONESIA_CITIES) {
      expect(kemenagCityId).toMatch(/^\d{4}$/);
      expect(name.trim().length).toBeGreaterThan(2);
      expect(Number.isFinite(lat)).toBe(true);
      expect(Number.isFinite(lon)).toBe(true);
    }
  });

  it("matches nearest Indonesian city label offline and falls back to coordinates abroad", () => {
    const jakarta = buildLocationPreference(-6.2088, 106.8456);
    expect(jakarta.displayLabel).toContain("Jakarta");
    expect(jakarta.kemenagCityId).toBe("1301");

    const tokyo = buildLocationPreference(35.6762, 139.6503);
    expect(tokyo.distanceKm).toBeGreaterThan(150);
    expect(tokyo.kemenagCityId).toBeUndefined();
    expect(tokyo.displayLabel).toBe(formatCoordinatesLabel(35.6762, 139.6503));
  });

  it("detects coordinate shifts strictly beyond the 5 km threshold", () => {
    expect(calculateDistanceKm(-6.2088, 106.8456, -6.2088, 106.8456)).toBe(0);
    expect(hasLocationShifted(-6.2088, 106.8456, -6.2188, 106.8556)).toBe(false);
    expect(hasLocationShifted(-6.2088, 106.8456, -6.2383, 106.9756)).toBe(true);
  });
});
