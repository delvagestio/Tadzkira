import {
  Lock,
  MapPin,
  Minus,
  Play,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Square,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { useMemo, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PrayerPhaseIcon } from "../components/PrayerIcons";
import { validateCustomAudioFile, validateHttpsAudioUrl } from "../core/audioEngine";
import { AUDIO_SLOT_LABELS, PRAYER_LABELS, PRAYER_ORDER } from "../core/constants";
import { INDONESIA_CITIES } from "../core/indonesiaCities";
import { getRuntimePlatform } from "../core/nativeBridge";
import type {
  AudioPlaybackState,
  AudioSlot,
  AudioSourceType,
  DailyPrayerSchedule,
  ThemePreference,
  UserPreferences,
} from "../core/types";
import { deleteCustomAudio, saveCustomAudio } from "../core/webDb";

export interface SettingsPageProps {
  prefs: UserPreferences;
  schedule: DailyPrayerSchedule;
  playback: AudioPlaybackState;
  isRefreshingLocation: boolean;
  onRefreshLocation: () => void;
  onSelectCity: (latitude: number, longitude: number) => void;
  onSavePreferences: (next: UserPreferences) => Promise<void>;
  onVolumeChange: (volume: number) => void;
  onPlaySlot: (slot: AudioSlot) => void;
  onStopAudio: () => void;
  onOpenAdmin: () => void;
}

const SLOTS: readonly AudioSlot[] = [
  "tarhiim",
  "adzan_regular",
  "adzan_subuh",
  "doa_adzan",
];

export function SettingsPage({
  prefs,
  schedule,
  playback,
  isRefreshingLocation,
  onRefreshLocation,
  onSelectCity,
  onSavePreferences,
  onVolumeChange,
  onPlaySlot,
  onStopAudio,
  onOpenAdmin,
}: SettingsPageProps) {
  const [slotErrors, setSlotErrors] = useState<Partial<Record<AudioSlot, string>>>({});
  const [citySheetOpen, setCitySheetOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const platform = getRuntimePlatform();

  const matchingCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    const list = q
      ? INDONESIA_CITIES.filter(([name]) => name.toLowerCase().includes(q))
      : INDONESIA_CITIES;
    return list.slice(0, 40);
  }, [cityQuery]);

  async function updateTheme(theme: ThemePreference) {
    await onSavePreferences({
      ...prefs,
      theme,
      updatedAt: new Date().toISOString(),
    });
  }

  async function setFlexTarhiimEnabled(
    prayer: "dzuhur" | "ashar" | "maghrib",
    enabled: boolean
  ) {
    const current = prefs.tarhiimRules[prayer];
    await onSavePreferences({
      ...prefs,
      tarhiimRules: {
        ...prefs.tarhiimRules,
        [prayer]: { ...current, enabled },
      },
      updatedAt: new Date().toISOString(),
    });
  }

  async function changeFlexMinutes(prayer: "dzuhur" | "ashar" | "maghrib", minutes: number) {
    const clamped = Math.min(10, Math.max(5, minutes));
    const current = prefs.tarhiimRules[prayer];
    await onSavePreferences({
      ...prefs,
      tarhiimRules: {
        ...prefs.tarhiimRules,
        [prayer]: { ...current, minutesBefore: clamped },
      },
      updatedAt: new Date().toISOString(),
    });
  }

  async function updateAudioSource(slot: AudioSlot, sourceType: AudioSourceType) {
    setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));
    await onSavePreferences({
      ...prefs,
      audioPrefs: {
        ...prefs.audioPrefs,
        [slot]: {
          ...prefs.audioPrefs[slot],
          sourceType,
        },
      },
      updatedAt: new Date().toISOString(),
    });
  }

  async function updateStreamUrl(slot: AudioSlot, rawUrl: string) {
    const nextPrefs = {
      ...prefs,
      audioPrefs: {
        ...prefs.audioPrefs,
        [slot]: {
          ...prefs.audioPrefs[slot],
          streamUrl: rawUrl,
        },
      },
      updatedAt: new Date().toISOString(),
    };
    const check = validateHttpsAudioUrl(rawUrl);
    setSlotErrors((prev) => ({
      ...prev,
      [slot]: rawUrl.trim() && !check.valid ? check.reason : undefined,
    }));
    await onSavePreferences(nextPrefs);
  }

  async function handleFileUpload(slot: AudioSlot, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const validation = validateCustomAudioFile(file);
    if (!validation.valid) {
      setSlotErrors((prev) => ({ ...prev, [slot]: validation.reason }));
      return;
    }

    try {
      await saveCustomAudio({
        slot,
        fileName: file.name,
        mimeType: file.type || "audio/mpeg",
        sizeBytes: file.size,
        audioBlob: file,
        uploadedAt: new Date().toISOString(),
      });

      setSlotErrors((prev) => ({ ...prev, [slot]: undefined }));
      toast.success(`Audio kustom "${file.name}" tersimpan lokal.`);
      await onSavePreferences({
        ...prefs,
        audioPrefs: {
          ...prefs.audioPrefs,
          [slot]: {
            ...prefs.audioPrefs[slot],
            sourceType: "custom_idb",
            customFileName: file.name,
          },
        },
        updatedAt: new Date().toISOString(),
      });
    } catch {
      setSlotErrors((prev) => ({
        ...prev,
        [slot]: "Gagal menyimpan berkas audio ke penyimpanan lokal.",
      }));
      toast.error("Gagal menyimpan berkas audio lokal.");
    }
  }

  async function handleRemoveCustomAudio(slot: AudioSlot) {
    await deleteCustomAudio(slot);
    await onSavePreferences({
      ...prefs,
      audioPrefs: {
        ...prefs.audioPrefs,
        [slot]: {
          ...prefs.audioPrefs[slot],
          sourceType: "bundled",
          customFileName: undefined,
        },
      },
      updatedAt: new Date().toISOString(),
    });
    toast.info("Audio kustom dihapus dan kembali ke audio bawaan.");
  }

  const volumePct = Math.round(prefs.volume * 100);

  return (
    <div className="tadzkira-enter space-y-4">
      {/* Runtime Audio / Notification Guidance */}
      <div className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-4 text-xs text-gold">
        <Smartphone className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">
            {platform === "android"
              ? "Info Alarm Sholat Android"
              : "Info Pemutaran Adzan Latar Belakang"}
          </p>
          <p className="mt-1 leading-relaxed">
            {platform === "android"
              ? "Pastikan izin notifikasi dan alarm akurat tetap aktif pada pengaturan sistem Android agar pengingat Tarhiim dan Adzan berbunyi tepat waktu saat layar mati."
              : "Di peramban web, audio Tarhiim dan Adzan berjalan saat tab Tadzkira aktif. Untuk alarm otomatis saat layar ponsel mati, pasang paket aplikasi Android Tadzkira."}
          </p>
        </div>
      </div>

      {/* Location Status + 514-City Bottom Sheet Trigger */}
      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Lokasi &amp; Jadwal Kemenag RI</h2>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-accent-ink">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{prefs.location.displayLabel}</span>
            </p>
            <p className="mt-1 font-mono text-xs text-muted tabular-nums">
              {prefs.location.latitude.toFixed(4)}, {prefs.location.longitude.toFixed(4)} •{" "}
              {schedule.source === "KEMENAG_ONLINE" ? "MyQuran Kemenag RI" : "Offline Kemenag RI"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="pill" onClick={() => setCitySheetOpen(true)}>
              Pilih Kota Manual
            </Button>
            <Button
              variant="default"
              size="pill"
              onClick={onRefreshLocation}
              disabled={isRefreshingLocation}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshingLocation ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Deteksi GPS</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Theme Mode Selector with shadcn Tabs */}
      <Card>
        <CardContent className="space-y-3">
          <h2 className="text-sm font-semibold text-text">Tema Tampilan</h2>
          <Tabs
            value={prefs.theme}
            onValueChange={(val) => void updateTheme(val as ThemePreference)}
          >
            <TabsList className="grid-cols-3">
              <TabsTrigger value="system">Ikuti Sistem</TabsTrigger>
              <TabsTrigger value="light">Terang</TabsTrigger>
              <TabsTrigger value="dark">Gelap</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      {/* Deterministic Tarhiim Rules with shadcn Switch */}
      <Card>
        <CardContent className="space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Aturan Sholawat Tarhiim</h2>
            <p className="mt-1 text-xs text-muted">
              Subuh terkunci 10 menit sebelum Adzan Subuh, sedangkan Isya tanpa Tarhiim.
            </p>
          </div>

          <div className="divide-y divide-border rounded-xl border border-border">
            {PRAYER_ORDER.map((prayer) => {
              const rule = prefs.tarhiimRules[prayer];
              const isFlex = prayer === "dzuhur" || prayer === "ashar" || prayer === "maghrib";
              return (
                <div
                  key={prayer}
                  className={
                    isFlex
                      ? "flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between"
                      : "flex items-center justify-between gap-3 p-3"
                  }
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-accent-ink">
                        <PrayerPhaseIcon prayer={prayer} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text">{PRAYER_LABELS[prayer]}</p>
                        <p className="text-xs text-muted">
                          {prayer === "subuh"
                            ? "Terkunci aktif 10 menit"
                            : prayer === "isya"
                              ? "Terkunci nonaktif"
                              : rule.enabled
                                ? `Aktif ${rule.minutesBefore} menit sebelum Adzan`
                                : "Nonaktif"}
                        </p>
                      </div>
                    </div>

                    {isFlex ? (
                      <div className="sm:hidden">
                        <Switch
                          checked={rule.enabled}
                          onCheckedChange={(checked) => void setFlexTarhiimEnabled(prayer, checked)}
                          aria-label={`Aktifkan Tarhiim ${PRAYER_LABELS[prayer]}`}
                        />
                      </div>
                    ) : null}
                  </div>

                  {rule.locked ? (
                    <Badge variant="muted" className="shrink-0 px-3 py-1.5 text-xs">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{prayer === "subuh" ? "10 menit" : "OFF"}</span>
                    </Badge>
                  ) : isFlex ? (
                    <div className="flex items-center justify-between gap-2 sm:justify-end">
                      <span className="text-xs font-medium text-muted sm:hidden">
                        Jeda sebelum Adzan
                      </span>
                      <div className="inline-flex items-center rounded-xl border border-border bg-surface-muted p-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={!rule.enabled || rule.minutesBefore <= 5}
                          onClick={() => void changeFlexMinutes(prayer, rule.minutesBefore - 1)}
                          aria-label={`Kurangi menit Tarhiim ${PRAYER_LABELS[prayer]}`}
                          className="relative h-8 w-8 min-h-0 min-w-0 rounded-lg text-text after:absolute after:-inset-1.5"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <span className="min-w-[48px] text-center font-mono text-xs font-bold tabular-nums text-text">
                          {rule.minutesBefore} mnt
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={!rule.enabled || rule.minutesBefore >= 10}
                          onClick={() => void changeFlexMinutes(prayer, rule.minutesBefore + 1)}
                          aria-label={`Tambah menit Tarhiim ${PRAYER_LABELS[prayer]}`}
                          className="relative h-8 w-8 min-h-0 min-w-0 rounded-lg text-text after:absolute after:-inset-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="hidden sm:block">
                        <Switch
                          checked={rule.enabled}
                          onCheckedChange={(checked) => void setFlexTarhiimEnabled(prayer, checked)}
                          aria-label={`Aktifkan Tarhiim ${PRAYER_LABELS[prayer]}`}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 4-Slot Hybrid Audio Settings with shadcn Slider */}
      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-text">Sumber Audio 4 Slot</h2>
              <p className="mt-1 text-xs text-muted">
                Unggah rekaman pribadi hingga 15 MB secara lokal atau pakai URL streaming HTTPS.
              </p>
            </div>
            {playback.isPlaying && (
              <Button variant="destructive" size="pill" onClick={onStopAudio}>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Hentikan Uji Audio</span>
              </Button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <Slider
              min={0}
              max={100}
              step={1}
              value={[volumePct]}
              onValueChange={(vals) => onVolumeChange((vals[0] ?? 0) / 100)}
              aria-label="Volume utama audio pengingat"
              className="flex-1"
            />
            <span className="w-10 text-right font-mono text-xs font-semibold tabular-nums text-muted">
              {volumePct}%
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {SLOTS.map((slot) => {
              const pref = prefs.audioPrefs[slot];
              const err = slotErrors[slot];
              const slotPlaying = playback.isPlaying && playback.trackSlot === slot;
              return (
                <div key={slot} className="rounded-xl border border-border bg-surface-elevated p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-text">{AUDIO_SLOT_LABELS[slot]}</p>
                    <Button
                      variant={slotPlaying ? "destructive" : "soft"}
                      size="icon"
                      onClick={() => (slotPlaying ? onStopAudio() : onPlaySlot(slot))}
                      aria-label={
                        slotPlaying
                          ? `Hentikan ${AUDIO_SLOT_LABELS[slot]}`
                          : `Uji putar ${AUDIO_SLOT_LABELS[slot]}`
                      }
                    >
                      {slotPlaying ? (
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      ) : (
                        <Play className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "bundled", label: "Bawaan" },
                        { id: "custom_idb", label: "Unggah" },
                        { id: "stream_https", label: "HTTPS" },
                      ] as const
                    ).map((mode) => (
                      <Button
                        key={mode.id}
                        variant={pref.sourceType === mode.id ? "default" : "outline"}
                        size="sm"
                        aria-pressed={pref.sourceType === mode.id}
                        onClick={() => updateAudioSource(slot, mode.id)}
                        className={pref.sourceType === mode.id ? "" : "text-muted"}
                      >
                        {mode.label}
                      </Button>
                    ))}
                  </div>

                  {pref.sourceType === "custom_idb" && (
                    <div className="mt-3 space-y-2">
                      <label className="tadzkira-press flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-xl border border-dashed border-border-strong bg-surface px-3 text-xs font-semibold text-accent-ink hover:bg-accent-soft focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent-ink">
                        <Upload className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 truncate">
                          {pref.customFileName || "Pilih file MP3/OGG/WAV/WebM"}
                        </span>
                        <input
                          type="file"
                          accept=".mp3,.ogg,.wav,.webm,audio/*"
                          onChange={(e) => handleFileUpload(slot, e)}
                          className="sr-only"
                        />
                      </label>
                      {pref.customFileName && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveCustomAudio(slot)}
                          className="text-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hapus audio kustom</span>
                        </Button>
                      )}
                    </div>
                  )}

                  {pref.sourceType === "stream_https" && (
                    <div className="mt-3">
                      <input
                        type="url"
                        value={pref.streamUrl}
                        onChange={(e) => updateStreamUrl(slot, e.target.value)}
                        aria-label={`URL streaming HTTPS untuk ${AUDIO_SLOT_LABELS[slot]}`}
                        aria-invalid={Boolean(err)}
                        aria-describedby={err ? `audio-err-${slot}` : undefined}
                        placeholder="https://contoh.domain/adzan.mp3"
                        className="min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-xs"
                      />
                    </div>
                  )}

                  {err && (
                    <p
                      id={`audio-err-${slot}`}
                      role="alert"
                      className="mt-2 text-xs font-medium text-danger"
                    >
                      {err}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-text">Pengelola Naskah Resmi</h2>
            <p className="text-xs text-muted">
              Akses panel admin khusus pemilik untuk memverifikasi naskah PP Suryalaya dan Maulid.
            </p>
          </div>
          <Button variant="secondary" size="pill" onClick={onOpenAdmin}>
            Buka Panel Admin
          </Button>
        </CardContent>
      </Card>

      {/* 514 Indonesian Cities Native Bottom Sheet */}
      <Sheet open={citySheetOpen} onOpenChange={setCitySheetOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Pilih Kota / Kabupaten Indonesia</SheetTitle>
            <SheetDescription>
              Mencakup 514 wilayah Kemenag RI untuk jadwal sholat akurat
            </SheetDescription>
          </SheetHeader>

          <div className="relative mt-3 shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              aria-label="Cari kota atau kabupaten di Indonesia"
              placeholder="Ketik nama kota atau kabupaten (mis. Tasikmalaya, Bandung)..."
              className="min-h-[44px] w-full rounded-xl border border-border bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
            />
          </div>

          <ul className="mt-3 min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain rounded-xl border border-border">
            {matchingCities.map(([cityName, lat, lon, cityId]) => (
              <li key={cityId}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCity(lat, lon);
                    setCitySheetOpen(false);
                    setCityQuery("");
                    toast.success(`Lokasi diatur ke sekitar ${cityName}.`);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-accent-soft"
                >
                  <span className="truncate text-sm font-semibold text-text">{cityName}</span>
                  <Badge variant="muted" className="shrink-0 font-mono">
                    {cityId}
                  </Badge>
                </button>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </div>
  );
}
