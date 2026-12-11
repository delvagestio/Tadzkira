import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import {
  INDONESIA_LABEL_MAX_DISTANCE_KM,
  LOCATION_SHIFT_THRESHOLD_KM,
} from "./constants";
import { INDONESIA_CITIES, type IndonesiaCityTuple } from "./indonesiaCities";
import type { GeoCoordinates, LocationPreference, LocationSource } from "./types";

const EARTH_RADIUS_KM = 6371;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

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

export function formatCoordinatesLabel(latitude: number, longitude: number): string {
  return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
}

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
      return "Posisi perangkat tidak tersedia. Periksa layanan lokasi perangkat atau jaringan.";
    case err.TIMEOUT:
      return "Waktu tunggu pembacaan lokasi habis. Coba ulangi beberapa saat lagi.";
    default:
      return err.message || "Gagal membaca lokasi perangkat.";
  }
}

export function requestBrowserGeolocation(timeoutMs: number = 10_000): Promise<GeoCoordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("API geolokasi browser tidak tersedia pada perangkat ini."));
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

/**
 * Request current device GPS coordinates using Capacitor Geolocation on native Android or Web Geolocation in browsers.
 */
export async function requestDeviceLocation(
  timeoutMs: number = 10_000
): Promise<GeoCoordinates> {
  if (!Capacitor.isNativePlatform()) {
    return requestBrowserGeolocation(timeoutMs);
  }

  try {
    const perms = await Geolocation.checkPermissions();
    if (perms.location !== "granted" && perms.coarseLocation !== "granted") {
      const requested = await Geolocation.requestPermissions();
      if (requested.location !== "granted" && requested.coarseLocation !== "granted") {
        throw new Error(
          "Izin lokasi aplikasi ditolak. Aktifkan izin lokasi di Pengaturan Android atau pilih kota secara manual."
        );
      }
    }

    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: timeoutMs,
      maximumAge: 5 * 60 * 1000,
    });
    const { latitude, longitude } = pos.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new Error("Koordinat GPS perangkat tidak valid.");
    }
    return { latitude, longitude };
  } catch (err) {
    if (err instanceof Error && err.message.trim().length > 0) {
      throw err;
    }
    throw new Error("Gagal membaca GPS perangkat. Pastikan layanan lokasi Android aktif.", {
      cause: err,
    });
  }
}
