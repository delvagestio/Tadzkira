import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { MushafCard } from "../components/MushafCard";
import { MOCK_DAILY_DUAS } from "../mocks/duaMock";
import { MOCK_MAULID_SECTIONS } from "../mocks/maulidSunnahMock";

export interface DoaMaulidPageProps {
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
}

export function DoaMaulidPage({ readerScale, onReaderScaleChange }: DoaMaulidPageProps) {
  const [section, setSection] = useState<"doa" | "maulid">("doa");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [query, setQuery] = useState("");

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(MOCK_DAILY_DUAS.map((d) => d.category)))],
    []
  );

  const filteredDuas = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_DAILY_DUAS.filter((item) => {
      const catMatch = selectedCategory === "Semua" || item.category === selectedCategory;
      const textMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.translationId.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [query, selectedCategory]);

  const filteredMaulid = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_MAULID_SECTIONS.filter(
      (item) =>
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.translationId.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="tadzkira-enter space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="grid flex-1 grid-cols-2 gap-1 rounded-full bg-surface-muted p-1">
            <button
              type="button"
              onClick={() => setSection("doa")}
              className={`tadzkira-press min-h-[44px] rounded-full px-4 text-xs font-semibold ${
                section === "doa" ? "bg-accent text-accent-contrast shadow-xs" : "text-muted"
              }`}
            >
              Doa Harian
            </button>
            <button
              type="button"
              onClick={() => setSection("maulid")}
              className={`tadzkira-press min-h-[44px] rounded-full px-4 text-xs font-semibold ${
                section === "maulid" ? "bg-accent text-accent-contrast shadow-xs" : "text-muted"
              }`}
            >
              Maulid Nabi SAW
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onReaderScaleChange(-0.1)}
              aria-label="Perkecil huruf bacaan"
              className="tadzkira-press min-h-[44px] min-w-[44px] rounded-full border border-border bg-surface text-xs font-bold text-text"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onReaderScaleChange(0.1)}
              aria-label="Perbesar huruf bacaan"
              className="tadzkira-press min-h-[44px] min-w-[44px] rounded-full border border-border bg-surface text-xs font-bold text-text"
            >
              A+
            </button>
          </div>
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
            placeholder={
              section === "doa" ? "Cari doa harian..." : "Cari bagian Maulid Nabi S.A.W...."
            }
            className="min-h-[44px] w-full rounded-xl border border-border bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface focus:outline-none sm:text-sm"
          />
        </div>

        {section === "doa" && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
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
      </section>

      <div className="space-y-3">
        {section === "doa" ? (
          filteredDuas.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
              Tidak ada doa yang sesuai dengan kata kunci tersebut.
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
              copyPayload={`${sec.title}\n${sec.textArabic}\n${sec.translationId}`}
            />
          ))
        )}
      </div>
    </div>
  );
}
