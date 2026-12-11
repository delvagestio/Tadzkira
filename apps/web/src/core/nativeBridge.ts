import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { LocalNotifications, type Channel } from "@capacitor/local-notifications";
import { Share } from "@capacitor/share";
import { calculateOfflinePrayerSchedule } from "./prayerSchedule";
import type {
  DailyPrayerSchedule,
  PrayerName,
  ThemePreference,
  UserPreferences,
} from "./types";

export const NATIVE_NOTIFICATION_CHANNELS = {
  tarhiim: "tadzkira_tarhiim",
  adzan_subuh: "tadzkira_adzan_subuh",
  adzan_regular: "tadzkira_adzan_regular",
} as const;

export const NATIVE_CHANNEL_DEFINITIONS: readonly Channel[] = [
  {
    id: NATIVE_NOTIFICATION_CHANNELS.tarhiim,
    name: "Sholawat Tarhiim",
    description: "Pengingat Sholawat Tarhiim sebelum masuk waktu sholat",
    sound: "tarhiim.wav",
    importance: 5,
    visibility: 1,
    vibration: true,
  },
  {
    id: NATIVE_NOTIFICATION_CHANNELS.adzan_subuh,
    name: "Adzan Subuh",
    description: "Panggilan Adzan Subuh saat masuk waktu fajar",
    sound: "adzan_subuh.wav",
    importance: 5,
    visibility: 1,
    vibration: true,
  },
  {
    id: NATIVE_NOTIFICATION_CHANNELS.adzan_regular,
    name: "Adzan Sholat",
    description: "Panggilan Adzan untuk waktu Dzuhur, Ashar, Maghrib, dan Isya",
    sound: "adzan_regular.wav",
    importance: 5,
    visibility: 1,
    vibration: true,
  },
] as const;

export interface PlannedNotificationItem {
  id: number;
  title: string;
  body: string;
  at: Date;
  dateKey: string;
  kind: "tarhiim" | "adzan";
  prayer: PrayerName;
  channelId: string;
  sound: string;
}

export interface NativeAlarmPermissionsStatus {
  platform: "android" | "web";
  notifications: "granted" | "denied" | "prompt";
  exactAlarm: "granted" | "denied" | "prompt" | "unsupported";
  scheduledCount: number;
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

function resolveChannelAndSound(
  prayer: PrayerName,
  kind: "tarhiim" | "adzan"
): { channelId: string; sound: string } {
  if (kind === "tarhiim") {
    return {
      channelId: NATIVE_NOTIFICATION_CHANNELS.tarhiim,
      sound: "tarhiim.wav",
    };
  }
  if (prayer === "subuh") {
    return {
      channelId: NATIVE_NOTIFICATION_CHANNELS.adzan_subuh,
      sound: "adzan_subuh.wav",
    };
  }
  return {
    channelId: NATIVE_NOTIFICATION_CHANNELS.adzan_regular,
    sound: "adzan_regular.wav",
  };
}

/**
 * Build deterministic future Tarhiim and Adzan reminder entries for a single day.
 */
export function buildNativeReminderPlan(
  schedule: DailyPrayerSchedule,
  prefs: Pick<UserPreferences, "muteMap" | "tarhiimRules">,
  nowMs = Date.now(),
  dayOffset = 0
): PlannedNotificationItem[] {
  const items: PlannedNotificationItem[] = [];
  const baseId = 2100 + dayOffset * 20;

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
        const meta = resolveChannelAndSound(prayer, "tarhiim");
        items.push({
          id: baseId + idx * 2,
          title: `Tarhiim ${PRAYER_LABELS[prayer]}`,
          body: `${tarhiimMinutes} menit menuju waktu ${PRAYER_LABELS[prayer]} (${schedule.locationLabel})`,
          at: tarhiimAt,
          dateKey: schedule.dateKey,
          kind: "tarhiim",
          prayer,
          channelId: meta.channelId,
          sound: meta.sound,
        });
      }
    }

    if (prayerDate.getTime() > nowMs) {
      const meta = resolveChannelAndSound(prayer, "adzan");
      items.push({
        id: baseId + idx * 2 + 1,
        title: `Waktu Sholat ${PRAYER_LABELS[prayer]}`,
        body: `Telah masuk waktu ${PRAYER_LABELS[prayer]} (${schedule.times[prayer]}), ${schedule.locationLabel}`,
        at: prayerDate,
        dateKey: schedule.dateKey,
        kind: "adzan",
        prayer,
        channelId: meta.channelId,
        sound: meta.sound,
      });
    }
  });

  return items;
}

/**
 * Build a rolling multi-day reminder plan (default 7 days) so Android alarms stay active even when the app is not reopened daily.
 */
export function buildMultiDayNativeReminderPlan(
  todaySchedule: DailyPrayerSchedule,
  prefs: UserPreferences,
  days = 7,
  nowMs = Date.now()
): PlannedNotificationItem[] {
  const plan: PlannedNotificationItem[] = [
    ...buildNativeReminderPlan(todaySchedule, prefs, nowMs, 0),
  ];

  const baseAnchor =
    parseLocalPrayerDate(todaySchedule.dateKey, "12:00") ?? new Date(nowMs);

  for (let dayOffset = 1; dayOffset < days; dayOffset++) {
    const targetDate = new Date(baseAnchor);
    targetDate.setDate(targetDate.getDate() + dayOffset);
    const futureSchedule = calculateOfflinePrayerSchedule(prefs, targetDate);
    plan.push(...buildNativeReminderPlan(futureSchedule, prefs, nowMs, dayOffset));
  }

  return plan;
}

/**
 * Ensure the three dedicated Android prayer audio channels exist before scheduling.
 */
export async function ensureNativeNotificationChannels(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }
  for (const channel of NATIVE_CHANNEL_DEFINITIONS) {
    try {
      await LocalNotifications.createChannel(channel);
    } catch {
      // Ignore unsupported channel creation errors on older builds.
    }
  }
}

/**
 * Inspect notification and exact-alarm permission state plus pending scheduled reminder count.
 */
export async function getNativeAlarmPermissionsStatus(): Promise<NativeAlarmPermissionsStatus> {
  if (!Capacitor.isNativePlatform()) {
    return {
      platform: "web",
      notifications:
        typeof Notification !== "undefined" && Notification.permission === "granted"
          ? "granted"
          : typeof Notification !== "undefined" && Notification.permission === "denied"
            ? "denied"
            : "prompt",
      exactAlarm: "unsupported",
      scheduledCount: 0,
    };
  }

  try {
    const [displayPerm, exactSetting, pending] = await Promise.all([
      LocalNotifications.checkPermissions(),
      LocalNotifications.checkExactNotificationSetting().catch(() => ({
        exact_alarm: "granted" as const,
      })),
      LocalNotifications.getPending().catch(() => ({ notifications: [] })),
    ]);

    const notifications =
      displayPerm.display === "granted"
        ? "granted"
        : displayPerm.display === "denied"
          ? "denied"
          : "prompt";
    const exactAlarm =
      exactSetting.exact_alarm === "granted"
        ? "granted"
        : exactSetting.exact_alarm === "denied"
          ? "denied"
          : "prompt";

    return {
      platform: "android",
      notifications,
      exactAlarm,
      scheduledCount: pending.notifications.length,
    };
  } catch {
    return {
      platform: "android",
      notifications: "prompt",
      exactAlarm: "prompt",
      scheduledCount: 0,
    };
  }
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return false;
  }
  try {
    const result = await LocalNotifications.requestPermissions();
    return result.display === "granted";
  } catch {
    return false;
  }
}

export async function openNativeExactAlarmSettings(): Promise<"granted" | "denied" | "prompt"> {
  if (!Capacitor.isNativePlatform()) {
    return "prompt";
  }
  try {
    const res = await LocalNotifications.changeExactNotificationSetting();
    return res.exact_alarm === "granted"
      ? "granted"
      : res.exact_alarm === "denied"
        ? "denied"
        : "prompt";
  } catch {
    return "prompt";
  }
}

/**
 * Schedule Android rolling 7-day local notifications with dedicated Tarhiim/Adzan audio channels.
 */
export async function scheduleNativePrayerReminders(
  schedule: DailyPrayerSchedule,
  prefs: UserPreferences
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

    await ensureNativeNotificationChannels();

    const exactCheck = await LocalNotifications.checkExactNotificationSetting().catch(() => ({
      exact_alarm: "denied",
    }));
    const allowExact = exactCheck.exact_alarm === "granted";

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    const plan = buildMultiDayNativeReminderPlan(schedule, prefs, 7);
    if (plan.length === 0) {
      return 0;
    }

    await LocalNotifications.schedule({
      notifications: plan.map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        channelId: item.channelId,
        sound: item.sound,
        isExactNotification: allowExact,
        schedule: { at: item.at, allowWhileIdle: true },
      })),
    });
    return plan.length;
  } catch {
    return 0;
  }
}

/**
 * Trigger tactile haptic feedback for Tasbih taps and cycle completions.
 */
export async function triggerTasbihHaptic(
  kind: "tap" | "cycle",
  enabled: boolean
): Promise<void> {
  if (!enabled) return;

  if (Capacitor.isNativePlatform()) {
    try {
      if (kind === "cycle") {
        await Haptics.notification({ type: NotificationType.Success });
      } else {
        await Haptics.impact({ style: ImpactStyle.Light });
      }
      return;
    } catch {
      // Fall back to web Vibration API below if unavailable.
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate(kind === "cycle" ? [35, 45, 35] : 12);
  }
}

/**
 * Export JSON backup via native Android Share Sheet or browser file download.
 */
export async function exportJsonFileNativeOrWeb(
  fileName: string,
  jsonContent: string
): Promise<"shared" | "downloaded"> {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: fileName,
      data: jsonContent,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    await Share.share({
      title: "Cadangan Ibadahku Tadzkira",
      text: "Berkas cadangan catatan ibadah dan penanda Al-Qur'an Tadzkira.",
      files: [written.uri],
      dialogTitle: "Simpan atau Bagikan Cadangan JSON",
    });
    return "shared";
  }

  const blob = new Blob([jsonContent], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return "downloaded";
}

/**
 * Handle Android hardware/gesture Back navigation cleanly before minimizing the app.
 */
export async function registerAndroidBackHandler(
  handler: () => boolean
): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => undefined;
  }
  const listener = await CapacitorApp.addListener("backButton", () => {
    const handled = handler();
    if (!handled) {
      void CapacitorApp.minimizeApp().catch(() => undefined);
    }
  });
  return () => {
    void listener.remove();
  };
}

/**
 * Refresh schedules and native reminders when the app returns to foreground.
 */
export async function registerNativeResumeHandler(handler: () => void): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => undefined;
  }
  const listener = await CapacitorApp.addListener("appStateChange", ({ isActive }) => {
    if (isActive) {
      handler();
    }
  });
  return () => {
    void listener.remove();
  };
}
