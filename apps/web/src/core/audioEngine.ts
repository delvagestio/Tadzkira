import {
  ALLOWED_AUDIO_MIME_TYPES,
  BUNDLED_AUDIO_PATHS,
  MAX_CUSTOM_AUDIO_BYTES,
} from "./constants";
import { getFollowUpAudioSlot } from "./tarhiimRules";
import type {
  AudioPlaybackState,
  AudioSlot,
  AudioSourceType,
  PrayerName,
  UserPreferences,
} from "./types";
import { getCustomAudio } from "./webDb";

export function validateCustomAudioFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: true } | { valid: false; reason: string } {
  if (file.size <= 0) {
    return { valid: false, reason: "File audio kosong." };
  }
  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    return { valid: false, reason: "Ukuran file maksimal 15 MB." };
  }
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt =
    lowerName.endsWith(".mp3") ||
    lowerName.endsWith(".ogg") ||
    lowerName.endsWith(".wav") ||
    lowerName.endsWith(".webm");
  const hasAllowedMime = (ALLOWED_AUDIO_MIME_TYPES as readonly string[]).includes(
    file.type.toLowerCase()
  );

  if (!hasAllowedMime && !hasAllowedExt) {
    return {
      valid: false,
      reason: "Format audio harus MP3, OGG, WAV, atau WebM.",
    };
  }
  return { valid: true };
}

export function validateHttpsAudioUrl(rawUrl: string): {
  valid: true;
  normalizedUrl: string;
} | {
  valid: false;
  reason: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: "URL streaming tidak boleh kosong." };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return {
        valid: false,
        reason: "URL streaming wajib menggunakan protokol HTTPS yang aman.",
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, reason: "Format URL streaming tidak valid." };
  }
}

export class WebAudioEngine {
  private currentAudio: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private state: AudioPlaybackState = {
    isPlaying: false,
    prayer: null,
    trackSlot: null,
    sourceType: null,
    startedAt: null,
  };
  private listeners = new Set<(state: AudioPlaybackState) => void>();

  getState(): AudioPlaybackState {
    return this.state;
  }

  subscribe(listener: (state: AudioPlaybackState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(next: AudioPlaybackState): void {
    this.state = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }

  stop(): void {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = "";
      this.currentAudio = null;
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.emit({
      isPlaying: false,
      prayer: null,
      trackSlot: null,
      sourceType: null,
      startedAt: null,
    });
  }

  setVolume(volume: number): void {
    if (this.currentAudio) {
      this.currentAudio.volume = Math.min(1, Math.max(0, volume));
    }
  }

  async playSlot(
    slot: AudioSlot,
    prayer: PrayerName | "test",
    prefs: UserPreferences,
    options?: { chainDoa?: boolean }
  ): Promise<void> {
    this.stop();

    const slotPref = prefs.audioPrefs[slot];
    let sourceType: AudioSourceType = slotPref.sourceType;
    let srcUrl = BUNDLED_AUDIO_PATHS[slot];
    let fallbackNote: string | undefined;

    if (sourceType === "custom_idb") {
      const stored = await getCustomAudio(slot);
      if (stored) {
        this.currentObjectUrl = URL.createObjectURL(stored.audioBlob);
        srcUrl = this.currentObjectUrl;
      } else {
        sourceType = "bundled";
        fallbackNote = "Audio kustom belum ditemukan; beralih ke audio bawaan.";
      }
    } else if (sourceType === "stream_https") {
      const check = validateHttpsAudioUrl(slotPref.streamUrl);
      if (check.valid) {
        srcUrl = check.normalizedUrl;
      } else {
        sourceType = "bundled";
        fallbackNote = "URL HTTPS tidak valid; beralih ke audio bawaan.";
      }
    }

    const audio = new Audio(srcUrl);
    audio.volume = Math.min(1, Math.max(0, prefs.volume));
    this.currentAudio = audio;

    audio.addEventListener("ended", () => {
      const followUp = options?.chainDoa ? getFollowUpAudioSlot(slot) : null;
      this.stop();
      if (followUp && typeof prayer !== "undefined" && prayer !== "test") {
        void this.playSlot(followUp, prayer, prefs, { chainDoa: false });
      }
    });

    try {
      await audio.play();
      this.emit({
        isPlaying: true,
        prayer,
        trackSlot: slot,
        sourceType,
        errorMessage: fallbackNote,
        startedAt: new Date().toISOString(),
      });
    } catch {
      if (sourceType !== "bundled") {
        const fallbackAudio = new Audio(BUNDLED_AUDIO_PATHS[slot]);
        fallbackAudio.volume = Math.min(1, Math.max(0, prefs.volume));
        this.currentAudio = fallbackAudio;
        fallbackAudio.addEventListener("ended", () => this.stop());
        try {
          await fallbackAudio.play();
          this.emit({
            isPlaying: true,
            prayer,
            trackSlot: slot,
            sourceType: "bundled",
            errorMessage: "Stream gagal diputar; memakai audio bawaan.",
            startedAt: new Date().toISOString(),
          });
          return;
        } catch {
          // handled below
        }
      }
      this.stop();
      this.emit({
        isPlaying: false,
        prayer: null,
        trackSlot: null,
        sourceType: null,
        errorMessage: "Browser memblokir pemutaran otomatis sebelum Anda mengetuk layar.",
        startedAt: null,
      });
    }
  }
}

export const webAudioEngine = new WebAudioEngine();
