import { RefreshCw, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiConnectionInfo } from "../api/client";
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

  function handleSectionValueChange(nextValue: string) {
    onSectionChange(nextValue === "maulid" ? "maulid" : "doa");
    setQuery("");
  }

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
            Alamat server API Tadzkira belum terhubung pada paket APK ini. Konten yang pernah dibuka
            tetap tersedia dari penyimpanan lokal perangkat.
          </p>
        </div>
      )}

      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold text-text">
                {section === "doa" ? "Doa Harian" : "Maulid Nabi S.A.W."}
              </h2>
              <p className="text-xs text-muted">
                {section === "doa"
                  ? "Kumpulan doa pilihan dengan teks Arab & Latin"
                  : "Bacaan Maulid beserta shalawat dan terjemahan"}
              </p>
            </div>
            <ReaderScaleControl
              readerScale={readerScale}
              onReaderScaleChange={onReaderScaleChange}
              labelPrefix="huruf bacaan"
            />
          </div>

          <Tabs
            value={section}
            onValueChange={handleSectionValueChange}
            className="w-full"
          >
            <TabsList className="w-full grid-cols-2 rounded-full">
              <TabsTrigger value="doa" className="rounded-full">
                Doa Harian
              </TabsTrigger>
              <TabsTrigger value="maulid" className="rounded-full">
                Maulid Nabi SAW
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="space-y-1">
            <label htmlFor="doa-search-input" className="text-[11px] font-semibold text-muted">
              {section === "doa" ? "Cari Doa Harian" : "Cari Bagian Maulid"}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="doa-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  section === "doa" ? "Cari judul atau terjemahan doa..." : "Cari pasal atau shalawat..."
                }
                className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface-muted/60 pl-9 pr-3 text-base text-text focus:border-accent focus:bg-surface sm:text-sm"
              />
            </div>
          </div>

          {section === "doa" && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <Button
                  key={cat}
                  variant={selectedCategory === cat ? "default" : "secondary"}
                  size="pill"
                  onClick={() => setSelectedCategory(cat)}
                  aria-pressed={selectedCategory === cat}
                  className="shrink-0"
                >
                  {cat}
                </Button>
              ))}
            </div>
          )}

          {section === "maulid" && books.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {books.map((book) => (
                <Button
                  key={book}
                  variant={selectedBook === book ? "default" : "secondary"}
                  size="pill"
                  onClick={() => setSelectedBook(book)}
                  aria-pressed={selectedBook === book}
                  className="shrink-0"
                >
                  {book}
                </Button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-3">
        {section === "doa" ? (
          duasQuery.isLoading ? (
            <MushafSkeletonList count={3} label="Memuat kumpulan doa harian..." />
          ) : duasQuery.isError && allDuas.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-6 text-center text-sm text-danger">
              <p>Gagal memuat doa harian dari server. Periksa koneksi lalu coba muat ulang.</p>
              <Button
                variant="outline"
                size="pill"
                onClick={() => void duasQuery.refetch()}
                className="border-danger/40 text-danger"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Coba lagi</span>
              </Button>
            </div>
          ) : filteredDuas.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
              <p>Tidak ada doa yang sesuai dengan kata kunci tersebut.</p>
              {(query || selectedCategory !== "Semua") && (
                <Button
                  variant="secondary"
                  size="pill"
                  onClick={() => {
                    setQuery("");
                    setSelectedCategory("Semua");
                  }}
                >
                  Tampilkan semua doa
                </Button>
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
            <Button
              variant="outline"
              size="pill"
              onClick={() => void maulidQuery.refetch()}
              className="border-danger/40 text-danger"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </Button>
          </div>
        ) : allMaulid.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            Belum ada pasal Maulid Nabi S.A.W. yang diterbitkan. Pengelola dapat mengisi naskah
            kitab resmi melalui Panel Admin.
          </div>
        ) : filteredMaulid.length === 0 ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-6 text-center text-sm text-muted">
            <p>Tidak ada pasal Maulid yang cocok dengan pencarian Anda.</p>
            <Button
              variant="secondary"
              size="pill"
              onClick={() => {
                setQuery("");
                setSelectedBook("Semua");
              }}
            >
              Hapus pencarian
            </Button>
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
