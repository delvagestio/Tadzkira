import { getCustomAudioFile, validateHttpsAudioUrl } from "../core/audioStorage";
import { requestBrowserGeolocation } from "../core/location";
import type { RuntimeMessage, RuntimeResponse } from "../shared/messages";
import type {
  AudioPlaybackState,
  AudioSlot,
  AudioSourceType,
  GeoCoordinates,
  PrayerName,
} from "../shared/types";

let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let currentVolume = 0.8;

async function reportPlaybackState(playback: AudioPlaybackState): Promise<void> {
  try {
    await chrome.runtime.sendMessage({
      type: "OFFSCREEN_AUDIO_STATUS",
      playback,
    } satisfies RuntimeMessage);
  } catch {
    // Abaikan jika service worker sedang tidur sesaat setelah pesan dikirim
  }
}

function cleanupCurrentAudio(): void {
  if (activeAudio) {
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio.pause();
    activeAudio.removeAttribute("src");
    activeAudio.load();
    activeAudio = null;
  }
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl);
    activeObjectUrl = null;
  }
}

function playUrlWithTimeout(
  url: string,
  volume: number,
  timeoutMs: number
): Promise<HTMLAudioElement> {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    audio.volume = volume;
    audio.preload = "auto";
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      audio.pause();
      reject(new Error("Waktu tunggu pemuatan streaming habis."));
    }, timeoutMs);

    const onCanPlay = async () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      try {
        await audio.play();
        resolve(audio);
      } catch (err) {
        reject(err instanceof Error ? err : new Error("Gagal memutar audio."));
      }
    };

    const onError = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      reject(new Error("Gagal memuat sumber audio."));
    };

    audio.addEventListener("canplaythrough", onCanPlay, { once: true });
    audio.addEventListener("error", onError, { once: true });
    audio.src = url;
    audio.load();
  });
}

function attachEndedListeners(
  audio: HTMLAudioElement,
  prayer: PrayerName | "test",
  slot: AudioSlot,
  sourceType: AudioSourceType
): void {
  audio.onended = async () => {
    cleanupCurrentAudio();
    try {
      await chrome.runtime.sendMessage({
        type: "OFFSCREEN_AUDIO_ENDED",
        prayer,
        slot,
      } satisfies RuntimeMessage);
    } catch {
      await reportPlaybackState({
        id: "current",
        isPlaying: false,
        prayer: null,
        trackSlot: null,
        sourceType: null,
        startedAt: null,
      });
    }
  };

  audio.onerror = async () => {
    cleanupCurrentAudio();
    await reportPlaybackState({
      id: "current",
      isPlaying: false,
      prayer,
      trackSlot: slot,
      sourceType,
      errorMessage: "Pemutaran audio terhenti karena kendala media.",
      startedAt: null,
    });
  };
}

async function handlePlayAudio(params: {
  slot: AudioSlot;
  prayer: PrayerName | "test";
  sourceType: AudioSourceType;
  streamUrl: string;
  bundledPath: string;
  volume: number;
}): Promise<AudioPlaybackState> {
  cleanupCurrentAudio();
  currentVolume = Math.min(1, Math.max(0, params.volume));
  const fallbackUrl = chrome.runtime.getURL(params.bundledPath);

  let resolvedSourceType: AudioSourceType = params.sourceType;
  let errorNotice: string | undefined;
  let audioElement: HTMLAudioElement;

  if (params.sourceType === "custom_idb") {
    try {
      const stored = await getCustomAudioFile(params.slot);
      if (stored?.blob) {
        activeObjectUrl = URL.createObjectURL(stored.blob);
        audioElement = await playUrlWithTimeout(activeObjectUrl, currentVolume, 5000);
      } else {
        throw new Error("File audio pribadi belum ditemukan di penyimpanan.");
      }
    } catch {
      resolvedSourceType = "bundled";
      errorNotice = "Audio pribadi tidak tersedia; beralih ke audio bawaan lokal.";
      cleanupCurrentAudio();
      audioElement = await playUrlWithTimeout(fallbackUrl, currentVolume, 5000);
    }
  } else if (params.sourceType === "stream_https") {
    const urlCheck = validateHttpsAudioUrl(params.streamUrl);
    if (urlCheck.valid) {
      try {
        audioElement = await playUrlWithTimeout(
          urlCheck.normalizedUrl,
          currentVolume,
          8000
        );
      } catch {
        resolvedSourceType = "bundled";
        errorNotice = "Streaming tidak dapat dijangkau; beralih ke audio bawaan lokal.";
        cleanupCurrentAudio();
        audioElement = await playUrlWithTimeout(fallbackUrl, currentVolume, 5000);
      }
    } else {
      resolvedSourceType = "bundled";
      errorNotice = `${urlCheck.reason} Beralih ke audio bawaan lokal.`;
      audioElement = await playUrlWithTimeout(fallbackUrl, currentVolume, 5000);
    }
  } else {
    resolvedSourceType = "bundled";
    audioElement = await playUrlWithTimeout(fallbackUrl, currentVolume, 5000);
  }

  activeAudio = audioElement;
  attachEndedListeners(
    audioElement,
    params.prayer,
    params.slot,
    resolvedSourceType
  );

  const state: AudioPlaybackState = {
    id: "current",
    isPlaying: true,
    prayer: params.prayer,
    trackSlot: params.slot,
    sourceType: resolvedSourceType,
    errorMessage: errorNotice,
    startedAt: new Date().toISOString(),
  };
  await reportPlaybackState(state);
  return state;
}

async function handleStopAudio(): Promise<AudioPlaybackState> {
  cleanupCurrentAudio();
  const idle: AudioPlaybackState = {
    id: "current",
    isPlaying: false,
    prayer: null,
    trackSlot: null,
    sourceType: null,
    startedAt: null,
  };
  await reportPlaybackState(idle);
  return idle;
}

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (
    message.type !== "OFFSCREEN_PLAY_AUDIO" &&
    message.type !== "OFFSCREEN_STOP_AUDIO" &&
    message.type !== "OFFSCREEN_SET_VOLUME" &&
    message.type !== "OFFSCREEN_GET_GEOLOCATION"
  ) {
    return false;
  }

  (async () => {
    try {
      if (message.type === "OFFSCREEN_PLAY_AUDIO") {
        const state = await handlePlayAudio(message);
        sendResponse({ ok: true, data: state } satisfies RuntimeResponse<AudioPlaybackState>);
        return;
      }

      if (message.type === "OFFSCREEN_STOP_AUDIO") {
        const state = await handleStopAudio();
        sendResponse({ ok: true, data: state } satisfies RuntimeResponse<AudioPlaybackState>);
        return;
      }

      if (message.type === "OFFSCREEN_SET_VOLUME") {
        currentVolume = Math.min(1, Math.max(0, message.volume));
        if (activeAudio) {
          activeAudio.volume = currentVolume;
        }
        sendResponse({ ok: true, data: { volume: currentVolume } } satisfies RuntimeResponse<{
          volume: number;
        }>);
        return;
      }

      if (message.type === "OFFSCREEN_GET_GEOLOCATION") {
        const coords = await requestBrowserGeolocation(10_000);
        sendResponse({ ok: true, data: coords } satisfies RuntimeResponse<GeoCoordinates>);
      }
    } catch (err) {
      sendResponse({
        ok: false,
        error: err instanceof Error ? err.message : "Kesalahan pemroses offscreen.",
      } satisfies RuntimeResponse<never>);
    }
  })();

  return true;
});
