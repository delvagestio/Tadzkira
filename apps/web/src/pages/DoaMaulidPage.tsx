import { RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useDuasQuery, useMaulidSectionsQuery } from "../api/queries";
import { MushafCard } from "../components/MushafCard";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { MushafSkeletonList } from "../components/SkeletonCards";

export interface DoaMaulidPageProps {
  section: "doa" | "maulid";
  onSectionChange: (section: "doa" | "maulid") => void;
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
}

export function DoaMaulidPage({
  section,
  onSectionChange,
  readerScale,
  onReaderScaleChange,
}: DoaMaulidPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [selectedBook, setSelectedBook] = useState<string>("Semua");
  const [query, setQuery] = useState("");

  const duasQuery = useDuasQuery();
  const maulidQuery = useMaulidSectionsQuery();

  const allDuas = useMemo(() => duasQuery.data ?? [], [duasQuery.data]);
  const allMaulid = useMemo(() => maulidQuery.data ?? [], [maulidQuery.data]);

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(allDuas.map((d) => d.category)))],
    [allDuas]
  );

  const books = useMemo(
    () => ["Semua", ...Array.from(new Set(allMaulid.map((m) => m.bookName)))],
    [allMaulid]
  );

  const filteredDuas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allDuas.filter((item) => {
      const catMatch = selectedCategory === "Semua" || item.category === selectedCategory;
      const textMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.translationId.toLowerCase().includes(q) ||
        item.transliterationId.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [allDuas, query, selectedCategory]);

  const filteredMaulid = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allMaulid.filter((item) => {
      const bookMatch = selectedBook === "Semua" || item.bookName === selectedBook;
      const textMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.bookName.toLowerCase().includes(q) ||
        item.translationId.toLowerCase().includes(q);
      return bookMatch && textMatch;
    });
  }, [allMaulid, query, selectedBook]);

  function switchSection(next: "doa" | "maulid") {
    onSectionChange(next);
    setQuery("");
  }

  return (
    <div className="tadzkira-enter space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => switchSection("doa")}
              aria-pressed={section === "doa"}
              className={`tadzkira-press min-h-[44px] rounded-full px-4 text-xs font-semibold ${
                section === "doa" ? "bg-accent text-accent-contrast shadow-xs" : "text-muted"
              }`}
            >
              Doa Harian
            </button>
            <button
              type="button"
              onClick={() => switchSection("maulid")}
              aria-pressed={section === "maulid"}
              className={`tadzkira-press min-h-[44px] rounded-full px-4 text-xs font-semibold ${
                section === "maulid" ? "bg-accent text-accent-contrast shadow-xs" : "text-muted"
              }`}
            >
              Maulid Nabi SAW
            </button>
          </div>

          <ReaderScaleControl
            readerScale={readerScale}
            onReaderScaleChange={onReaderScaleChange}
            labelPrefix="huruf bacaan"
          />
        </div>

        <div className="relative mt-3">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={section === "doa" ? "Cari doa harian" : "Cari bagian Maulid Nabi S.A.W."}
            placeholder={
              section === "doa" ? "Cari doa harian..." : "Cari bagian Maulid Nabi S.A.W...."
            }
            className="min-h-[44px] w-full rounded-xl border border-border bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
          />
        </div>

        {section === "doa" && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={selectedCategory === cat}
                className={`tadzkira-press min-h-[44px] shrink-0 rounded-full px-3.5 text-xs font-semibold ${
                  selectedCategory === cat
                    ? "bg-accent text-accent-contrast"
                    : "border border-border bg-surface-muted text-text"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {section === "maulid" && books.length > 2 && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            {books.map((book) => (
              <button
                key={book}
                type="button"
                onClick={() => setSelectedBook(book)}
                aria-pressed={selectedBook === book}
                className={`tadzkira-press min-h-[44px] shrink-0 rounded-full px-3.5 text-xs font-semibold ${
                  selectedBook === book
                    ? "bg-accent text-accent-contrast"
                    : "border border-border bg-surface-muted text-text"
                }`}
              >
                {book}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="space-y-3">
        {section === "doa" ? (
          duasQuery.isLoading ? (
            <MushafSkeletonList count={3} label="Memuat kumpulan doa harian..." />
          ) : duasQuery.isError && allDuas.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
              <p>Gagal memuat doa harian dari server. Periksa koneksi lalu coba muat ulang.</p>
              <button
                type="button"
                onClick={() => void duasQuery.refetch()}
                className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger/40 bg-surface px-4 text-xs font-semibold text-danger"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Coba lagi</span>
              </button>
            </div>
          ) : filteredDuas.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
              <p>Tidak ada doa yang sesuai dengan kata kunci tersebut.</p>
              {(query || selectedCategory !== "Semua") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedCategory("Semua");
                  }}
                  className="tadzkira-press min-h-[44px] rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text"
                >
                  Tampilkan semua doa
                </button>
              )}
            </div>
          ) : (
            filteredDuas.map((dua) => (
              <MushafCard
                key={dua.id}
                title={dua.title}
                subtitle={`${dua.category}${dua.benefitNote ? ` • ${dua.benefitNote}` : ""}`}
                arabicContent={dua.textArabic}
                latinText={dua.transliterationId}
                translationText={dua.translationId}
                readerScale={readerScale}
                copyPayload={`${dua.title}\n${dua.textArabic}\n${dua.transliterationId}\n${dua.translationId}`}
              />
            ))
          )
        ) : maulidQuery.isLoading ? (
          <MushafSkeletonList count={3} label="Memuat naskah Maulid Nabi S.A.W...." />
        ) : maulidQuery.isError && allMaulid.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
            <p>Gagal memuat naskah Maulid Nabi S.A.W. dari server.</p>
            <button
              type="button"
              onClick={() => void maulidQuery.refetch()}
              className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger/40 bg-surface px-4 text-xs font-semibold text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : allMaulid.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Belum ada pasal Maulid Nabi S.A.W. yang diterbitkan. Pengelola dapat mengisi naskah
            kitab resmi melalui Panel Admin.
          </div>
        ) : filteredMaulid.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            <p>Tidak ada pasal Maulid yang cocok dengan pencarian Anda.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedBook("Semua");
              }}
              className="tadzkira-press min-h-[44px] rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text"
            >
              Hapus pencarian
            </button>
          </div>
        ) : (
          filteredMaulid.map((sec) => (
            <MushafCard
              key={sec.id}
              title={`${sec.sectionOrder}. ${sec.title}`}
              subtitle={sec.bookName}
              arabicContent={sec.textArabic}
              latinText={sec.transliterationId}
              translationText={sec.translationId}
              readerScale={readerScale}
              copyPayload={`${sec.title}\n${sec.textArabic}\n${sec.transliterationId}\n${sec.translationId}`}
            />
          ))
        )}
      </div>
    </div>
  );
}
