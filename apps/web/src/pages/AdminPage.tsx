import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  History,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { ApiError } from "../api/client";
import {
  useAdminLoginMutation,
  useAdminLogoutMutation,
  useAdminMeQuery,
  useAdminRevisionsQuery,
  useAdminSourcesQuery,
  useCreateDuaMutation,
  useCreateMaulidMutation,
  useCreateSourceMutation,
  useCreateSunnahMutation,
  useCreateTqnMutation,
  useDuasQuery,
  useMaulidSectionsQuery,
  useSunnahPrayersQuery,
  useTqnContentsQuery,
} from "../api/queries";
import { ModalDialog } from "../components/ModalDialog";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import { TadzkiraLogo } from "../components/TadzkiraLogo";
import type { AuthorityCode, TqnCategory } from "../core/types";

export interface AdminPageProps {
  onExitAdmin: () => void;
}

type AdminSection = "tqn" | "sunnah" | "maulid" | "dua" | "sources";

export function AdminPage({ onExitAdmin }: AdminPageProps) {
  const meQuery = useAdminMeQuery();
  const isAuthenticated = Boolean(meQuery.data);

  const sourcesQuery = useAdminSourcesQuery(isAuthenticated);
  const revisionsQuery = useAdminRevisionsQuery(isAuthenticated);

  const loginMutation = useAdminLoginMutation();
  const logoutMutation = useAdminLogoutMutation();
  const createSourceMutation = useCreateSourceMutation();
  const createTqnMutation = useCreateTqnMutation();
  const createSunnahMutation = useCreateSunnahMutation();
  const createMaulidMutation = useCreateMaulidMutation();
  const createDuaMutation = useCreateDuaMutation();

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [section, setSection] = useState<AdminSection>("tqn");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Content editor state
  const [tqnCategoryId, setTqnCategoryId] = useState<TqnCategory["id"]>("DAILY");
  const [title, setTitle] = useState("");
  const [arabicText, setArabicText] = useState("");
  const [latinText, setLatinText] = useState("");
  const [translationText, setTranslationText] = useState("");
  const [orderNumber, setOrderNumber] = useState(1);
  const [repeatCount, setRepeatCount] = useState(165);
  const [rakaatCount, setRakaatCount] = useState(2);
  const [recommendedTime, setRecommendedTime] = useState("Sepertiga malam / ba'da Isya");
  const [procedureStepsRaw, setProcedureStepsRaw] = useState(
    "Niat sholat sunnah di dalam hati.\nMembaca Al-Fatihah dan surat sesuai bimbingan."
  );
  const [bookName, setBookName] = useState("Maulid Al-Barzanji");
  const [duaCategory, setDuaCategory] = useState("Doa Harian");
  const [benefitNote, setBenefitNote] = useState("");
  const [publishStatus, setPublishStatus] = useState<"published" | "draft">("published");

  // Published entries preview queries
  const existingTqnQuery = useTqnContentsQuery(tqnCategoryId);
  const existingSunnahQuery = useSunnahPrayersQuery();
  const existingMaulidQuery = useMaulidSectionsQuery();
  const existingDuasQuery = useDuasQuery();

  const sources = useMemo(() => sourcesQuery.data ?? [], [sourcesQuery.data]);
  const revisions = useMemo(() => revisionsQuery.data ?? [], [revisionsQuery.data]);
  const requiresSuryalaya = section === "tqn" || section === "sunnah";

  const [selectedSourceId, setSelectedSourceId] = useState("");
  const defaultSourceId = useMemo(() => {
    if (requiresSuryalaya) {
      return (
        sources.find((s) => s.authorityCode === "PP_SURYALAYA")?.id ??
        sources[0]?.id ??
        ""
      );
    }
    return sources[0]?.id ?? "";
  }, [requiresSuryalaya, sources]);

  const effectiveSourceId = selectedSourceId || defaultSourceId;
  const selectedSource = sources.find((s) => s.id === effectiveSourceId);

  // New source state
  const [newSrcAuthority, setNewSrcAuthority] = useState<AuthorityCode>("PP_SURYALAYA");
  const [newSrcTitle, setNewSrcTitle] = useState("");
  const [newSrcAuthor, setNewSrcAuthor] = useState("");
  const [newSrcCitation, setNewSrcCitation] = useState("");
  const [newSrcNote, setNewSrcNote] = useState("");

  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);

  const isPublishing =
    createTqnMutation.isPending ||
    createSunnahMutation.isPending ||
    createMaulidMutation.isPending ||
    createDuaMutation.isPending;

  function resetEditorFields() {
    setTitle("");
    setArabicText("");
    setLatinText("");
    setTranslationText("");
    setOrderNumber(1);
    setRepeatCount(165);
    setRakaatCount(2);
    setBenefitNote("");
    setPublishError(null);
    setPublishSuccess(null);
  }

  function handleSectionChange(next: AdminSection) {
    if (
      next !== section &&
      (title.trim() || arabicText.trim() || translationText.trim()) &&
      !window.confirm("Isian editor yang belum disimpan akan dikosongkan. Lanjutkan pindah bagian?")
    ) {
      return;
    }
    setSection(next);
    setSelectedSourceId("");
    resetEditorFields();
  }

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setLoginError(null);
    if (!loginEmail.trim().includes("@") || !loginPassword) {
      setLoginError("Masukkan email pengelola yang valid dan kata sandi admin.");
      return;
    }
    try {
      await loginMutation.mutateAsync({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      setLoginPassword("");
    } catch (err) {
      setLoginError(
        err instanceof ApiError ? err.message : "Gagal masuk ke server Admin."
      );
    }
  }

  async function handleCreateSource(event: FormEvent) {
    event.preventDefault();
    setPublishError(null);
    setPublishSuccess(null);

    if (!newSrcTitle.trim() || !newSrcAuthor.trim() || !newSrcCitation.trim()) {
      setPublishError("Judul, pengarang/mursyid, dan rincian sitasi wajib diisi.");
      return;
    }

    try {
      const created = await createSourceMutation.mutateAsync({
        authority_code: newSrcAuthority,
        title: newSrcTitle.trim(),
        author_or_mursyid: newSrcAuthor.trim(),
        citation_details: newSrcCitation.trim(),
        verification_note: newSrcNote.trim() || null,
      });
      setNewSrcTitle("");
      setNewSrcAuthor("");
      setNewSrcCitation("");
      setNewSrcNote("");
      setSelectedSourceId(created.id);
      setPublishSuccess(`Sumber "${created.title}" (${created.authorityCode}) berhasil ditambahkan.`);
    } catch (err) {
      setPublishError(
        err instanceof ApiError ? err.message : "Gagal menyimpan sumber rujukan."
      );
    }
  }

  async function handlePublish(event: FormEvent) {
    event.preventDefault();
    setPublishError(null);
    setPublishSuccess(null);

    if (!effectiveSourceId) {
      setPublishError("Pilih sumber rujukan resmi terlebih dahulu.");
      return;
    }
    if (!title.trim() || !arabicText.trim() || !translationText.trim()) {
      setPublishError("Judul, teks Arab, dan terjemahan wajib diisi sebelum disimpan.");
      return;
    }
    if (requiresSuryalaya && selectedSource?.authorityCode !== "PP_SURYALAYA") {
      setPublishError(
        "Pelanggaran Aturan Sumber: Modul Amaliah TQN dan Sholat Sunnah Abah Anom wajib memilih sumber resmi Pondok Pesantren Suryalaya."
      );
      return;
    }

    try {
      if (section === "tqn") {
        const res = await createTqnMutation.mutateAsync({
          category_id: tqnCategoryId,
          reference_source_id: effectiveSourceId,
          step_order: Math.max(1, orderNumber),
          title: title.trim(),
          text_arabic: arabicText.trim(),
          transliteration_id: latinText.trim(),
          translation_id: translationText.trim(),
          default_repeat_count: Math.max(1, repeatCount),
          status: publishStatus,
        });
        setPublishSuccess(`Amaliah TQN "${res.title}" tersimpan ke PostgreSQL (${res.status}).`);
      } else if (section === "sunnah") {
        const steps = procedureStepsRaw
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        const res = await createSunnahMutation.mutateAsync({
          reference_source_id: effectiveSourceId,
          sort_order: Math.max(1, orderNumber),
          prayer_name: title.trim(),
          rakaat_count: Math.max(2, rakaatCount),
          recommended_time: recommendedTime.trim() || "Sesuai waktu sunnah",
          niat_arabic: arabicText.trim(),
          niat_latin: latinText.trim(),
          niat_translation_id: translationText.trim(),
          procedure_steps: steps,
          status: publishStatus,
        });
        setPublishSuccess(`Panduan "${res.prayerName}" tersimpan ke PostgreSQL (${res.status}).`);
      } else if (section === "maulid") {
        const res = await createMaulidMutation.mutateAsync({
          reference_source_id: effectiveSourceId,
          book_name: bookName.trim() || "Kitab Maulid Nabi SAW",
          section_order: Math.max(1, orderNumber),
          title: title.trim(),
          text_arabic: arabicText.trim(),
          transliteration_id: latinText.trim(),
          translation_id: translationText.trim(),
          status: publishStatus,
        });
        setPublishSuccess(`Bagian Maulid "${res.title}" tersimpan ke PostgreSQL (${res.status}).`);
      } else if (section === "dua") {
        const res = await createDuaMutation.mutateAsync({
          reference_source_id: effectiveSourceId,
          category: duaCategory.trim() || "Doa Harian",
          sort_order: Math.max(1, orderNumber),
          title: title.trim(),
          text_arabic: arabicText.trim(),
          transliteration_id: latinText.trim(),
          translation_id: translationText.trim(),
          benefit_note: benefitNote.trim() || null,
          status: publishStatus,
        });
        setPublishSuccess(`Doa Harian "${res.title}" tersimpan ke PostgreSQL (${res.status}).`);
      }
    } catch (err) {
      setPublishError(
        err instanceof ApiError ? err.message : "Gagal menyimpan konten ke server."
      );
    }
  }

  if (meQuery.isLoading) {
    return (
      <div className="safe-top safe-bottom flex min-h-dvh items-center justify-center bg-bg p-4 text-sm text-muted">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!meQuery.data) {
    const serverDownError =
      meQuery.isError &&
      (!(meQuery.error instanceof ApiError) || meQuery.error.status >= 500);

    return (
      <main id="admin-main" className="safe-top safe-bottom flex min-h-dvh items-center justify-center bg-bg p-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <button
            type="button"
            onClick={onExitAdmin}
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali ke Tadzkira</span>
          </button>

          <div className="mt-4 flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-text">Panel Admin Konten</h1>
              <p className="text-xs text-muted">
                Masuk dengan akun pengelola resmi Tadzkira untuk mengelola naskah ibadah
              </p>
            </div>
          </div>

          {serverDownError && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
            >
              <span>Server API tidak dapat dijangkau saat ini.</span>
              <button
                type="button"
                onClick={() => void meQuery.refetch()}
                className="inline-flex min-h-[44px] items-center gap-1 font-semibold underline"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Coba lagi</span>
              </button>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-text">
                Email Pengelola
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@domain-anda.id"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold text-text">
                Kata Sandi
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Masukkan kata sandi pengelola"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
              />
            </div>

            {loginError && (
              <p role="alert" className="text-xs font-medium text-danger">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="tadzkira-press min-h-[44px] w-full rounded-xl bg-accent text-sm font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-50"
            >
              {loginMutation.isPending ? "Memverifikasi..." : "Masuk Panel Admin"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const publishedRows =
    section === "tqn"
      ? (existingTqnQuery.data ?? []).map((i) => ({
          id: i.id,
          title: `${i.stepOrder}. ${i.title}`,
          meta: `${i.categoryId} • ${i.defaultRepeatCount}x`,
        }))
      : section === "sunnah"
        ? (existingSunnahQuery.data ?? []).map((i) => ({
            id: i.id,
            title: `${i.sortOrder}. ${i.prayerName}`,
            meta: `${i.rakaatCount} Rakaat • ${i.recommendedTime}`,
          }))
        : section === "maulid"
          ? (existingMaulidQuery.data ?? []).map((i) => ({
              id: i.id,
              title: `${i.sectionOrder}. ${i.title}`,
              meta: i.bookName,
            }))
          : (existingDuasQuery.data ?? []).slice(0, 8).map((i) => ({
              id: i.id,
              title: i.title,
              meta: i.category,
            }));

  const parsedPreviewSteps = procedureStepsRaw
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="safe-top safe-bottom min-h-dvh bg-bg lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="border-b border-border bg-surface p-4 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TadzkiraLogo className="h-8 w-8" />
            <div>
              <h1 className="text-base font-bold text-text">Tadzkira Admin</h1>
              <p className="text-[11px] text-muted">{meQuery.data.displayName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onExitAdmin}
            aria-label="Keluar ke aplikasi utama"
            className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border text-muted hover:text-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Menu bagian Admin CMS" className="mt-4 flex flex-wrap gap-1.5 lg:flex-col">
          {(
            [
              { id: "tqn", label: "Amaliah TQN PP Suryalaya" },
              { id: "sunnah", label: "Sholat Sunnah Abah Anom" },
              { id: "maulid", label: "Maulid Nabi S.A.W." },
              { id: "dua", label: "Doa Harian" },
              { id: "sources", label: "Daftar Sumber Rujukan" },
            ] as const
          ).map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => handleSectionChange(item.id)}
                className={`tadzkira-press min-h-[44px] rounded-xl px-3 text-left text-xs font-semibold ${
                  active
                    ? "bg-accent text-accent-contrast"
                    : "text-muted hover:bg-surface-muted hover:text-text"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-border pt-4">
          <button
            type="button"
            disabled={logoutMutation.isPending}
            onClick={() => void logoutMutation.mutateAsync()}
            className="tadzkira-press inline-flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{logoutMutation.isPending ? "Keluar..." : "Keluar Sesi Admin"}</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main id="admin-main" className="min-w-0 flex-1 p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-ink">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="break-all">Admin Terautentikasi ({meQuery.data.email})</span>
            </span>
            {requiresSuryalaya && <SuryalayaBadge citation="Wajib Rujukan PP Suryalaya" />}
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="tadzkira-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface-muted px-4 text-xs font-semibold text-text hover:border-accent"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            <span>Riwayat Revisi ({revisions.length})</span>
          </button>
        </header>

        {section === "sources" ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-text">Sumber Rujukan Terdaftar</h2>
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <BookMarked className="h-4 w-4" aria-hidden="true" />
                  <span>{sources.length} sumber</span>
                </span>
              </div>
              {sourcesQuery.isError ? (
                <div className="rounded-2xl border border-danger/30 bg-danger-soft p-4 text-xs text-danger">
                  Gagal memuat daftar sumber rujukan.
                </div>
              ) : (
                sources.map((src) => (
                  <div
                    key={src.id}
                    className="rounded-2xl border border-border bg-surface p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-text">{src.title}</h3>
                      <span className="rounded-full bg-gold-soft px-3 py-1 text-[11px] font-semibold text-gold">
                        {src.authorityCode}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">{src.authorOrMursyid}</p>
                    <p className="mt-1 text-xs text-text">{src.citationDetails}</p>
                  </div>
                ))
              )}
            </section>

            <form
              onSubmit={handleCreateSource}
              className="space-y-3.5 rounded-2xl border border-border bg-surface p-5"
            >
              <h2 className="text-base font-bold text-text">Tambah Sumber Rujukan Resmi</h2>
              <div>
                <label htmlFor="src-auth" className="block text-xs font-semibold text-text">
                  Kode Otoritas
                </label>
                <select
                  id="src-auth"
                  value={newSrcAuthority}
                  onChange={(e) => setNewSrcAuthority(e.target.value as AuthorityCode)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                >
                  <option value="PP_SURYALAYA">PP_SURYALAYA</option>
                  <option value="KEMENAG_RI">KEMENAG_RI</option>
                  <option value="OFFICIAL_VERIFIED">OFFICIAL_VERIFIED</option>
                </select>
              </div>
              <div>
                <label htmlFor="src-title" className="block text-xs font-semibold text-text">
                  Judul Kitab / Pustaka
                </label>
                <input
                  id="src-title"
                  type="text"
                  value={newSrcTitle}
                  onChange={(e) => setNewSrcTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="src-author" className="block text-xs font-semibold text-text">
                  Mursyid / Pengarang / Lembaga
                </label>
                <input
                  id="src-author"
                  type="text"
                  value={newSrcAuthor}
                  onChange={(e) => setNewSrcAuthor(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="src-cit" className="block text-xs font-semibold text-text">
                  Rincian Sitasi
                </label>
                <input
                  id="src-cit"
                  type="text"
                  value={newSrcCitation}
                  onChange={(e) => setNewSrcCitation(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                />
              </div>
              <div>
                <label htmlFor="src-note" className="block text-xs font-semibold text-text">
                  Catatan Verifikasi (Opsional)
                </label>
                <textarea
                  id="src-note"
                  rows={2}
                  value={newSrcNote}
                  onChange={(e) => setNewSrcNote(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-base text-text focus:border-accent sm:text-sm"
                />
              </div>
              {publishError && (
                <div role="alert" className="rounded-xl bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger">
                  {publishError}
                </div>
              )}
              {publishSuccess && (
                <div role="status" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent-ink">
                  {publishSuccess}
                </div>
              )}
              <button
                type="submit"
                disabled={createSourceMutation.isPending}
                className="tadzkira-press min-h-[44px] w-full rounded-xl bg-accent text-sm font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-50"
              >
                {createSourceMutation.isPending ? "Menyimpan..." : "Simpan Sumber Rujukan"}
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {/* Editorial Form */}
            <form
              onSubmit={handlePublish}
              className="space-y-3.5 rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-text">Editor Naskah Resmi</h2>
                <button
                  type="button"
                  onClick={resetEditorFields}
                  className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-accent-ink"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Entri Baru</span>
                </button>
              </div>

              <div>
                <label htmlFor="cms-source" className="block text-xs font-semibold text-text">
                  Sumber Rujukan Resmi
                </label>
                <select
                  id="cms-source"
                  value={effectiveSourceId}
                  onChange={(e) => setSelectedSourceId(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                >
                  {sources.map((src) => (
                    <option key={src.id} value={src.id}>
                      [{src.authorityCode}] {src.title}
                    </option>
                  ))}
                </select>
                {requiresSuryalaya && selectedSource?.authorityCode !== "PP_SURYALAYA" && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-danger">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Hanya rujukan PP_SURYALAYA yang diizinkan untuk modul ini.</span>
                  </p>
                )}
              </div>

              {section === "tqn" && (
                <div>
                  <label htmlFor="cms-tqn-cat" className="block text-xs font-semibold text-text">
                    Siklus Amaliah TQN
                  </label>
                  <select
                    id="cms-tqn-cat"
                    value={tqnCategoryId}
                    onChange={(e) => setTqnCategoryId(e.target.value as TqnCategory["id"])}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                  >
                    <option value="DAILY">Dzikir Harian (DAILY)</option>
                    <option value="WEEKLY">Dzikir Khataman (WEEKLY)</option>
                    <option value="MONTHLY">Manaqib Bulanan (MONTHLY)</option>
                  </select>
                </div>
              )}

              {section === "maulid" && (
                <div>
                  <label htmlFor="cms-book" className="block text-xs font-semibold text-text">
                    Nama Kitab Maulid
                  </label>
                  <input
                    id="cms-book"
                    type="text"
                    value={bookName}
                    onChange={(e) => setBookName(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                  />
                </div>
              )}

              {section === "dua" && (
                <div>
                  <label htmlFor="cms-dua-cat" className="block text-xs font-semibold text-text">
                    Kategori Doa
                  </label>
                  <input
                    id="cms-dua-cat"
                    type="text"
                    value={duaCategory}
                    onChange={(e) => setDuaCategory(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                  />
                </div>
              )}

              <div>
                <label htmlFor="cms-title" className="block text-xs font-semibold text-text">
                  {section === "sunnah" ? "Nama Sholat Sunnah" : "Judul Bagian / Amaliah"}
                </label>
                <input
                  id="cms-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="cms-arabic" className="block text-xs font-semibold text-text">
                  {section === "sunnah"
                    ? "Teks Arab Niat (LPMQ Isep Misbah)"
                    : "Teks Arab (LPMQ Isep Misbah)"}
                </label>
                <textarea
                  id="cms-arabic"
                  dir="rtl"
                  lang="ar"
                  rows={3}
                  value={arabicText}
                  onChange={(e) => setArabicText(e.target.value)}
                  className="tadzkira-mushaf-text mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-right text-xl text-text focus:border-accent"
                />
              </div>

              <div>
                <label htmlFor="cms-latin" className="block text-xs font-semibold text-text">
                  Transliterasi Latin
                </label>
                <textarea
                  id="cms-latin"
                  rows={2}
                  value={latinText}
                  onChange={(e) => setLatinText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-base text-text focus:border-accent sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="cms-translation" className="block text-xs font-semibold text-text">
                  Terjemahan Bahasa Indonesia
                </label>
                <textarea
                  id="cms-translation"
                  rows={3}
                  value={translationText}
                  onChange={(e) => setTranslationText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-base text-text focus:border-accent sm:text-sm"
                />
              </div>

              {section === "sunnah" && (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="cms-rakaat" className="block text-xs font-semibold text-text">
                        Jumlah Rakaat
                      </label>
                      <input
                        id="cms-rakaat"
                        type="number"
                        min={2}
                        value={rakaatCount}
                        onChange={(e) => setRakaatCount(Number(e.target.value))}
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 font-mono text-base text-text sm:text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="cms-time" className="block text-xs font-semibold text-text">
                        Waktu Anjuran
                      </label>
                      <input
                        id="cms-time"
                        type="text"
                        value={recommendedTime}
                        onChange={(e) => setRecommendedTime(e.target.value)}
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text sm:text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cms-steps" className="block text-xs font-semibold text-text">
                      Langkah Tata Cara (satu langkah per baris)
                    </label>
                    <textarea
                      id="cms-steps"
                      rows={3}
                      value={procedureStepsRaw}
                      onChange={(e) => setProcedureStepsRaw(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-base text-text sm:text-sm"
                    />
                  </div>
                </>
              )}

              {section === "dua" && (
                <div>
                  <label htmlFor="cms-benefit" className="block text-xs font-semibold text-text">
                    Keterangan / Sumber Ayat (Opsional)
                  </label>
                  <input
                    id="cms-benefit"
                    type="text"
                    value={benefitNote}
                    onChange={(e) => setBenefitNote(e.target.value)}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text sm:text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="cms-order" className="block text-xs font-semibold text-text">
                    Nomor Urut
                  </label>
                  <input
                    id="cms-order"
                    type="number"
                    min={1}
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(Number(e.target.value))}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 font-mono text-base tabular-nums text-text sm:text-sm"
                  />
                </div>

                {section === "tqn" && (
                  <div>
                    <label htmlFor="cms-repeat" className="block text-xs font-semibold text-text">
                      Target Tasbih
                    </label>
                    <input
                      id="cms-repeat"
                      type="number"
                      min={1}
                      value={repeatCount}
                      onChange={(e) => setRepeatCount(Number(e.target.value))}
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 font-mono text-base tabular-nums text-text sm:text-sm"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="cms-status" className="block text-xs font-semibold text-text">
                    Status Publikasi
                  </label>
                  <select
                    id="cms-status"
                    value={publishStatus}
                    onChange={(e) =>
                      setPublishStatus(e.target.value === "draft" ? "draft" : "published")
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text sm:text-sm"
                  >
                    <option value="published">Terbitkan langsung</option>
                    <option value="draft">Simpan sebagai draf</option>
                  </select>
                </div>
              </div>

              {publishError && (
                <div
                  role="alert"
                  className="rounded-xl border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-xs font-semibold text-danger"
                >
                  {publishError}
                </div>
              )}

              {publishSuccess && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent-ink"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{publishSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isPublishing}
                className="tadzkira-press min-h-[44px] w-full rounded-xl bg-accent text-sm font-semibold text-accent-contrast hover:bg-accent-hover disabled:opacity-50"
              >
                {isPublishing ? "Menyimpan..." : "Simpan & Terbitkan Naskah"}
              </button>
            </form>

            {/* Live Mushaf Preview + Published Records */}
            <div className="space-y-4">
              <section className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <h2 className="text-base font-bold text-text">Pratinjau Langsung Pembaca</h2>
                  <span className="text-xs font-medium text-muted">Tampilan Aplikasi</span>
                </div>

                <div className="mt-4 space-y-3 rounded-2xl border border-border bg-surface-elevated p-4">
                  {selectedSource?.authorityCode === "PP_SURYALAYA" && (
                    <div>
                      <SuryalayaBadge citation={selectedSource.citationDetails} />
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-bold text-text">{title || "Judul Naskah"}</h3>
                    {section === "tqn" && (
                      <p className="mt-0.5 text-xs font-semibold text-gold tabular-nums">
                        Target bacaan: {repeatCount || 0}x
                      </p>
                    )}
                    {section === "sunnah" && (
                      <p className="mt-0.5 text-xs font-semibold text-gold tabular-nums">
                        {rakaatCount || 2} Rakaat • {recommendedTime}
                      </p>
                    )}
                    {section === "maulid" && (
                      <p className="mt-0.5 text-xs text-muted">{bookName}</p>
                    )}
                    {section === "dua" && (
                      <p className="mt-0.5 text-xs text-muted">
                        {duaCategory}
                        {benefitNote ? ` • ${benefitNote}` : ""}
                      </p>
                    )}
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    className="tadzkira-mushaf-text rounded-xl border border-border bg-gold-soft/45 p-4 text-right text-2xl text-text dark:bg-gold-soft/55"
                  >
                    {arabicText || "النص العربي"}
                  </div>
                  {latinText && <p className="text-sm leading-relaxed text-muted italic">{latinText}</p>}
                  <p className="text-sm leading-relaxed text-text">
                    {translationText || "Terjemahan Bahasa Indonesia tampil di sini."}
                  </p>
                  {section === "sunnah" && parsedPreviewSteps.length > 0 && (
                    <div className="border-t border-border/70 pt-3">
                      <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                        Tata Cara Singkat
                      </p>
                      <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-xs text-text">
                        {parsedPreviewSteps.map((st, idx) => (
                          <li key={idx}>{st}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <h2 className="text-sm font-bold text-text">Data Terpublikasi Saat Ini</h2>
                  <span className="text-xs text-muted">{publishedRows.length} entri tampil</span>
                </div>
                {publishedRows.length === 0 ? (
                  <p className="mt-3 text-xs text-muted">
                    Belum ada entri terpublikasi pada bagian ini.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
                    {publishedRows.map((row) => (
                      <li key={row.id} className="px-3.5 py-2.5">
                        <p className="text-xs font-semibold text-text">{row.title}</p>
                        <p className="text-[11px] text-muted">{row.meta}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        )}
      </main>

      <ModalDialog
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        variant="drawer"
        titleId="revisions-title"
      >
        <header className="flex items-center justify-between border-b border-border pb-3">
          <h2 id="revisions-title" className="text-base font-bold text-text">
            Riwayat Revisi Konten
          </h2>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup riwayat revisi"
            className="tadzkira-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted hover:bg-surface-muted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <ul className="mt-4 space-y-3">
          {revisionsQuery.isLoading ? (
            <li className="text-xs text-muted">Memuat riwayat revisi...</li>
          ) : revisionsQuery.isError ? (
            <li className="text-xs text-danger">Gagal memuat riwayat revisi dari server.</li>
          ) : revisions.length === 0 ? (
            <li className="text-xs text-muted">Belum ada catatan revisi di database.</li>
          ) : (
            revisions.map((rev) => (
              <li
                key={rev.id}
                className="rounded-xl border border-border bg-surface-elevated p-3 text-xs"
              >
                <p className="font-semibold text-accent-ink uppercase">
                  {rev.entityType} • {rev.action}
                </p>
                <p className="mt-1 font-medium text-text">{rev.summary}</p>
                <p className="mt-1 font-mono text-[11px] text-muted">{rev.createdAt}</p>
              </li>
            ))
          )}
        </ul>
      </ModalDialog>
    </div>
  );
}
