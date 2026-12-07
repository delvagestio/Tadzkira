import {
  getOrFetchDailySchedule,
  searchMyQuranCities,
} from "../core/prayerSchedule";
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
} from "../shared/constants";
import type { RuntimeMessage, RuntimeResponse } from "../shared/messages";
import type {
  AudioPlaybackState,
  AudioSlot,
  DashboardState,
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
      reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK],
      justification:
        "Memutar Sholawat Tarhiim, Adzan Reguler, dan Adzan Subuh di latar belakang.",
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
    if (alarm.name.startsWith("tadzkira_")) {
      await chrome.alarms.clear(alarm.name);
    }
  }
}

async function syncScheduleAndAlarms(options?: {
  forceRefresh?: boolean;
}): Promise<DashboardState> {
  const settings = await getUserSettings();
  const schedule = await getOrFetchDailySchedule(settings, {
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

  await saveScheduledAlarms(alarmPlan);
  const playback = await getPlaybackState();

  return {
    settings,
    schedule,
    alarms: alarmPlan,
    playback,
  };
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
      const state = await syncScheduleAndAlarms({ forceRefresh: true });
      return { ok: true, data: state };
    }
    case "SEARCH_CITIES": {
      const cities = await searchMyQuranCities(message.keyword);
      return { ok: true, data: cities };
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
    await syncScheduleAndAlarms({ forceRefresh: true });
  })();
});

chrome.runtime.onStartup.addListener(() => {
  void (async () => {
    await syncScheduleAndAlarms({ forceRefresh: false });
  })();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  void handleAlarmFired(alarm);
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (
    message.type === "OFFSCREEN_PLAY_AUDIO" ||
    message.type === "OFFSCREEN_STOP_AUDIO" ||
    message.type === "OFFSCREEN_SET_VOLUME"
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
