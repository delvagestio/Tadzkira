import {
  INDONESIA_LABEL_MAX_DISTANCE_KM,
  LOCATION_SHIFT_THRESHOLD_KM,
} from "../shared/constants";
import { INDONESIA_CITIES, type IndonesiaCityTuple } from "../shared/indonesiaCities";
import type {
  GeoCoordinates,
  LocationPreference,
  LocationSource,
} from "../shared/types";

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Compute great-circle distance in kilometers between two geographic coordinates.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Find the closest Indonesian regency or city centroid offline using Haversine distance.
 */
export function findNearestIndonesianCity(
  latitude: number,
  longitude: number,
  cities: readonly IndonesiaCityTuple[] = INDONESIA_CITIES
): { cityName: string; distanceKm: number; kemenagCityId: string } {
  let bestName = "Kota Jakarta Pusat";
  let bestCityId = "1301";
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const [name, cityLat, cityLon, cityId] of cities) {
    const distance = calculateDistanceKm(latitude, longitude, cityLat, cityLon);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestName = name;
      bestCityId = cityId;
    }
  }

  return {
    cityName: bestName,
    kemenagCityId: bestCityId,
    distanceKm: Number.isFinite(bestDistance) ? Number(bestDistance.toFixed(1)) : 0,
  };
}

/**
 * Format coordinates cleanly when outside Indonesian label coverage.
 */
export function formatCoordinatesLabel(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

/**
 * Build a normalized LocationPreference from coordinates without external reverse geocoding.
 */
export function buildLocationPreference(
  latitude: number,
  longitude: number,
  options?: {
    source?: LocationSource;
    updatedAt?: string;
    lastError?: string;
  }
): LocationPreference {
  const nearest = findNearestIndonesianCity(latitude, longitude);
  const displayLabel =
    nearest.distanceKm <= INDONESIA_LABEL_MAX_DISTANCE_KM
      ? `Sekitar ${nearest.cityName}`
      : formatCoordinatesLabel(latitude, longitude);

  const pref: LocationPreference = {
    latitude,
    longitude,
    displayLabel,
    nearestCityName: nearest.cityName,
    kemenagCityId:
      nearest.distanceKm <= INDONESIA_LABEL_MAX_DISTANCE_KM
        ? nearest.kemenagCityId
        : undefined,
    distanceKm: nearest.distanceKm,
    source: options?.source ?? "geolocation",
    updatedAt: options?.updatedAt ?? new Date().toISOString(),
  };

  if (options?.lastError) {
    pref.lastError = options.lastError;
  }

  return pref;
}

/**
 * Determine whether coordinates moved far enough to justify recalculating prayer schedules.
 */
export function hasLocationShifted(
  prevLat: number,
  prevLon: number,
  nextLat: number,
  nextLon: number,
  thresholdKm: number = LOCATION_SHIFT_THRESHOLD_KM
): boolean {
  if (
    !Number.isFinite(prevLat) ||
    !Number.isFinite(prevLon) ||
    !Number.isFinite(nextLat) ||
    !Number.isFinite(nextLon)
  ) {
    return true;
  }
  return calculateDistanceKm(prevLat, prevLon, nextLat, nextLon) > thresholdKm;
}

function mapGeolocationError(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return "Izin lokasi browser ditolak. Aktifkan izin lokasi untuk Tadzkira dan layanan lokasi perangkat.";
    case err.POSITION_UNAVAILABLE:
      return "Posisi perangkat tidak tersedia. Periksa layanan lokasi pada sistem operasi atau koneksi jaringan.";
    case err.TIMEOUT:
      return "Waktu tunggu pembacaan lokasi perangkat habis. Coba ulangi beberapa saat lagi.";
    default:
      return err.message || "Gagal membaca lokasi perangkat.";
  }
}

/**
 * Request current device coordinates from navigator.geolocation with Indonesian error messages.
 */
export function requestBrowserGeolocation(
  timeoutMs: number = 10_000
): Promise<GeoCoordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("API geolokasi browser tidak tersedia pada konteks ini."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          reject(new Error("Koordinat lokasi perangkat tidak valid."));
          return;
        }
        resolve({ latitude, longitude });
      },
      (err) => {
        reject(new Error(mapGeolocationError(err)));
      },
      {
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: 5 * 60 * 1000,
      }
    );
  });
}
