import { buildLocationPreference, hasLocationShifted } from "../core/location";
import { getOrComputeDailySchedule } from "../core/prayerSchedule";
import {
  IDLE_PLAYBACK_STATE,
  getPlaybackState,
  getScheduledAlarms,
  getUserSettings,
  saveUserSettings,
} from "../core/storage";
import type { RuntimeMessage, RuntimeResponse } from "./messages";
import type {
  AudioPlaybackState,
  AudioSlot,
  DashboardState,
  GeoCoordinates,
  UserSettings,
} from "./types";

function hasExtensionMessaging(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.runtime?.sendMessage);
}

async function sendRuntimeMessage<T>(message: RuntimeMessage): Promise<T> {
  const response = (await chrome.runtime.sendMessage(message)) as
    | RuntimeResponse<T>
    | undefined;
  if (!response) {
    throw new Error("Tidak ada respons dari layanan latar ekstensi.");
  }
  if (!response.ok) {
    throw new Error(response.error);
  }
  return response.data;
}

export async function getDashboardState(): Promise<DashboardState> {
  if (hasExtensionMessaging()) {
    return await sendRuntimeMessage<DashboardState>({
      type: "GET_DASHBOARD_STATE",
    });
  }
  const settings = await getUserSettings();
  const schedule = await getOrComputeDailySchedule(settings);
  const alarms = await getScheduledAlarms();
  const playback = await getPlaybackState();
  return { settings, schedule, alarms, playback };
}

export async function saveExtensionSettings(
  settings: UserSettings
): Promise<DashboardState> {
  if (hasExtensionMessaging()) {
    return await sendRuntimeMessage<DashboardState>({
      type: "SAVE_SETTINGS",
      settings,
    });
  }
  const saved = await saveUserSettings(settings);
  const schedule = await getOrComputeDailySchedule(saved, { forceRefresh: true });
  return {
    settings: saved,
    schedule,
    alarms: await getScheduledAlarms(),
    playback: await getPlaybackState(),
  };
}

export async function refreshPrayerSchedule(): Promise<DashboardState> {
  if (hasExtensionMessaging()) {
    return await sendRuntimeMessage<DashboardState>({
      type: "REFRESH_SCHEDULE",
    });
  }
  const settings = await getUserSettings();
  const schedule = await getOrComputeDailySchedule(settings, { forceRefresh: true });
  return {
    settings,
    schedule,
    alarms: await getScheduledAlarms(),
    playback: await getPlaybackState(),
  };
}

export async function syncDeviceLocation(options?: {
  forceRecalculate?: boolean;
  coords?: GeoCoordinates;
  error?: string;
}): Promise<DashboardState> {
  if (hasExtensionMessaging()) {
    return await sendRuntimeMessage<DashboardState>({
      type: "SYNC_LOCATION",
      forceRecalculate: options?.forceRecalculate,
      coords: options?.coords,
      error: options?.error,
    });
  }

  const settings = await getUserSettings();
  let nextSettings = settings;
  let shouldRecalc = Boolean(options?.forceRecalculate);

  if (options?.coords) {
    const shifted = hasLocationShifted(
      settings.location.latitude,
      settings.location.longitude,
      options.coords.latitude,
      options.coords.longitude
    );
    shouldRecalc = shouldRecalc || shifted || settings.location.source === "default";
    const nextLocation = shouldRecalc
      ? buildLocationPreference(options.coords.latitude, options.coords.longitude, {
          source: "geolocation",
        })
      : {
          ...settings.location,
          source: "geolocation" as const,
          updatedAt: new Date().toISOString(),
          lastError: undefined,
        };
    nextSettings = await saveUserSettings({ ...settings, location: nextLocation });
  } else if (options?.error) {
    nextSettings = await saveUserSettings({
      ...settings,
      location: {
        ...settings.location,
        source: settings.location.source === "geolocation" ? "cached" : settings.location.source,
        lastError: options.error,
      },
    });
  }

  const schedule = await getOrComputeDailySchedule(nextSettings, {
    forceRefresh: shouldRecalc,
  });
  return {
    settings: nextSettings,
    schedule,
    alarms: await getScheduledAlarms(),
    playback: await getPlaybackState(),
  };
}

export async function playTestAudio(slot: AudioSlot): Promise<AudioPlaybackState> {
  if (hasExtensionMessaging()) {
    return await sendRuntimeMessage<AudioPlaybackState>({
      type: "PLAY_TEST_AUDIO",
      slot,
    });
  }
  return {
    ...IDLE_PLAYBACK_STATE,
    errorMessage: "Pemutar audio latar hanya aktif saat dimuat sebagai ekstensi.",
  };
}

export async function stopExtensionAudio(): Promise<AudioPlaybackState> {
  if (hasExtensionMessaging()) {
    return await sendRuntimeMessage<AudioPlaybackState>({
      type: "STOP_AUDIO",
    });
  }
  return IDLE_PLAYBACK_STATE;
}

export async function setExtensionVolume(volume: number): Promise<UserSettings> {
  if (hasExtensionMessaging()) {
    return await sendRuntimeMessage<UserSettings>({
      type: "SET_VOLUME",
      volume,
    });
  }
  const settings = await getUserSettings();
  return await saveUserSettings({ ...settings, volume });
}
