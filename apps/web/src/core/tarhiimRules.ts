import {
  DEFAULT_TARHIIM_RULES,
  MAX_TARHIIM_FLEX_MINUTES,
  MIN_TARHIIM_FLEX_MINUTES,
  PRAYER_ORDER,
  SUBUH_TARHIIM_MINUTES,
  createDefaultPreferences,
} from "./constants";
import { buildLocationPreference } from "./location";
import type {
  AudioSlot,
  DailyPrayerSchedule,
  LocationSource,
  PrayerName,
  ScheduledAlarmMeta,
  TarhiimRulesMap,
  UserPreferences,
} from "./types";

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function normalizeTarhiimRules(input?: Partial<TarhiimRulesMap>): TarhiimRulesMap {
  const flex = (prayer: "dzuhur" | "ashar" | "maghrib") => {
    const raw = input?.[prayer];
    const fallback = DEFAULT_TARHIIM_RULES[prayer];
    return {
      enabled: raw?.enabled ?? fallback.enabled,
      minutesBefore: clampNumber(
        Math.round(raw?.minutesBefore ?? fallback.minutesBefore),
        MIN_TARHIIM_FLEX_MINUTES,
        MAX_TARHIIM_FLEX_MINUTES
      ),
      locked: false,
    };
  };

  return {
    subuh: { enabled: true, minutesBefore: SUBUH_TARHIIM_MINUTES, locked: true },
    dzuhur: flex("dzuhur"),
    ashar: flex("ashar"),
    maghrib: flex("maghrib"),
    isya: { enabled: false, minutesBefore: 0, locked: true },
  };
}

function normalizeLocationSource(rawSource: unknown): LocationSource {
  if (rawSource === "geolocation" || rawSource === "cached" || rawSource === "default") {
    return rawSource;
  }
  return "cached";
}

export function normalizePreferences(input?: Partial<UserPreferences>): UserPreferences {
  const defaults = createDefaultPreferences();
  const rawLat = input?.location?.latitude;
  const rawLon = input?.location?.longitude;
  const hasValidCoords =
    typeof rawLat === "number" &&
    Number.isFinite(rawLat) &&
    rawLat >= -90 &&
    rawLat <= 90 &&
    typeof rawLon === "number" &&
    Number.isFinite(rawLon) &&
    rawLon >= -180 &&
    rawLon <= 180;

  const location = hasValidCoords
    ? buildLocationPreference(rawLat, rawLon, {
        source: normalizeLocationSource(input?.location?.source),
        updatedAt: input?.location?.updatedAt || defaults.location.updatedAt,
        lastError: input?.location?.lastError,
      })
    : defaults.location;

  return {
    ...defaults,
    ...input,
    id: "default",
    location,
    tarhiimRules: normalizeTarhiimRules(input?.tarhiimRules),
    muteMap: {
      ...defaults.muteMap,
      ...input?.muteMap,
    },
    volume: clampNumber(input?.volume ?? defaults.volume, 0, 1),
    audioPrefs: {
      tarhiim: { ...defaults.audioPrefs.tarhiim, ...input?.audioPrefs?.tarhiim },
      adzan_regular: {
        ...defaults.audioPrefs.adzan_regular,
        ...input?.audioPrefs?.adzan_regular,
      },
      adzan_subuh: {
        ...defaults.audioPrefs.adzan_subuh,
        ...input?.audioPrefs?.adzan_subuh,
      },
      doa_adzan: {
        ...defaults.audioPrefs.doa_adzan,
        ...input?.audioPrefs?.doa_adzan,
      },
    },
    updatedAt: input?.updatedAt || new Date().toISOString(),
  };
}

export function parseDateKeyAndTimeMs(dateKey: string, timeHHmm: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hour, minute] = timeHHmm.split(":").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0, 0).getTime();
}

export function getAdzanSlotForPrayer(prayer: PrayerName): AudioSlot {
  return prayer === "subuh" ? "adzan_subuh" : "adzan_regular";
}

export function getFollowUpAudioSlot(completedSlot: AudioSlot): AudioSlot | null {
  if (completedSlot === "adzan_subuh" || completedSlot === "adzan_regular") {
    return "doa_adzan";
  }
  return null;
}

export function buildDailyAlarmPlan(
  schedule: DailyPrayerSchedule,
  prefsInput: UserPreferences,
  nowMs: number = Date.now()
): ScheduledAlarmMeta[] {
  const prefs = normalizePreferences(prefsInput);
  const alarms: ScheduledAlarmMeta[] = [];

  for (const prayer of PRAYER_ORDER) {
    if (prefs.muteMap[prayer]) continue;

    const adzanAtMs = parseDateKeyAndTimeMs(schedule.dateKey, schedule.times[prayer]);
    const rule = prefs.tarhiimRules[prayer];

    if (rule.enabled && rule.minutesBefore > 0) {
      const tarhiimAtMs = adzanAtMs - rule.minutesBefore * 60_000;
      if (tarhiimAtMs > nowMs) {
        alarms.push({
          alarmName: `tadzkira_${schedule.dateKey}_${prayer}_tarhiim`,
          prayer,
          kind: "tarhiim",
          slot: "tarhiim",
          triggerAtMs: tarhiimAtMs,
          dateKey: schedule.dateKey,
        });
      }
    }

    if (adzanAtMs > nowMs) {
      alarms.push({
        alarmName: `tadzkira_${schedule.dateKey}_${prayer}_adzan`,
        prayer,
        kind: "adzan",
        slot: getAdzanSlotForPrayer(prayer),
        triggerAtMs: adzanAtMs,
        dateKey: schedule.dateKey,
      });
    }
  }

  return alarms.sort((a, b) => a.triggerAtMs - b.triggerAtMs);
}
