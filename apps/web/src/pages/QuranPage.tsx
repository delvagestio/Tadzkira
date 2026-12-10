import {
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
import {
  useQuranSearchQuery,
  useSurahDetailQuery,
  useSurahsQuery,
} from "../api/queries";
import { ModalDialog } from "../components/ModalDialog";
import { MushafCard } from "../components/MushafCard";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { MushafSkeletonList } from "../components/SkeletonCards";
import { TAJWEED_LEGEND, TajweedText } from "../components/TajweedText";
import type { QuranBookmark } from "../core/types";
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
}

const AYAH_BATCH_SIZE = 30;
const BASMALAH = "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ";

export function QuranPage({
  selectedSurahId,
  onSelectSurahId,
  readerScale,
  onReaderScaleChange,
}: QuranPageProps) {
  const [query, setQuery] = useState("");
  const [surahModalOpen, setSurahModalOpen] = useState(false);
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
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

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
    } else {
      await saveQuranBookmark({
        id,
        surahId,
        surahName,
        ayahNumber,
        updatedAt: new Date().toISOString(),
      });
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
      setOfflineNotice(`Surah ${detailQuery.data.surah.nameLatin} tersimpan untuk bacaan offline.`);
    } catch {
      setOfflineNotice("Gagal menyimpan surah ke penyimpanan offline perangkat.");
    }
  }

  const visibleBookmarks = showAllBookmarks ? bookmarks : bookmarks.slice(0, 4);

  return (
    <div className="tadzkira-enter space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4">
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

        {/* Compact Surah Picker + Global Search */}
        <div className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr]">
          <button
            type="button"
            onClick={() => setSurahModalOpen(true)}
            className="tadzkira-press inline-flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-border-strong bg-surface-elevated px-3.5 text-left text-xs font-semibold text-text hover:border-accent"
          >
            <span>
              {activeSurah ? `${activeSurah.id}. ${activeSurah.nameLatin}` : `Surah ${selectedSurahId}`}
            </span>
            <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
          </button>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Cari surah atau terjemahan ayat Al-Qur'an"
              placeholder="Cari nama surah atau kata terjemahan..."
              className="min-h-[44px] w-full rounded-xl border border-border bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
            />
          </div>
        </div>

        {/* Quick Surah Jump Matches when Typing */}
        {matchingSurahs.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-muted">Loncat Surah:</span>
            {matchingSurahs.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => openSurah(s.id)}
                className="tadzkira-press min-h-[44px] rounded-full border border-accent/35 bg-accent-soft px-3 text-xs font-semibold text-accent-ink hover:bg-accent hover:text-accent-contrast"
              >
                {s.id}. {s.nameLatin}
              </button>
            ))}
          </div>
        )}

        {/* Tajweed Toggle & Collapsible Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <button
            type="button"
            onClick={() => setShowTajweed((prev) => !prev)}
            aria-pressed={showTajweed}
            className={`tadzkira-press min-h-[44px] rounded-full border px-4 text-xs font-semibold ${
              showTajweed
                ? "border-accent bg-accent-soft text-accent-ink"
                : "border-border bg-surface-muted text-muted"
            }`}
          >
            {showTajweed ? "Warna Tajwid: Aktif" : "Warna Tajwid: Mati"}
          </button>

          {!showingGlobalSearch && activeSurah && (
            <form onSubmit={handleJumpAyah} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={activeSurah.totalAyahs}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                aria-label={`Loncat ke nomor ayat pada ${activeSurah.nameLatin}`}
                placeholder={`Ayat 1–${activeSurah.totalAyahs}`}
                className="min-h-[44px] w-28 rounded-xl border border-border bg-surface px-2.5 text-center font-mono text-base text-text sm:text-xs"
              />
              <button
                type="submit"
                className="tadzkira-press min-h-[44px] rounded-xl border border-border bg-surface-muted px-3 text-xs font-semibold text-text hover:border-accent"
              >
                Buka
              </button>
            </form>
          )}
        </div>

        {showTajweed && (
          <details className="mt-2">
            <summary className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-muted hover:text-text">
              <span>Panduan 6 warna hukum Tajwid</span>
            </summary>
            <div className="mt-1.5 flex flex-wrap gap-1.5 pb-1">
              {TAJWEED_LEGEND.map((item) => (
                <span
                  key={item.rule}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-2.5 py-1 text-[11px] font-semibold text-text"
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: item.colorVar }}
                  />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </details>
        )}
      </section>

      {offlineNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-2.5 text-xs font-semibold text-accent-ink"
        >
          <span>{offlineNotice}</span>
          <button
            type="button"
            onClick={() => setOfflineNotice(null)}
            aria-label="Tutup pemberitahuan simpan offline"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {bookmarks.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-muted">
              Penanda Tersimpan ({bookmarks.length})
            </p>
            {bookmarks.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllBookmarks((prev) => !prev)}
                className="min-h-[44px] px-2 text-xs font-semibold text-accent-ink"
              >
                {showAllBookmarks ? "Ringkas" : "Lihat semua"}
              </button>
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
        </section>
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

            <button
              type="button"
              onClick={handleSaveSurahOffline}
              disabled={!detailQuery.data}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-accent-ink hover:bg-accent-soft disabled:opacity-50"
            >
              <DownloadCloud className="h-4 w-4" aria-hidden="true" />
              <span>
                {offlineSavedIds.includes(activeSurah.id) ? "Tersimpan Offline" : "Simpan Offline"}
              </span>
            </button>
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
          <button
            type="button"
            onClick={() => setQuery("")}
            className="min-h-[44px] rounded-full border border-border bg-surface px-3 text-xs font-semibold text-muted hover:text-text"
          >
            Hapus pencarian
          </button>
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
            <button
              type="button"
              onClick={() => {
                void surahsQuery.refetch();
                void detailQuery.refetch();
              }}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger/40 bg-surface px-4 text-xs font-semibold text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : showingGlobalSearch && searchQuery.isError ? (
          <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
            <p>Pencarian terjemahan Al-Qur&apos;an gagal terhubung ke server.</p>
            <button
              type="button"
              onClick={() => void searchQuery.refetch()}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger/40 bg-surface px-4 text-xs font-semibold text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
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
                    <span className="inline-flex items-center rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold tabular-nums text-accent-ink">
                      {showingGlobalSearch
                        ? `${labelSurah} • Ayat ${ayah.ayahNumber}`
                        : `Ayat ${ayah.ayahNumber}`}
                    </span>
                  }
                  headerRight={
                    <button
                      type="button"
                      onClick={() => toggleBookmark(ayah.surahId, labelSurah, ayah.ayahNumber)}
                      aria-pressed={isBookmarked}
                      aria-label={
                        isBookmarked
                          ? `Hapus penanda ${labelSurah} ayat ${ayah.ayahNumber}`
                          : `Tandai ${labelSurah} ayat ${ayah.ayahNumber}`
                      }
                      className={`tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border ${
                        isBookmarked
                          ? "border-accent bg-accent-soft text-accent-ink"
                          : "border-border bg-surface text-muted hover:text-text"
                      }`}
                    >
                      {isBookmarked ? (
                        <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Bookmark className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  }
                />
              );
            })}

            {!showingGlobalSearch && displayedAyahs.length < activeAyahs.length && (
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + AYAH_BATCH_SIZE)}
                className="tadzkira-press min-h-[44px] w-full rounded-2xl border border-border bg-surface px-4 text-xs font-semibold text-accent-ink hover:bg-accent-soft"
              >
                Tampilkan ayat berikutnya ({displayedAyahs.length} dari {activeAyahs.length} ayat)
              </button>
            )}

            {!showingGlobalSearch && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={selectedSurahId <= 1}
                  onClick={() => openSurah(Math.max(1, selectedSurahId - 1))}
                  className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-text hover:bg-surface-muted disabled:opacity-45"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Surah Sebelumnya</span>
                </button>
                <button
                  type="button"
                  disabled={selectedSurahId >= 114}
                  onClick={() => openSurah(Math.min(114, selectedSurahId + 1))}
                  className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-text hover:bg-surface-muted disabled:opacity-45"
                >
                  <span>Surah Berikutnya</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* 114-Surah Searchable Index Modal */}
      <ModalDialog
        open={surahModalOpen}
        onClose={() => setSurahModalOpen(false)}
        titleId="surah-picker-title"
      >
        <header className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <h3 id="surah-picker-title" className="text-base font-bold text-text">
            Pilih Surah Al-Qur&apos;an (1–114)
          </h3>
          <button
            type="button"
            onClick={() => setSurahModalOpen(false)}
            aria-label="Tutup daftar surah"
            className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-surface-muted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={surahFilter}
            onChange={(e) => setSurahFilter(e.target.value)}
            aria-label="Saring daftar 114 surah"
            placeholder="Cari nomor, nama Latin, atau arti surah..."
            className="min-h-[44px] w-full rounded-xl border border-border bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
          />
        </div>

        <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
          {pickerSurahs.map((s) => {
            const active = s.id === selectedSurahId;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    openSurah(s.id);
                    setSurahModalOpen(false);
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
          })}
        </ul>
      </ModalDialog>
    </div>
  );
}
