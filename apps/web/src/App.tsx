import { useCallback, useEffect, useState } from "react";
import { AppShell, type AppTab } from "./components/AppShell";
import { webAudioEngine } from "./core/audioEngine";
import { clampNumber } from "./core/tarhiimRules";
import { buildLocationPreference, requestBrowserGeolocation } from "./core/location";
import { scheduleNativePrayerReminders } from "./core/nativeBridge";
import { calculateOfflinePrayerSchedule, getOrComputeDailySchedule } from "./core/prayerSchedule";
import { createDefaultPreferences } from "./core/constants";
import type {
  AudioPlaybackState,
  AudioSlot,
  DailyPrayerSchedule,
  PrayerName,
  UserPreferences,
} from "./core/types";
import { getUserPreferences, saveUserPreferences } from "./core/webDb";
import { AdminPage } from "./pages/AdminPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DoaMaulidPage } from "./pages/DoaMaulidPage";
import { IbadahkuPage } from "./pages/IbadahkuPage";
import { QuranPage } from "./pages/QuranPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TqnAmaliahPage } from "./pages/TqnAmaliahPage";

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    window.location.hash === "#/admin" ? "admin" : "jadwal"
  );
  const [prefs, setPrefs] = useState<UserPreferences>(() => createDefaultPreferences());
  const [schedule, setSchedule] = useState<DailyPrayerSchedule>(() =>
    calculateOfflinePrayerSchedule(createDefaultPreferences())
  );
  const [playback, setPlayback] = useState<AudioPlaybackState>(() => webAudioEngine.getState());
  const [isRefreshingLocation, setIsRefreshingLocation] = useState(false);

  useEffect(() => {
    return webAudioEngine.subscribe(setPlayback);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === "#/admin") {
        setActiveTab("admin");
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    void scheduleNativePrayerReminders(schedule, prefs);
  }, [schedule, prefs]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    if (prefs.theme === "light") root.classList.add("light");
    if (prefs.theme === "dark") root.classList.add("dark");
  }, [prefs.theme]);

  const syncSchedule = useCallback(
    async (targetPrefs: UserPreferences, forceRefresh = false) => {
      const nextSchedule = await getOrComputeDailySchedule(targetPrefs, { forceRefresh });
      setSchedule(nextSchedule);
    },
    []
  );

  const handleRefreshLocation = useCallback(async () => {
    setIsRefreshingLocation(true);
    let currentPrefs = await getUserPreferences();
    try {
      const coords = await requestBrowserGeolocation();
      const updatedLocation = buildLocationPreference(coords.latitude, coords.longitude, {
        source: "geolocation",
      });
      currentPrefs = {
        ...currentPrefs,
        location: updatedLocation,
        updatedAt: new Date().toISOString(),
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal membaca lokasi perangkat.";
      currentPrefs = {
        ...currentPrefs,
        location: {
          ...currentPrefs.location,
          source: currentPrefs.location.source === "default" ? "default" : "cached",
          lastError: message,
        },
        updatedAt: new Date().toISOString(),
      };
    }
    setPrefs(currentPrefs);
    await saveUserPreferences(currentPrefs);
    await syncSchedule(currentPrefs, true);
    setIsRefreshingLocation(false);
  }, [syncSchedule]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const stored = await getUserPreferences();
      if (!active) return;
      setPrefs(stored);
      await syncSchedule(stored);
    })();
    return () => {
      active = false;
    };
  }, [syncSchedule]);

  async function persistPrefs(next: UserPreferences) {
    setPrefs(next);
    await saveUserPreferences(next);
  }

  function handleTabChange(nextTab: AppTab) {
    setActiveTab(nextTab);
    if (nextTab === "admin") {
      window.location.hash = "#/admin";
    } else if (window.location.hash === "#/admin") {
      window.location.hash = "";
    }
  }

  async function handleCycleTheme() {
    const nextTheme =
      prefs.theme === "system" ? "light" : prefs.theme === "light" ? "dark" : "system";
    await persistPrefs({
      ...prefs,
      theme: nextTheme,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleToggleMute(prayer: PrayerName) {
    await persistPrefs({
      ...prefs,
      muteMap: {
        ...prefs.muteMap,
        [prayer]: !prefs.muteMap[prayer],
      },
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleVolumeChange(volume: number) {
    webAudioEngine.setVolume(volume);
    await persistPrefs({
      ...prefs,
      volume,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleReaderScaleChange(delta: number) {
    const nextScale = Number(clampNumber(prefs.readerScale + delta, 0.85, 1.45).toFixed(2));
    await persistPrefs({
      ...prefs,
      readerScale: nextScale,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleUpdateTasbihCount(itemId: string, nextCount: number) {
    await persistPrefs({
      ...prefs,
      tasbihCounts: {
        ...prefs.tasbihCounts,
        [itemId]: Math.max(0, nextCount),
      },
      updatedAt: new Date().toISOString(),
    });
  }

  function handlePlaySlot(slot: AudioSlot, prayer: PrayerName | "test" = "test") {
    void webAudioEngine.playSlot(slot, prayer, prefs, {
      chainDoa: slot === "adzan_subuh" || slot === "adzan_regular",
    });
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={handleTabChange}
      theme={prefs.theme}
      onCycleTheme={() => void handleCycleTheme()}
      locationLabel={schedule.locationLabel}
    >
      {activeTab === "jadwal" && (
        <DashboardPage
          prefs={prefs}
          schedule={schedule}
          playback={playback}
          isRefreshingLocation={isRefreshingLocation}
          onRefreshLocation={() => void handleRefreshLocation()}
          onToggleMute={(p) => void handleToggleMute(p)}
          onVolumeChange={(v) => void handleVolumeChange(v)}
          onPlaySlot={handlePlaySlot}
          onStopAudio={() => webAudioEngine.stop()}
          onReaderScaleChange={(d) => void handleReaderScaleChange(d)}
        />
      )}

      {activeTab === "quran" && (
        <QuranPage
          readerScale={prefs.readerScale}
          onReaderScaleChange={(d) => void handleReaderScaleChange(d)}
        />
      )}

      {activeTab === "doa" && (
        <DoaMaulidPage
          readerScale={prefs.readerScale}
          onReaderScaleChange={(d) => void handleReaderScaleChange(d)}
        />
      )}

      {activeTab === "tqn" && (
        <TqnAmaliahPage
          readerScale={prefs.readerScale}
          tasbihCounts={prefs.tasbihCounts}
          onUpdateTasbihCount={(id, c) => void handleUpdateTasbihCount(id, c)}
          onOpenAdmin={() => handleTabChange("admin")}
        />
      )}

      {activeTab === "ibadahku" && <IbadahkuPage readerScale={prefs.readerScale} />}

      {activeTab === "settings" && (
        <SettingsPage
          prefs={prefs}
          schedule={schedule}
          isRefreshingLocation={isRefreshingLocation}
          onRefreshLocation={() => void handleRefreshLocation()}
          onSavePreferences={persistPrefs}
          onPlaySlot={(slot) => handlePlaySlot(slot, "test")}
          onOpenAdmin={() => handleTabChange("admin")}
        />
      )}

      {activeTab === "admin" && <AdminPage onExitAdmin={() => handleTabChange("jadwal")} />}
    </AppShell>
  );
}
