import { Bookmark, BookmarkCheck, DownloadCloud, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MushafCard } from "../components/MushafCard";
import { TAJWEED_LEGEND, TajweedText } from "../components/TajweedText";
import type { QuranBookmark, QuranSurah } from "../core/types";
import {
  deleteQuranBookmark,
  listQuranBookmarks,
  saveOfflineSnapshot,
  saveQuranBookmark,
} from "../core/webDb";
import { MOCK_QURAN_AYAHS, MOCK_QURAN_SURAHS } from "../mocks/quranMock";

export interface QuranPageProps {
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
}

export function QuranPage({ readerScale, onReaderScaleChange }: QuranPageProps) {
  const [selectedSurahId, setSelectedSurahId] = useState<number>(1);
  const [query, setQuery] = useState("");
  const [showTajweed, setShowTajweed] = useState(true);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [offlineSavedIds, setOfflineSavedIds] = useState<number[]>([1]);

  useEffect(() => {
    void listQuranBookmarks().then(setBookmarks);
  }, []);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MOCK_QURAN_SURAHS;
    return MOCK_QURAN_SURAHS.filter(
      (s) =>
        s.nameLatin.toLowerCase().includes(q) ||
        s.nameTranslationId.toLowerCase().includes(q) ||
        String(s.id) === q
    );
  }, [query]);

  const activeSurah: QuranSurah =
    MOCK_QURAN_SURAHS.find((s) => s.id === selectedSurahId) ?? MOCK_QURAN_SURAHS[0];

  const ayahs = useMemo(() => {
    const list = MOCK_QURAN_AYAHS[activeSurah.id] ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    const surahMatches =
      activeSurah.nameLatin.toLowerCase().includes(q) ||
      activeSurah.nameTranslationId.toLowerCase().includes(q);
    if (surahMatches) return list;
    return list.filter(
      (a) =>
        a.translationId.toLowerCase().includes(q) ||
        a.transliterationId.toLowerCase().includes(q)
    );
  }, [activeSurah, query]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.id)),
    [bookmarks]
  );

  async function toggleBookmark(ayahNumber: number) {
    const id = `${activeSurah.id}:${ayahNumber}`;
    if (bookmarkedIds.has(id)) {
      await deleteQuranBookmark(id);
    } else {
      await saveQuranBookmark({
        id,
        surahId: activeSurah.id,
        surahName: activeSurah.nameLatin,
        ayahNumber,
        updatedAt: new Date().toISOString(),
      });
    }
    setBookmarks(await listQuranBookmarks());
  }

  async function handleSaveSurahOffline() {
    await saveOfflineSnapshot(`quran:surah:${activeSurah.id}`, {
      surah: activeSurah,
      ayahs: MOCK_QURAN_AYAHS[activeSurah.id] ?? [],
    });
    setOfflineSavedIds((prev) =>
      prev.includes(activeSurah.id) ? prev : [...prev, activeSurah.id]
    );
  }

  return (
    <div className="tadzkira-enter space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-text">Al-Qur&apos;an Tajwid</h2>
            <p className="text-xs text-muted">
              Pratinjau UI Tahap 2B (4 surah contoh; 114 surah penuh dimuat dari Rust API pada
              Tahap 4)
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
          {filteredSurahs.map((surah) => (
            <button
              key={surah.id}
              type="button"
              onClick={() => setSelectedSurahId(surah.id)}
              className={`tadzkira-press min-h-[44px] shrink-0 rounded-full px-3.5 text-xs font-semibold ${
                selectedSurahId === surah.id
                  ? "bg-accent text-accent-contrast"
                  : "border border-border bg-surface-muted text-text hover:border-accent"
              }`}
            >
              {surah.id}. {surah.nameLatin}
            </button>
          ))}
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
            {bookmarks.slice(0, 4).map((bm) => (
              <button
                key={bm.id}
                type="button"
                onClick={() => setSelectedSurahId(bm.surahId)}
                className="tadzkira-press min-h-[44px] rounded-full border border-accent/30 bg-accent-soft px-3 text-xs font-semibold text-accent"
              >
                {bm.surahName} • Ayat {bm.ayahNumber}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Surah Header Banner */}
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
          className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-accent hover:bg-accent-soft"
        >
          <DownloadCloud className="h-4 w-4" aria-hidden="true" />
          <span>
            {offlineSavedIds.includes(activeSurah.id) ? "Tersimpan Offline" : "Simpan Offline"}
          </span>
        </button>
      </div>

      {/* Ayah List */}
      <div className="space-y-3">
        {ayahs.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Tidak ada ayat yang cocok dengan pencarian Anda.
          </div>
        ) : (
          ayahs.map((ayah) => {
            const isBookmarked = bookmarkedIds.has(`${activeSurah.id}:${ayah.ayahNumber}`);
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
                copyPayload={`${activeSurah.nameLatin} Ayat ${ayah.ayahNumber}\n${ayah.textArabic}\n${ayah.translationId}`}
                footerExtra={
                  <span className="inline-flex items-center rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold tabular-nums text-accent">
                    Ayat {ayah.ayahNumber}
                  </span>
                }
                headerRight={
                  <button
                    type="button"
                    onClick={() => toggleBookmark(ayah.ayahNumber)}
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
