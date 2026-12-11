import {
  BookOpenCheck,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DownloadCloud,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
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
import { getApiConnectionInfo } from "../api/client";
import {
  useQuranSearchQuery,
  useSurahDetailQuery,
  useSurahsQuery,
} from "../api/queries";
import { MushafCard } from "../components/MushafCard";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { MushafSkeletonList } from "../components/SkeletonCards";
import { TAJWEED_LEGEND, TajweedText } from "../components/TajweedText";
import type { LastReadQuranEntry, QuranBookmark } from "../core/types";
import {
  deleteQuranBookmark,
  getOfflineSnapshot,
  listQuranBookmarks,
  saveOfflineSnapshot,
  saveQuranBookmark,
} from "../core/webDb";

export interface QuranPageProps {
  selectedSurahId: number;
  onSelectSurahId: (surahId: number) => void;
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
  lastRead?: LastReadQuranEntry;
  onSaveLastRead: (entry: LastReadQuranEntry) => void;
}

const AYAH_BATCH_SIZE = 30;
const BASMALAH = "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ";

export function QuranPage({
  selectedSurahId,
  onSelectSurahId,
  readerScale,
  onReaderScaleChange,
  lastRead,
  onSaveLastRead,
}: QuranPageProps) {
  const [query, setQuery] = useState("");
  const [surahSheetOpen, setSurahSheetOpen] = useState(false);
  const [surahFilter, setSurahFilter] = useState("");
  const [showTajweed, setShowTajweed] = useState(true);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [showAllBookmarks, setShowAllBookmarks] = useState(false);
  const [offlineSavedIds, setOfflineSavedIds] = useState<number[]>([]);
  const [visibleLimit, setVisibleLimit] = useState(AYAH_BATCH_SIZE);
  const [jumpInput, setJumpInput] = useState("");
  const [pendingScrollAyah, setPendingScrollAyah] = useState<{
    surahId: number;
    ayahNumber: number;
  } | null>(null);

  const surahsQuery = useSurahsQuery();
  const detailQuery = useSurahDetailQuery(selectedSurahId);
  const trimmedQuery = query.trim();
  const searchQuery = useQuranSearchQuery(trimmedQuery, trimmedQuery.length >= 2);

  const surahs = useMemo(() => surahsQuery.data ?? [], [surahsQuery.data]);

  const matchingSurahs = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return [];
    return surahs
      .filter(
        (s) =>
          s.nameLatin.toLowerCase().includes(q) ||
          s.nameTranslationId.toLowerCase().includes(q) ||
          String(s.id) === q
      )
      .slice(0, 6);
  }, [surahs, trimmedQuery]);

  const pickerSurahs = useMemo(() => {
    const q = surahFilter.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.nameLatin.toLowerCase().includes(q) ||
        s.nameTranslationId.toLowerCase().includes(q) ||
        String(s.id) === q
    );
  }, [surahs, surahFilter]);

  useEffect(() => {
    void listQuranBookmarks().then(setBookmarks);
  }, []);

  useEffect(() => {
    let active = true;
    void getOfflineSnapshot(`quran:surah:${selectedSurahId}`).then((snap) => {
      if (!active || !snap) return;
      setOfflineSavedIds((prev) =>
        prev.includes(selectedSurahId) ? prev : [...prev, selectedSurahId]
      );
    });
    return () => {
      active = false;
    };
  }, [selectedSurahId]);

  const activeSurah = useMemo(() => {
    if (detailQuery.data?.surah) return detailQuery.data.surah;
    return surahs.find((s) => s.id === selectedSurahId) ?? surahs[0] ?? null;
  }, [detailQuery.data, selectedSurahId, surahs]);

  const activeAyahs = useMemo(() => {
    if (trimmedQuery.length >= 2 && searchQuery.data) {
      return searchQuery.data;
    }
    return detailQuery.data?.ayahs ?? [];
  }, [detailQuery.data, searchQuery.data, trimmedQuery.length]);

  const showingGlobalSearch = trimmedQuery.length >= 2;
  const effectiveVisibleLimit = useMemo(() => {
    if (pendingScrollAyah && pendingScrollAyah.surahId === selectedSurahId) {
      return Math.max(
        visibleLimit,
        Math.ceil(pendingScrollAyah.ayahNumber / AYAH_BATCH_SIZE) * AYAH_BATCH_SIZE
      );
    }
    return visibleLimit;
  }, [pendingScrollAyah, selectedSurahId, visibleLimit]);

  const displayedAyahs = useMemo(
    () => (showingGlobalSearch ? activeAyahs : activeAyahs.slice(0, effectiveVisibleLimit)),
    [activeAyahs, effectiveVisibleLimit, showingGlobalSearch]
  );

  useEffect(() => {
    if (!pendingScrollAyah || pendingScrollAyah.surahId !== selectedSurahId) {
      return;
    }
    const targetIdx = activeAyahs.findIndex(
      (a) =>
        a.surahId === pendingScrollAyah.surahId &&
        a.ayahNumber === pendingScrollAyah.ayahNumber
    );
    if (targetIdx === -1) return;

    const domId = `ayah-${pendingScrollAyah.surahId}-${pendingScrollAyah.ayahNumber}`;
    const timer = window.setTimeout(() => {
      document.getElementById(domId)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingScrollAyah(null);
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeAyahs, pendingScrollAyah, selectedSurahId]);

  const surahNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of surahs) {
      map.set(s.id, s.nameLatin);
    }
    return map;
  }, [surahs]);

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  function openSurah(nextId: number, scrollToAyah?: number) {
    setQuery("");
    onSelectSurahId(nextId);
    const resolvedName =
      surahNameMap.get(nextId) ??
      (activeSurah?.id === nextId ? activeSurah.nameLatin : undefined) ??
      `Surah ${nextId}`;
    onSaveLastRead({
      surahId: nextId,
      surahName: resolvedName,
      ayahNumber: scrollToAyah ?? 1,
      updatedAt: new Date().toISOString(),
    });
    setVisibleLimit(
      scrollToAyah ? Math.max(AYAH_BATCH_SIZE, scrollToAyah + 5) : AYAH_BATCH_SIZE
    );
    if (scrollToAyah) {
      setPendingScrollAyah({ surahId: nextId, ayahNumber: scrollToAyah });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleJumpAyah(event: FormEvent) {
    event.preventDefault();
    const targetNum = Math.max(1, Math.floor(Number(jumpInput)));
    if (!Number.isFinite(targetNum)) return;
    openSurah(selectedSurahId, targetNum);
    setJumpInput("");
  }

  async function toggleBookmark(surahId: number, surahName: string, ayahNumber: number) {
    const id = `${surahId}:${ayahNumber}`;
    if (bookmarkedIds.has(id)) {
      await deleteQuranBookmark(id);
      toast.info(`Penanda ${surahName} ayat ${ayahNumber} dihapus.`);
    } else {
      await saveQuranBookmark({
        id,
        surahId,
        surahName,
        ayahNumber,
        updatedAt: new Date().toISOString(),
      });
      toast.success(`Ditandai: ${surahName} ayat ${ayahNumber}.`);
    }
    setBookmarks(await listQuranBookmarks());
  }

  async function handleSaveSurahOffline() {
    if (!detailQuery.data) return;
    try {
      await saveOfflineSnapshot(`quran:surah:${detailQuery.data.surah.id}`, detailQuery.data);
      setOfflineSavedIds((prev) =>
        prev.includes(detailQuery.data.surah.id) ? prev : [...prev, detailQuery.data.surah.id]
      );
      toast.success(`Surah ${detailQuery.data.surah.nameLatin} tersimpan untuk bacaan offline.`);
    } catch {
      toast.error("Gagal menyimpan surah ke penyimpanan offline perangkat.");
    }
  }

  const visibleBookmarks = showAllBookmarks ? bookmarks : bookmarks.slice(0, 4);
  const { isNativeWithoutApi } = getApiConnectionInfo();

  return (
    <div className="tadzkira-enter space-y-4">
      {isNativeWithoutApi && (
        <div
          role="status"
          className="rounded-2xl border border-gold/40 bg-gold-soft px-4 py-3 text-xs leading-relaxed text-gold"
        >
          <p className="font-semibold">Mode Offline APK</p>
          <p className="mt-0.5">
            Alamat server API Tadzkira belum terhubung pada paket APK ini. Surah yang pernah
            disimpan offline tetap dapat dibaca; muat ulang membutuhkan build APK yang terhubung ke
            server API.
          </p>
        </div>
      )}

      {lastRead && (
        <Card className="bg-surface-elevated">
          <CardContent className="flex flex-wrap items-center justify-between gap-2.5 p-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
                <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted">Terakhir Dibaca</p>
                <p className="truncate text-sm font-bold text-text">
                  {lastRead.surahName} Ayat {lastRead.ayahNumber}
                </p>
              </div>
            </div>
            <Button
              variant="soft"
              size="pill"
              onClick={() => openSurah(lastRead.surahId, lastRead.ayahNumber)}
            >
              Lanjutkan Baca
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-text">Al-Qur&apos;an Tajwid</h2>
              <p className="text-xs text-muted">
                Mushaf Kemenag RI • {surahs.length || 114} Surah &amp; Terjemahan Bahasa Indonesia
              </p>
            </div>
            <ReaderScaleControl
              readerScale={readerScale}
              onReaderScaleChange={onReaderScaleChange}
              labelPrefix="huruf Al-Qur'an"
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-[auto_1fr]">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-muted">Pilih Surah</span>
              <Button
                variant="outline"
                onClick={() => setSurahSheetOpen(true)}
                className="justify-between border-border-strong bg-surface-elevated"
              >
                <span>
                  {activeSurah
                    ? `${activeSurah.id}. ${activeSurah.nameLatin}`
                    : `Surah ${selectedSurahId}`}
                </span>
                <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
              </Button>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="quran-search-input" className="text-[11px] font-semibold text-muted">
                Cari Surah atau Terjemahan
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="quran-search-input"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ketik nama surah atau kata terjemahan..."
                  className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
                />
              </div>
            </div>
          </div>

          {matchingSurahs.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-muted">Loncat Surah:</span>
              {matchingSurahs.map((s) => (
                <Button key={s.id} variant="soft" size="sm" onClick={() => openSurah(s.id)}>
                  {s.id}. {s.nameLatin}
                </Button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
            <Button
              variant={showTajweed ? "soft" : "secondary"}
              size="pill"
              onClick={() => setShowTajweed((prev) => !prev)}
              aria-pressed={showTajweed}
              className="relative h-10 min-h-0 rounded-xl px-3 after:absolute after:-inset-0.5"
            >
              {showTajweed ? "Tajwid: Aktif" : "Tajwid: Mati"}
            </Button>

            {!showingGlobalSearch && activeSurah && (
              <form onSubmit={handleJumpAyah} className="flex items-center gap-1.5">
                <label htmlFor="quran-jump-ayah" className="text-xs font-medium text-muted">
                  Ayat
                </label>
                <input
                  id="quran-jump-ayah"
                  type="number"
                  min={1}
                  max={activeSurah.totalAyahs}
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value)}
                  placeholder={`1-${activeSurah.totalAyahs}`}
                  className="h-10 min-h-0 w-24 rounded-xl border border-border-strong bg-surface px-2 text-center font-mono text-base text-text sm:text-xs"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  className="relative h-10 min-h-0 rounded-xl px-3 after:absolute after:-inset-0.5"
                >
                  Buka
                </Button>
              </form>
            )}
          </div>

          {showTajweed && (
            <Accordion type="single" collapsible>
              <AccordionItem value="tajweed-guide" className="border-border/80">
                <AccordionTrigger className="min-h-[44px] py-2 text-xs text-muted hover:text-text">
                  Panduan 6 warna hukum Tajwid
                </AccordionTrigger>
                <AccordionContent className="pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {TAJWEED_LEGEND.map((item) => (
                      <Badge key={item.rule} variant="outline" className="py-1 font-semibold">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.colorVar }}
                        />
                        <span>{item.label}</span>
                      </Badge>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}
        </CardContent>
      </Card>

      {bookmarks.length > 0 && (
        <Card>
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-muted">
                Penanda Tersimpan ({bookmarks.length})
              </p>
              {bookmarks.length > 4 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAllBookmarks((prev) => !prev)}
                  className="text-accent-ink"
                >
                  {showAllBookmarks ? "Ringkas" : "Lihat semua"}
                </Button>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {visibleBookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="inline-flex items-center overflow-hidden rounded-full border border-accent/30 bg-accent-soft"
                >
                  <button
                    type="button"
                    onClick={() => openSurah(bm.surahId, bm.ayahNumber)}
                    className="tadzkira-press min-h-[44px] pl-3.5 pr-2 text-xs font-semibold text-accent-ink hover:bg-accent hover:text-accent-contrast"
                  >
                    {bm.surahName} • Ayat {bm.ayahNumber}
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleBookmark(bm.surahId, bm.surahName, bm.ayahNumber)}
                    aria-label={`Hapus penanda ${bm.surahName} ayat ${bm.ayahNumber}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-accent-ink hover:bg-danger-soft hover:text-danger"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Surah Header Banner */}
      {!showingGlobalSearch && activeSurah && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated px-4 py-3">
            <div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h3 className="text-base font-bold text-text">
                  {activeSurah.nameLatin} ({activeSurah.nameTranslationId})
                </h3>
                {activeSurah.nameArabic && (
                  <span dir="rtl" lang="ar" className="tadzkira-mushaf-text text-lg text-gold">
                    {activeSurah.nameArabic}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted">
                {activeSurah.revelationPlace} • {activeSurah.totalAyahs} Ayat
              </p>
            </div>

            <Button
              variant="outline"
              size="pill"
              onClick={handleSaveSurahOffline}
              disabled={!detailQuery.data}
              className="text-accent-ink hover:bg-accent-soft"
            >
              <DownloadCloud className="h-4 w-4" aria-hidden="true" />
              <span>
                {offlineSavedIds.includes(activeSurah.id) ? "Tersimpan Offline" : "Simpan Offline"}
              </span>
            </Button>
          </div>

          {activeSurah.id !== 1 && activeSurah.id !== 9 && (
            <div
              dir="rtl"
              lang="ar"
              className="tadzkira-mushaf-text rounded-2xl border border-border bg-gold-soft/45 px-4 py-3 text-center text-xl text-text dark:bg-gold-soft/55"
            >
              {BASMALAH}
            </div>
          )}
        </div>
      )}

      {showingGlobalSearch && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface-elevated px-4 py-3 text-xs font-semibold text-text">
          <span>
            Hasil terjemahan untuk &ldquo;{trimmedQuery}&rdquo; ({activeAyahs.length} ayat)
          </span>
          <Button variant="outline" size="sm" onClick={() => setQuery("")} className="text-muted">
            Hapus pencarian
          </Button>
        </div>
      )}

      {/* Ayah List */}
      <div className="space-y-3">
        {surahsQuery.isError || detailQuery.isError ? (
          <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
            <p>
              Gagal memuat ayat Al-Qur&apos;an dari server dan belum ada salinan offline untuk surah
              ini.
            </p>
            <Button
              variant="outline"
              size="pill"
              onClick={() => {
                void surahsQuery.refetch();
                void detailQuery.refetch();
              }}
              className="border-danger/40 text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </Button>
          </div>
        ) : showingGlobalSearch && searchQuery.isError ? (
          <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
            <p>Pencarian terjemahan Al-Qur&apos;an gagal terhubung ke server.</p>
            <Button
              variant="outline"
              size="pill"
              onClick={() => void searchQuery.refetch()}
              className="border-danger/40 text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </Button>
          </div>
        ) : detailQuery.isLoading || (showingGlobalSearch && searchQuery.isLoading) ? (
          <MushafSkeletonList count={3} label="Memuat ayat Al-Qur'an..." />
        ) : activeAyahs.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Tidak ada terjemahan ayat yang cocok dengan kata kunci tersebut.
            {matchingSurahs.length > 0 && " Pilih surah yang cocok pada tombol Loncat Surah di atas."}
          </div>
        ) : (
          <>
            {displayedAyahs.map((ayah) => {
              const labelSurah =
                surahNameMap.get(ayah.surahId) ?? activeSurah?.nameLatin ?? `Surah ${ayah.surahId}`;
              const isBookmarked = bookmarkedIds.has(`${ayah.surahId}:${ayah.ayahNumber}`);
              return (
                <MushafCard
                  key={ayah.id}
                  id={`ayah-${ayah.surahId}-${ayah.ayahNumber}`}
                  arabicContent={
                    <TajweedText
                      text={ayah.textArabic}
                      spans={ayah.tajweedSpans}
                      enabled={showTajweed}
                    />
                  }
                  latinText={ayah.transliterationId}
                  translationText={ayah.translationId}
                  readerScale={readerScale}
                  copyPayload={`${labelSurah} Ayat ${ayah.ayahNumber}\n${ayah.textArabic}\n${ayah.translationId}`}
                  footerExtra={
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="soft" className="px-3 py-1 tabular-nums">
                        {showingGlobalSearch
                          ? `${labelSurah} • Ayat ${ayah.ayahNumber}`
                          : `Ayat ${ayah.ayahNumber}`}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          onSaveLastRead({
                            surahId: ayah.surahId,
                            surahName: labelSurah,
                            ayahNumber: ayah.ayahNumber,
                            updatedAt: new Date().toISOString(),
                          });
                          toast.success(`Terakhir dibaca disimpan: ${labelSurah} Ayat ${ayah.ayahNumber}.`);
                        }}
                        className="h-9 min-h-0 px-2.5 text-[11px] text-accent-ink"
                      >
                        Tandai Terakhir Dibaca
                      </Button>
                    </div>
                  }
                  headerRight={
                    <Button
                      variant={isBookmarked ? "soft" : "outline"}
                      size="icon"
                      onClick={() => toggleBookmark(ayah.surahId, labelSurah, ayah.ayahNumber)}
                      aria-pressed={isBookmarked}
                      aria-label={
                        isBookmarked
                          ? `Hapus penanda ${labelSurah} ayat ${ayah.ayahNumber}`
                          : `Tandai ${labelSurah} ayat ${ayah.ayahNumber}`
                      }
                      className={isBookmarked ? "border-accent" : "text-muted hover:text-text"}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                      )}
                    </Button>
                  }
                />
              );
            })}

            {!showingGlobalSearch && displayedAyahs.length < activeAyahs.length && (
              <Button
                variant="outline"
                onClick={() => setVisibleLimit((prev) => prev + AYAH_BATCH_SIZE)}
                className="w-full rounded-2xl text-accent-ink hover:bg-accent-soft"
              >
                Tampilkan ayat berikutnya ({displayedAyahs.length} dari {activeAyahs.length} ayat)
              </Button>
            )}

            {!showingGlobalSearch && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <Button
                  variant="outline"
                  size="pill"
                  disabled={selectedSurahId <= 1}
                  onClick={() => openSurah(Math.max(1, selectedSurahId - 1))}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Surah Sebelumnya</span>
                </Button>
                <Button
                  variant="outline"
                  size="pill"
                  disabled={selectedSurahId >= 114}
                  onClick={() => openSurah(Math.min(114, selectedSurahId + 1))}
                >
                  <span>Surah Berikutnya</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      {/* 114-Surah Searchable Native Bottom Sheet */}
      <Sheet open={surahSheetOpen} onOpenChange={setSurahSheetOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Pilih Surah Al-Qur&apos;an (1–114)</SheetTitle>
            <SheetDescription>
              Cari nomor, nama Latin, atau arti surah Kemenag RI
            </SheetDescription>
          </SheetHeader>

          <div className="mt-3 shrink-0 space-y-1">
            <label htmlFor="surah-picker-filter" className="text-[11px] font-semibold text-muted">
              Saring Daftar Surah
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="surah-picker-filter"
                type="search"
                value={surahFilter}
                onChange={(e) => setSurahFilter(e.target.value)}
                placeholder="Cari nomor, nama Latin, atau arti surah..."
                className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
              />
            </div>
          </div>

          <ul className="mt-3 min-h-0 flex-1 divide-y divide-border overflow-y-auto overscroll-contain rounded-xl border border-border">
            {pickerSurahs.length === 0 ? (
              <li className="p-6 text-center text-sm text-muted">
                Surah tidak ditemukan untuk kata kunci tersebut.
              </li>
            ) : (
              pickerSurahs.map((s) => {
              const active = s.id === selectedSurahId;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      openSurah(s.id);
                      setSurahSheetOpen(false);
                      setSurahFilter("");
                    }}
                    aria-current={active ? "true" : undefined}
                    className={`flex min-h-[52px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left ${
                      active ? "bg-accent-soft text-accent-ink" : "hover:bg-surface-muted/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text">
                        {s.id}. {s.nameLatin}
                      </p>
                      <p className="text-xs text-muted">
                        {s.nameTranslationId} • {s.revelationPlace} • {s.totalAyahs} Ayat
                      </p>
                    </div>
                    {s.nameArabic && (
                      <span dir="rtl" lang="ar" className="tadzkira-mushaf-text shrink-0 text-lg text-gold">
                        {s.nameArabic}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
            )}
          </ul>
        </SheetContent>
      </Sheet>
    </div>
  );
}
