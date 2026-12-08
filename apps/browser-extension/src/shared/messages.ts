import type {
  AudioPlaybackState,
  AudioSlot,
  AudioSourceType,
  DashboardState,
  GeoCoordinates,
  PrayerName,
  UserSettings,
} from "./types";

export type RuntimeMessage =
  | { type: "GET_DASHBOARD_STATE" }
  | { type: "SAVE_SETTINGS"; settings: UserSettings }
  | { type: "REFRESH_SCHEDULE" }
  | {
      type: "SYNC_LOCATION";
      forceRecalculate?: boolean;
      coords?: GeoCoordinates;
      error?: string;
    }
  | { type: "PLAY_TEST_AUDIO"; slot: AudioSlot }
  | { type: "STOP_AUDIO" }
  | { type: "SET_VOLUME"; volume: number }
  | {
      type: "OFFSCREEN_PLAY_AUDIO";
      slot: AudioSlot;
      prayer: PrayerName | "test";
      sourceType: AudioSourceType;
      streamUrl: string;
      bundledPath: string;
      volume: number;
    }
  | { type: "OFFSCREEN_STOP_AUDIO" }
  | { type: "OFFSCREEN_SET_VOLUME"; volume: number }
  | { type: "OFFSCREEN_GET_GEOLOCATION" }
  | {
      type: "OFFSCREEN_AUDIO_STATUS";
      playback: AudioPlaybackState;
    }
  | {
      type: "OFFSCREEN_AUDIO_ENDED";
      prayer: PrayerName | "test";
      slot: AudioSlot;
    };

export type RuntimeResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type DashboardResponse = RuntimeResponse<DashboardState>;
export type PlaybackResponse = RuntimeResponse<AudioPlaybackState>;
