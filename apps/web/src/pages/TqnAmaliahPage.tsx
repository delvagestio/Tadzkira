import { Check, Info, Minus, RefreshCw, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiConnectionInfo } from "../api/client";
import { useTqnCategoriesQuery, useTqnContentsQuery } from "../api/queries";
import { MushafCard } from "../components/MushafCard";
import { ReaderScaleControl } from "../components/ReaderScaleControl";
import { MushafSkeletonList } from "../components/SkeletonCards";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import { triggerTasbihHaptic } from "../core/nativeBridge";
import type { TqnCategory } from "../core/types";

export interface TqnAmaliahPageProps {
  selectedCategory: TqnCategory["id"];
  onSelectCategory: (category: TqnCategory["id"]) => void;
  readerScale: number;
  onReaderScaleChange: (delta: number) => void;
  tasbihCounts: Record<string, number>;
  tasbihHaptics: boolean;
  onUpdateTasbihCount: (itemId: string, nextCount: number) => void;
  onOpenAdmin: () => void;
}

const FALLBACK_CATEGORIES: TqnCategory[] = [
  { id: "DAILY", name: "Dzikir Harian", scheduleCycle: "daily", sortOrder: 1 },
  { id: "WEEKLY", name: "Dzikir Khataman", scheduleCycle: "weekly", sortOrder: 2 },
  {
    id: "MONTHLY",
    name: "Manaqib Tuan Syekh Abdul Qadir Jailani",
    scheduleCycle: "monthly",
    sortOrder: 3,
  },
];

const STANDALONE_TARGETS = [33, 99, 165] as const;

export function TqnAmaliahPage({
  selectedCategory,
  onSelectCategory,
  readerScale,
  onReaderScaleChange,
  tasbihCounts,
  tasbihHaptics,
  onUpdateTasbihCount,
  onOpenAdmin,
}: TqnAmaliahPageProps) {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [standaloneTarget, setStandaloneTarget] = useState<number>(165);

  const categoriesQuery = useTqnCategoriesQuery();
  const contentsQuery = useTqnContentsQuery(selectedCategory);

  const categories = useMemo(
    () => (categoriesQuery.data?.length ? categoriesQuery.data : FALLBACK_CATEGORIES),
    [categoriesQuery.data]
  );
  const items = useMemo(() => contentsQuery.data ?? [], [contentsQuery.data]);
  const activeItem = useMemo(
    () => items.find((item) => item.id === selectedItemId) ?? items[0] ?? null,
    [items, selectedItemId]
  );

  const counterKey = activeItem?.id ?? `tqn-standalone-${selectedCategory}`;
  const currentCount = tasbihCounts[counterKey] ?? 0;
  const targetCount = activeItem?.defaultRepeatCount ?? standaloneTarget;
  const completedRounds = targetCount > 0 ? Math.floor(currentCount / targetCount) : 0;
  const remainderCount = targetCount > 0 ? currentCount % targetCount : currentCount;
  const cycleComplete = currentCount > 0 && remainderCount === 0;
  const strokeRatio = cycleComplete
    ? 1
    : Math.min(1, remainderCount / Math.max(1, targetCount));

  const activeCitation =
    activeItem?.citationDetails ?? "Rujukan Resmi Pondok Pesantren Suryalaya, Tasikmalaya";

  function handleIncrementTasbih() {
    const next = currentCount + 1;
    const isCycleComplete = targetCount > 0 && next % targetCount === 0;
    onUpdateTasbihCount(counterKey, next);
    void triggerTasbihHaptic(isCycleComplete ? "cycle" : "tap", tasbihHaptics);
    if (isCycleComplete) {
      toast.success(`Alhamdulillah, ${next / targetCount} putaran (${targetCount}x) selesai.`);
    }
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
            Alamat server API Tadzkira belum terhubung pada paket APK ini. Penghitung Tasbih
            tetap berjalan lokal dan bacaan yang pernah dimuat tetap tersedia offline.
          </p>
        </div>
      )}
      <Card>
        <CardContent className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-text">Amaliah TQN PP Suryalaya</h2>
              <p className="mt-0.5 text-xs text-muted">
                Syekh Ahmad Shohibulwafa Tajul Arifin (Abah Anom)
              </p>
            </div>
            <ReaderScaleControl
              readerScale={readerScale}
              onReaderScaleChange={onReaderScaleChange}
              labelPrefix="huruf amaliah"
            />
          </div>

          <SuryalayaBadge citation={activeCitation} />

          <Tabs
            value={selectedCategory}
            onValueChange={(next) => {
              onSelectCategory(next as TqnCategory["id"]);
              setSelectedItemId(null);
            }}
          >
            <TabsList className="grid-cols-3">
              {categories.map((cat) => (
                <TabsTrigger key={cat.id} value={cat.id} className="text-[11px] sm:text-xs">
                  {cat.id === "DAILY"
                    ? "Dzikir Harian"
                    : cat.id === "WEEKLY"
                      ? "Khataman"
                      : "Manaqib"}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      {contentsQuery.isLoading ? (
        <MushafSkeletonList count={2} label="Memuat amaliah resmi PP Suryalaya..." />
      ) : contentsQuery.isError && items.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-danger/30 bg-danger-soft p-5 text-center text-sm text-danger">
          <p>Gagal memuat amaliah resmi PP Suryalaya dari server.</p>
          <Button
            variant="outline"
            size="pill"
            onClick={() => {
              void categoriesQuery.refetch();
              void contentsQuery.refetch();
            }}
            className="border-danger/40 text-danger"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Coba lagi</span>
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/40 bg-gold-soft p-4 text-xs text-gold">
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed">
              Belum ada bacaan terverifikasi PP_SURYALAYA yang diterbitkan untuk siklus ini.
              Pengelola wajib menginput naskah resmi langsung dari kitab Pondok Pesantren
              Suryalaya melalui Panel Admin.
            </p>
          </div>
          <Button
            variant="outline"
            size="pill"
            onClick={onOpenAdmin}
            className="shrink-0 border-gold/50 text-gold"
          >
            Isi di Admin
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isSelected = activeItem?.id === item.id;
            return (
              <MushafCard
                key={item.id}
                title={`${item.stepOrder}. ${item.title}`}
                subtitle={`Target bacaan: ${item.defaultRepeatCount}x`}
                arabicContent={item.textArabic}
                latinText={item.transliterationId}
                translationText={item.translationId}
                readerScale={readerScale}
                copyPayload={`${item.title}\n${item.textArabic}\n${item.translationId}`}
                footerExtra={
                  <Button
                    variant={isSelected ? "soft" : "outline"}
                    size="pill"
                    onClick={() => setSelectedItemId(item.id)}
                    aria-pressed={isSelected}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    <span>{isSelected ? "Aktif di Tasbih" : "Hitung di Tasbih"}</span>
                  </Button>
                }
              />
            );
          })}
        </div>
      )}

      {/* Interactive Circular Tasbih Counter */}
      <Card aria-label="Penghitung Tasbih Digital">
        <CardContent className="flex flex-col items-center p-6 text-center">
          <p className="text-sm font-bold text-text">Tasbih Digital</p>
          <p className="mt-1 text-xs text-muted">
            {activeItem
              ? `Ketuk lingkaran untuk menghitung: ${activeItem.title}`
              : "Ketuk lingkaran di bawah untuk menghitung dzikir harian Anda"}
          </p>

          {!activeItem && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {STANDALONE_TARGETS.map((preset) => (
                <Button
                  key={preset}
                  variant={standaloneTarget === preset ? "soft" : "secondary"}
                  size="sm"
                  onClick={() => setStandaloneTarget(preset)}
                  aria-pressed={standaloneTarget === preset}
                  className="font-mono"
                >
                  {preset}x
                </Button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleIncrementTasbih}
            aria-label={`Tambah hitungan tasbih, saat ini ${currentCount} dari ${targetCount}`}
            className="tadzkira-press relative mt-5 flex h-44 w-44 flex-col items-center justify-center rounded-full bg-accent-soft text-accent-ink shadow-xs"
          >
            <svg
              viewBox="0 0 120 120"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
            >
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="var(--border)"
                strokeWidth="6"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke={cycleComplete ? "var(--hero-bar)" : "var(--accent)"}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={339.292}
                strokeDashoffset={339.292 * (1 - strokeRatio)}
              />
            </svg>
            <span className="relative font-mono text-3xl font-bold tabular-nums text-text">
              {currentCount} / {targetCount}
            </span>
            <span className="relative mt-1 text-xs font-semibold text-accent-ink">
              {cycleComplete ? `Selesai ${completedRounds} Putaran` : "Ketuk Dzikir"}
            </span>
          </button>

          {completedRounds > 0 && !cycleComplete && (
            <Badge variant="gold" className="mt-2.5 tabular-nums">
              {completedRounds} putaran {targetCount}x telah tercapai
            </Badge>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="secondary"
              size="pill"
              onClick={() => onUpdateTasbihCount(counterKey, Math.max(0, currentCount - 1))}
              disabled={currentCount === 0}
              aria-label="Kurangi satu hitungan tasbih"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>-1</span>
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="secondary"
                  size="pill"
                  disabled={currentCount === 0}
                  className="text-muted hover:text-danger"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Hitungan</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset hitungan Tasbih?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Hitungan dzikir saat ini ({currentCount}) akan dikembalikan ke 0.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel asChild>
                    <Button variant="secondary">Batal</Button>
                  </AlertDialogCancel>
                  <AlertDialogAction asChild>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        onUpdateTasbihCount(counterKey, 0);
                        toast.info("Hitungan Tasbih direset ke 0.");
                      }}
                    >
                      Reset
                    </Button>
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
