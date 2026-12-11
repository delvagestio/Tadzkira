import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import type {
  DailyPrayerSchedule,
  PrayerName,
  ThemePreference,
  UserPreferences,
} from "./types";

export interface PlannedNotificationItem {
  id: number;
  title: string;
  body: string;
  at: Date;
  kind: "tarhiim" | "adzan";
  prayer: PrayerName;
}

const ORDERED_PRAYERS: PrayerName[] = [
  "subuh",
  "dzuhur",
  "ashar",
  "maghrib",
  "isya",
];

const PRAYER_LABELS: Record<PrayerName, string> = {
  subuh: "Subuh",
  dzuhur: "Dzuhur",
  ashar: "Ashar",
  maghrib: "Maghrib",
  isya: "Isya",
};

export function getRuntimePlatform(): "android" | "web" {
  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
    return "android";
  }
  return "web";
}

/**
 * Sync native Android status bar and navigation bar icon contrast with active theme.
 */
export async function syncNativeSystemBars(theme: ThemePreference): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }
  try {
    const style =
      theme === "light"
        ? SystemBarsStyle.Light
        : theme === "dark"
          ? SystemBarsStyle.Dark
          : SystemBarsStyle.Default;
    await SystemBars.setStyle({ style });
  } catch {
    // Ignore when WebView SystemBars bridge is unavailable.
  }
}

function parseLocalPrayerDate(dateKey: string, hhmm: string): Date | null {
  const dateParts = dateKey.split("-").map(Number);
  const timeParts = hhmm.split(":").map(Number);
  if (dateParts.length !== 3 || timeParts.length !== 2) return null;
  const [year, month, day] = dateParts;
  const [hour, minute] = timeParts;
  if ([year, month, day, hour, minute].some((n) => !Number.isFinite(n))) {
    return null;
  }
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

/**
 * Build deterministic future Tarhiim and Adzan reminder entries matching Tadzkira Phase 1 rules.
 */
export function buildNativeReminderPlan(
  schedule: DailyPrayerSchedule,
  prefs: Pick<UserPreferences, "muteMap" | "tarhiimRules">,
  nowMs = Date.now()
): PlannedNotificationItem[] {
  const items: PlannedNotificationItem[] = [];

  ORDERED_PRAYERS.forEach((prayer, idx) => {
    if (prefs.muteMap[prayer]) return;
    const prayerDate = parseLocalPrayerDate(schedule.dateKey, schedule.times[prayer]);
    if (!prayerDate) return;

    const rule = prefs.tarhiimRules[prayer];
    const tarhiimMinutes =
      prayer === "subuh"
        ? 10
        : prayer === "isya"
          ? 0
          : rule.enabled
            ? Math.min(10, Math.max(5, rule.minutesBefore))
            : 0;

    if (tarhiimMinutes > 0) {
      const tarhiimAt = new Date(prayerDate.getTime() - tarhiimMinutes * 60 * 1000);
      if (tarhiimAt.getTime() > nowMs) {
        items.push({
          id: 2100 + idx * 2,
          title: `Tarhiim ${PRAYER_LABELS[prayer]}`,
          body: `${tarhiimMinutes} menit menuju waktu ${PRAYER_LABELS[prayer]} (${schedule.locationLabel})`,
          at: tarhiimAt,
          kind: "tarhiim",
          prayer,
        });
      }
    }

    if (prayerDate.getTime() > nowMs) {
      items.push({
        id: 2100 + idx * 2 + 1,
        title: `Waktu Sholat ${PRAYER_LABELS[prayer]}`,
        body: `Telah masuk waktu ${PRAYER_LABELS[prayer]} (${schedule.times[prayer]}) — ${schedule.locationLabel}`,
        at: prayerDate,
        kind: "adzan",
        prayer,
      });
    }
  });

  return items;
}

/**
 * Schedule Android exact local notifications on Capacitor builds; no-op cleanly on Web PWA.
 */
export async function scheduleNativePrayerReminders(
  schedule: DailyPrayerSchedule,
  prefs: Pick<UserPreferences, "muteMap" | "tarhiimRules">
): Promise<number> {
  if (!Capacitor.isNativePlatform()) {
    return 0;
  }

  try {
    const perms = await LocalNotifications.checkPermissions();
    if (perms.display !== "granted") {
      const requested = await LocalNotifications.requestPermissions();
      if (requested.display !== "granted") {
        return 0;
      }
    }

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    const plan = buildNativeReminderPlan(schedule, prefs);
    if (plan.length === 0) {
      return 0;
    }

    await LocalNotifications.schedule({
      notifications: plan.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        schedule: { at: item.at, allowWhileIdle: true },
      })),
    });
    return plan.length;
  } catch {
    return 0;
  }
}
