import { buildLocationPreference, hasLocationShifted } from "../core/location";
import { getOrComputeDailySchedule } from "../core/prayerSchedule";
import {
  IDLE_PLAYBACK_STATE,
  getPlaybackState,
  getScheduledAlarms,
  getUserSettings,
  savePlaybackState,
  saveScheduledAlarms,
  saveUserSettings,
} from "../core/storage";
import { buildDailyAlarmPlan, getFollowUpAudioSlot } from "../core/tarhiimRules";
import {
  BUNDLED_AUDIO_PATHS,
  DAILY_REFRESH_ALARM,
  LOCATION_REFRESH_ALARM,
  LOCATION_REFRESH_PERIOD_MINUTES,
} from "../shared/constants";
import type { RuntimeMessage, RuntimeResponse } from "../shared/messages";
import type {
  AudioPlaybackState,
  AudioSlot,
  DashboardState,
  GeoCoordinates,
  PrayerName,
  UserSettings,
} from "../shared/types";

const OFFSCREEN_DOCUMENT_PATH = "src/offscreen/offscreen.html";

function getNextMidnightRefreshMs(now: Date = new Date()): number {
  const next = new Date(now);
  next.setDate(next.getDate() + 1);
  next.setHours(0, 2, 0, 0);
  return next.getTime();
}

async function ensureOffscreenDocument(): Promise<void> {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
    documentUrls: [offscreenUrl],
  });

  if (existingContexts.length > 0) {
    return;
  }

  try {
    await chrome.offscreen.createDocument({
      url: OFFSCREEN_DOCUMENT_PATH,
      reasons: [
        chrome.offscreen.Reason.AUDIO_PLAYBACK,
        chrome.offscreen.Reason.GEOLOCATION,
      ],
      justification:
        "Memutar Sholawat Tarhiim, Adzan, Doa Setelah Adzan, dan membaca geolokasi berkala di latar belakang.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (!message.includes("Only a single offscreen document")) {
      throw err;
    }
  }
}

async function clearPrayerAlarms(): Promise<void> {
  const allAlarms = await chrome.alarms.getAll();
  for (const alarm of allAlarms) {
    if (
      alarm.name.startsWith("tadzkira_") &&
      alarm.name !== LOCATION_REFRESH_ALARM &&
      alarm.name !== DAILY_REFRESH_ALARM
    ) {
      await chrome.alarms.clear(alarm.name);
    }
  }
}

async function ensureLocationRefreshAlarm(): Promise<void> {
  const existing = await chrome.alarms.get(LOCATION_REFRESH_ALARM);
  if (!existing) {
    await chrome.alarms.create(LOCATION_REFRESH_ALARM, {
      periodInMinutes: LOCATION_REFRESH_PERIOD_MINUTES,
    });
  }
}

async function syncScheduleAndAlarms(options?: {
  forceRefresh?: boolean;
}): Promise<DashboardState> {
  const settings = await getUserSettings();
  const schedule = await getOrComputeDailySchedule(settings, {
    forceRefresh: options?.forceRefresh ?? false,
  });
  const alarmPlan = buildDailyAlarmPlan(schedule, settings, Date.now());

  await clearPrayerAlarms();
  for (const meta of alarmPlan) {
    await chrome.alarms.create(meta.alarmName, { when: meta.triggerAtMs });
  }
  await chrome.alarms.create(DAILY_REFRESH_ALARM, {
    when: getNextMidnightRefreshMs(),
  });
  await ensureLocationRefreshAlarm();

  await saveScheduledAlarms(alarmPlan);
  const playback = await getPlaybackState();

  return {
    settings,
    schedule,
    alarms: alarmPlan,
    playback,
  };
}

async function requestOffscreenGeolocation(): Promise<GeoCoordinates> {
  await ensureOffscreenDocument();
  const response = (await chrome.runtime.sendMessage({
    type: "OFFSCREEN_GET_GEOLOCATION",
  } satisfies RuntimeMessage)) as RuntimeResponse<GeoCoordinates> | undefined;

  if (!response?.ok) {
    throw new Error(response?.error || "Gagal membaca lokasi perangkat.");
  }
  return response.data;
}

async function refreshLocationAndSync(options?: {
  forceRecalculate?: boolean;
  coords?: GeoCoordinates;
  error?: string;
}): Promise<DashboardState> {
  const settings = await getUserSettings();

  let coords: GeoCoordinates | null = options?.coords ?? null;
  let geoError = options?.error;

  if (!coords && !geoError) {
    try {
      coords = await requestOffscreenGeolocation();
    } catch (err) {
      geoError =
        err instanceof Error ? err.message : "Gagal membaca lokasi perangkat.";
    }
  }

  if (coords) {
    const shifted = hasLocationShifted(
      settings.location.latitude,
      settings.location.longitude,
      coords.latitude,
      coords.longitude
    );
    const shouldRecalc = Boolean(
      options?.forceRecalculate || shifted || settings.location.source === "default"
    );

    const nextLocation = shouldRecalc
      ? buildLocationPreference(coords.latitude, coords.longitude, {
          source: "geolocation",
        })
      : {
          ...settings.location,
          source: "geolocation" as const,
          updatedAt: new Date().toISOString(),
          lastError: undefined,
        };

    await saveUserSettings({
      ...settings,
      location: nextLocation,
    });

    return await syncScheduleAndAlarms({ forceRefresh: shouldRecalc });
  }

  await saveUserSettings({
    ...settings,
    location: {
      ...settings.location,
      source: settings.location.source === "geolocation" ? "cached" : settings.location.source,
      lastError: geoError || "Gagal membaca lokasi perangkat.",
    },
  });

  return await syncScheduleAndAlarms({
    forceRefresh: Boolean(options?.forceRecalculate),
  });
}

async function triggerAudioPlayback(
  slot: AudioSlot,
  prayer: PrayerName | "test"
): Promise<AudioPlaybackState> {
  const settings = await getUserSettings();
  const slotPref = settings.audioPrefs[slot];

  await ensureOffscreenDocument();
  const response = (await chrome.runtime.sendMessage({
    type: "OFFSCREEN_PLAY_AUDIO",
    slot,
    prayer,
    sourceType: slotPref.sourceType,
    streamUrl: slotPref.streamUrl,
    bundledPath: BUNDLED_AUDIO_PATHS[slot],
    volume: settings.volume,
  } satisfies RuntimeMessage)) as RuntimeResponse<AudioPlaybackState> | undefined;

  if (!response?.ok) {
    const failedState: AudioPlaybackState = {
      ...IDLE_PLAYBACK_STATE,
      prayer,
      trackSlot: slot,
      errorMessage: response?.error || "Gagal memulai pemutar audio.",
    };
    await savePlaybackState(failedState);
    return failedState;
  }

  await savePlaybackState(response.data);
  return response.data;
}

async function stopActiveAudio(): Promise<AudioPlaybackState> {
  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
    documentUrls: [offscreenUrl],
  });

  if (existingContexts.length > 0) {
    try {
      await chrome.runtime.sendMessage({
        type: "OFFSCREEN_STOP_AUDIO",
      } satisfies RuntimeMessage);
    } catch {
      // Abaikan jika offscreen baru saja tertutup
    }
  }

  await savePlaybackState(IDLE_PLAYBACK_STATE);
  return IDLE_PLAYBACK_STATE;
}

async function updateAudioVolume(rawVolume: number): Promise<UserSettings> {
  const settings = await getUserSettings();
  const updated = await saveUserSettings({
    ...settings,
    volume: rawVolume,
  });

  const offscreenUrl = chrome.runtime.getURL(OFFSCREEN_DOCUMENT_PATH);
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
    documentUrls: [offscreenUrl],
  });

  if (existingContexts.length > 0) {
    try {
      await chrome.runtime.sendMessage({
        type: "OFFSCREEN_SET_VOLUME",
        volume: updated.volume,
      } satisfies RuntimeMessage);
    } catch {
      // Volume baru tetap tersimpan untuk pemutaran berikutnya
    }
  }

  return updated;
}

async function handleAlarmFired(alarm: chrome.alarms.Alarm): Promise<void> {
  if (alarm.name === DAILY_REFRESH_ALARM) {
    await syncScheduleAndAlarms({ forceRefresh: true });
    await refreshLocationAndSync({ forceRecalculate: false });
    return;
  }

  if (alarm.name === LOCATION_REFRESH_ALARM) {
    await refreshLocationAndSync({ forceRecalculate: false });
    return;
  }

  if (!alarm.name.startsWith("tadzkira_")) {
    return;
  }

  const alarms = await getScheduledAlarms();
  const matched = alarms.find((item) => item.alarmName === alarm.name);
  if (!matched) {
    return;
  }

  const settings = await getUserSettings();
  if (settings.muteMap[matched.prayer]) {
    return;
  }

  await triggerAudioPlayback(matched.slot, matched.prayer);
}

async function handleRuntimeMessage(
  message: RuntimeMessage
): Promise<RuntimeResponse<unknown>> {
  switch (message.type) {
    case "GET_DASHBOARD_STATE": {
      const state = await syncScheduleAndAlarms({ forceRefresh: false });
      return { ok: true, data: state };
    }
    case "SAVE_SETTINGS": {
      await saveUserSettings(message.settings);
      const state = await syncScheduleAndAlarms({ forceRefresh: true });
      return { ok: true, data: state };
    }
    case "REFRESH_SCHEDULE": {
      const state = await refreshLocationAndSync({ forceRecalculate: true });
      return { ok: true, data: state };
    }
    case "SYNC_LOCATION": {
      const state = await refreshLocationAndSync({
        forceRecalculate: message.forceRecalculate,
        coords: message.coords,
        error: message.error,
      });
      return { ok: true, data: state };
    }
    case "PLAY_TEST_AUDIO": {
      const playback = await triggerAudioPlayback(message.slot, "test");
      return { ok: true, data: playback };
    }
    case "STOP_AUDIO": {
      const playback = await stopActiveAudio();
      return { ok: true, data: playback };
    }
    case "SET_VOLUME": {
      const settings = await updateAudioVolume(message.volume);
      return { ok: true, data: settings };
    }
    case "OFFSCREEN_AUDIO_STATUS": {
      await savePlaybackState(message.playback);
      return { ok: true, data: message.playback };
    }
    case "OFFSCREEN_AUDIO_ENDED": {
      const followUpSlot = getFollowUpAudioSlot(message.slot);
      if (followUpSlot) {
        if (message.prayer !== "test") {
          const settings = await getUserSettings();
          if (settings.muteMap[message.prayer]) {
            await savePlaybackState(IDLE_PLAYBACK_STATE);
            return { ok: true, data: IDLE_PLAYBACK_STATE };
          }
        }
        const nextPlayback = await triggerAudioPlayback(followUpSlot, message.prayer);
        return { ok: true, data: nextPlayback };
      }
      await savePlaybackState(IDLE_PLAYBACK_STATE);
      return { ok: true, data: IDLE_PLAYBACK_STATE };
    }
    default:
      return { ok: false, error: "Pesan tidak dikenal." };
  }
}

// Daftarkan seluruh listener secara sinkron pada level teratas Service Worker
chrome.runtime.onInstalled.addListener(() => {
  void (async () => {
    await ensureLocationRefreshAlarm();
    await syncScheduleAndAlarms({ forceRefresh: true });
    await refreshLocationAndSync({ forceRecalculate: false });
  })();
});

chrome.runtime.onStartup.addListener(() => {
  void (async () => {
    await ensureLocationRefreshAlarm();
    await syncScheduleAndAlarms({ forceRefresh: false });
    await refreshLocationAndSync({ forceRecalculate: false });
  })();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  void handleAlarmFired(alarm);
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (
    message.type === "OFFSCREEN_PLAY_AUDIO" ||
    message.type === "OFFSCREEN_STOP_AUDIO" ||
    message.type === "OFFSCREEN_SET_VOLUME" ||
    message.type === "OFFSCREEN_GET_GEOLOCATION"
  ) {
    return false;
  }

  (async () => {
    try {
      const result = await handleRuntimeMessage(message);
      sendResponse(result);
    } catch (err) {
      sendResponse({
        ok: false,
        error: err instanceof Error ? err.message : "Terjadi kesalahan layanan latar.",
      } satisfies RuntimeResponse<never>);
    }
  })();

  return true;
});
