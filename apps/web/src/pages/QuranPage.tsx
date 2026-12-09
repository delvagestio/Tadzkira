import { Bookmark, BookmarkCheck, DownloadCloud, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  useQuranSearchQuery,
  useSurahDetailQuery,
  useSurahsQuery,
} from "../api/queries";
import { MushafCard } from "../components/MushafCard";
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
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
}

export function QuranPage({ readerScale, onReaderScaleChange }: QuranPageProps) {
  const [selectedSurahId, setSelectedSurahId] = useState<number>(1);
  const [query, setQuery] = useState("");
  const [showTajweed, setShowTajweed] = useState(true);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [offlineSavedIds, setOfflineSavedIds] = useState<number[]>([]);

  const surahsQuery = useSurahsQuery();
  const detailQuery = useSurahDetailQuery(selectedSurahId);
  const trimmedQuery = query.trim();

  const surahs = useMemo(() => surahsQuery.data ?? [], [surahsQuery.data]);

  const filteredSurahs = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.nameLatin.toLowerCase().includes(q) ||
        s.nameTranslationId.toLowerCase().includes(q) ||
        String(s.id) === q
    );
  }, [surahs, trimmedQuery]);

  const searchQuery = useQuranSearchQuery(trimmedQuery, trimmedQuery.length >= 2);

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

  const surahNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of surahs) {
      map.set(s.id, s.nameLatin);
    }
    return map;
  }, [surahs]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.id)),
    [bookmarks]
  );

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
    await saveOfflineSnapshot(`quran:surah:${detailQuery.data.surah.id}`, detailQuery.data);
    setOfflineSavedIds((prev) =>
      prev.includes(detailQuery.data.surah.id) ? prev : [...prev, detailQuery.data.surah.id]
    );
  }

  const showingGlobalSearch = trimmedQuery.length >= 2;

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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onReaderScaleChange(-0.1)}
              aria-label="Perkecil huruf Al-Qur'an"
              className="tadzkira-press min-h-[44px] min-w-[44px] rounded-full border border-border bg-surface text-xs font-bold text-text hover:bg-surface-muted"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onReaderScaleChange(0.1)}
              aria-label="Perbesar huruf Al-Qur'an"
              className="tadzkira-press min-h-[44px] min-w-[44px] rounded-full border border-border bg-surface text-xs font-bold text-text hover:bg-surface-muted"
            >
              A+
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama surah atau terjemahan ayat..."
              className="min-h-[44px] w-full rounded-xl border border-border bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTajweed((prev) => !prev)}
              className={`tadzkira-press min-h-[44px] rounded-full border px-4 text-xs font-semibold ${
                showTajweed
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-border bg-surface-muted text-muted"
              }`}
            >
              {showTajweed ? "Warna Tajwid: Aktif" : "Warna Tajwid: Mati"}
            </button>
            <span className="text-xs font-medium text-muted">Mushaf Kemenag</span>
          </div>
        </div>

        {/* Surah Selector Chips */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          {surahsQuery.isLoading ? (
            <span className="text-xs text-muted">Memuat daftar 114 surah...</span>
          ) : (
            filteredSurahs.map((surah) => (
              <button
                key={surah.id}
                type="button"
                onClick={() => {
                  setSelectedSurahId(surah.id);
                  if (trimmedQuery) setQuery("");
                }}
                className={`tadzkira-press min-h-[44px] shrink-0 rounded-full px-3.5 text-xs font-semibold ${
                  selectedSurahId === surah.id && !showingGlobalSearch
                    ? "bg-accent text-accent-contrast"
                    : "border border-border bg-surface-muted text-text hover:border-accent"
                }`}
              >
                {surah.id}. {surah.nameLatin}
              </button>
            ))
          )}
        </div>

        {showTajweed && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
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
        )}
      </section>

      {bookmarks.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-3.5">
          <p className="text-xs font-semibold text-muted">Penanda Tersimpan Lokal</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {bookmarks.slice(0, 6).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => {
                  setQuery("");
                  setSelectedSurahId(bm.surahId);
                }}
                className="tadzkira-press min-h-[44px] rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-semibold text-accent"
              >
                {bm.surahName} • Ayat {bm.ayahNumber}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Surah Header Banner */}
      {!showingGlobalSearch && activeSurah && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-elevated px-4 py-3">
          <div>
            <h3 className="text-base font-bold text-text">
              {activeSurah.nameLatin} ({activeSurah.nameTranslationId})
            </h3>
            <p className="text-xs text-muted">
              {activeSurah.revelationPlace} • {activeSurah.totalAyahs} Ayat
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveSurahOffline}
            disabled={!detailQuery.data}
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-accent hover:bg-accent-soft disabled:opacity-50"
          >
            <DownloadCloud className="h-4 w-4" aria-hidden="true" />
            <span>
              {offlineSavedIds.includes(activeSurah.id) ? "Tersimpan Offline" : "Simpan Offline"}
            </span>
          </button>
        </div>
      )}

      {showingGlobalSearch && (
        <div className="rounded-2xl border border-border bg-surface-elevated px-4 py-3 text-xs font-semibold text-text">
          Hasil pencarian Al-Qur&apos;an untuk &ldquo;{trimmedQuery}&rdquo; ({activeAyahs.length}{" "}
          ayat ditemukan)
        </div>
      )}

      {/* Ayah List */}
      <div className="space-y-3">
        {(surahsQuery.isError || detailQuery.isError) && activeAyahs.length === 0 ? (
          <div className="rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
            Gagal memuat ayat Al-Qur&apos;an dari server dan belum ada salinan offline untuk surah
            ini.
          </div>
        ) : detailQuery.isLoading || (showingGlobalSearch && searchQuery.isLoading) ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Memuat ayat Al-Qur&apos;an...
          </div>
        ) : activeAyahs.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Tidak ada ayat yang cocok dengan pencarian Anda.
          </div>
        ) : (
          activeAyahs.map((ayah) => {
            const labelSurah =
              surahNameMap.get(ayah.surahId) ?? activeSurah?.nameLatin ?? `Surah ${ayah.surahId}`;
            const isBookmarked = bookmarkedIds.has(`${ayah.surahId}:${ayah.ayahNumber}`);
            return (
              <MushafCard
                key={ayah.id}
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
                  <span className="inline-flex items-center rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold tabular-nums text-accent">
                    {showingGlobalSearch
                      ? `${labelSurah} • Ayat ${ayah.ayahNumber}`
                      : `Ayat ${ayah.ayahNumber}`}
                  </span>
                }
                headerRight={
                  <button
                    type="button"
                    onClick={() => toggleBookmark(ayah.surahId, labelSurah, ayah.ayahNumber)}
                    aria-label={
                      isBookmarked
                        ? `Hapus penanda ayat ${ayah.ayahNumber}`
                        : `Tandai ayat ${ayah.ayahNumber}`
                    }
                    className={`tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border ${
                      isBookmarked
                        ? "border-accent bg-accent-soft text-accent"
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
          })
        )}
      </div>
    </div>
  );
}
