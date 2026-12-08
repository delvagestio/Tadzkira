import { describe, expect, it } from "vitest";
import { INDONESIA_CITIES } from "../../shared/indonesiaCities";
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
      expect(lat).toBeGreaterThanOrEqual(-12);
      expect(lat).toBeLessThanOrEqual(7);
      expect(lon).toBeGreaterThanOrEqual(94);
      expect(lon).toBeLessThanOrEqual(142);
    }
  });

  it("computes Haversine distance accurately for Indonesian cities", () => {
    expect(calculateDistanceKm(-6.2088, 106.8456, -6.2088, 106.8456)).toBe(0);

    const jakartaToBekasi = calculateDistanceKm(-6.2088, 106.8456, -6.2383, 106.9756);
    expect(jakartaToBekasi).toBeGreaterThan(12);
    expect(jakartaToBekasi).toBeLessThan(25);

    const jakartaToBandung = calculateDistanceKm(-6.2088, 106.8456, -6.9175, 107.6191);
    expect(jakartaToBandung).toBeGreaterThan(100);
    expect(jakartaToBandung).toBeLessThan(140);
  });

  it("matches nearest Indonesian city label offline and falls back to coordinates abroad", () => {
    const bekasi = buildLocationPreference(-6.2383, 106.9756);
    expect(bekasi.displayLabel.startsWith("Sekitar ")).toBe(true);
    expect(bekasi.displayLabel.toLowerCase()).toContain("bekasi");
    expect(bekasi.nearestCityName.toLowerCase()).toContain("bekasi");
    expect(bekasi.distanceKm).toBeLessThanOrEqual(150);

    const jakarta = buildLocationPreference(-6.2088, 106.8456);
    expect(jakarta.displayLabel.startsWith("Sekitar ")).toBe(true);
    expect(jakarta.displayLabel.toLowerCase()).toContain("jakarta");
    expect(jakarta.kemenagCityId).toBe("1301");
    expect(bekasi.kemenagCityId).toMatch(/^\d{4}$/);

    const tokyo = buildLocationPreference(35.6762, 139.6503);
    expect(tokyo.distanceKm).toBeGreaterThan(150);
    expect(tokyo.kemenagCityId).toBeUndefined();
    expect(tokyo.displayLabel).toBe(formatCoordinatesLabel(35.6762, 139.6503));
  });

  it("detects coordinate shifts strictly beyond the 5 km threshold", () => {
    // ~1.5 km shift within Jakarta
    expect(hasLocationShifted(-6.2088, 106.8456, -6.2188, 106.8556)).toBe(false);
    // ~14.7 km shift from Jakarta to Bekasi
    expect(hasLocationShifted(-6.2088, 106.8456, -6.2383, 106.9756)).toBe(true);
  });
});
