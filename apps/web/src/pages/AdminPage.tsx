import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  History,
  Lock,
  LogOut,
  Plus,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { SuryalayaBadge } from "../components/SuryalayaBadge";
import { TadzkiraLogo } from "../components/TadzkiraLogo";
import type { ContentRevision, ReferenceSource } from "../core/types";
import { MOCK_CONTENT_REVISIONS, MOCK_REFERENCE_SOURCES } from "../mocks/adminMock";
import { MOCK_TQN_ITEMS } from "../mocks/tqnMock";

export interface AdminPageProps {
  onExitAdmin: () => void;
}

type AdminSection = "sources" | "tqn" | "sunnah" | "maulid" | "dua";

export function AdminPage({ onExitAdmin }: AdminPageProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const [section, setSection] = useState<AdminSection>("tqn");
  const [sources] = useState<ReferenceSource[]>(MOCK_REFERENCE_SOURCES);
  const [revisions, setRevisions] = useState<ContentRevision[]>(MOCK_CONTENT_REVISIONS);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [title, setTitle] = useState(MOCK_TQN_ITEMS[0]?.title ?? "");
  const [selectedSourceId, setSelectedSourceId] = useState(
    MOCK_TQN_ITEMS[0]?.referenceSourceId ?? "src-suryalaya-01"
  );
  const [arabicText, setArabicText] = useState(MOCK_TQN_ITEMS[0]?.textArabic ?? "");
  const [latinText, setLatinText] = useState(MOCK_TQN_ITEMS[0]?.transliterationId ?? "");
  const [translationText, setTranslationText] = useState(MOCK_TQN_ITEMS[0]?.translationId ?? "");
  const [repeatCount, setRepeatCount] = useState(165);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);

  const selectedSource = sources.find((s) => s.id === selectedSourceId);
  const requiresSuryalaya = section === "tqn" || section === "sunnah";

  function handleMockLogin(event: FormEvent) {
    event.preventDefault();
    if (!loginEmail.trim().includes("@") || loginPassword.trim().length < 4) {
      setLoginError("Masukkan email pengelola yang valid dan kata sandi pratinjau (min. 4 huruf).");
      return;
    }
    setLoginError(null);
    setAuthenticated(true);
  }

  function handlePublish(event: FormEvent) {
    event.preventDefault();
    setPublishError(null);
    setPublishSuccess(null);

    if (!title.trim() || !arabicText.trim() || !translationText.trim()) {
      setPublishError("Judul, teks Arab, dan terjemahan wajib diisi sebelum diterbitkan.");
      return;
    }

    if (requiresSuryalaya && selectedSource?.authorityCode !== "PP_SURYALAYA") {
      setPublishError(
        "Pelanggaran Aturan Sumber: Modul Amaliah TQN dan Sholat Sunnah Abah Anom wajib memilih sumber resmi Pondok Pesantren Suryalaya."
      );
      return;
    }

    const newRev: ContentRevision = {
      id: `rev-${Date.now()}`,
      entityType: section === "sources" ? "reference_source" : section,
      entityId: "draft-preview",
      action: "publish",
      summary: `Menerbitkan "${title}" (sumber: ${selectedSource?.authorityCode ?? "N/A"})`,
      createdAt: new Date().toISOString(),
    };
    setRevisions((prev) => [newRev, ...prev]);
    setPublishSuccess(
      `Konten "${title}" tersimpan dalam pratinjau Tahap 2B dan tercatat pada Riwayat Revisi.`
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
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
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-text">Panel Admin Konten</h1>
              <p className="text-xs text-muted">
                Pratinjau Tahap 2B (Argon2id + Cookie HttpOnly aktif di Tahap 3 & 4)
              </p>
            </div>
          </div>

          <form onSubmit={handleMockLogin} className="mt-5 space-y-3.5">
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
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent focus:outline-none sm:text-sm"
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
                placeholder="Masukkan kata sandi pratinjau"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-base text-text focus:border-accent focus:outline-none sm:text-sm"
              />
            </div>

            {loginError && <p className="text-xs font-medium text-danger">{loginError}</p>}

            <button
              type="submit"
              className="tadzkira-press min-h-[44px] w-full rounded-xl bg-accent text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
            >
              Masuk Panel Admin
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-bg lg:flex">
      {/* Desktop Left Sidebar */}
      <aside className="border-b border-border bg-surface p-4 lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <TadzkiraLogo className="h-8 w-8" />
            <div>
              <h1 className="text-base font-bold text-text">Tadzkira Admin</h1>
              <p className="text-[11px] text-muted">Verifikasi Naskah Resmi</p>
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

        <nav className="mt-4 flex flex-wrap gap-1.5 lg:flex-col">
          {(
            [
              { id: "tqn", label: "Amaliah TQN PP Suryalaya" },
              { id: "sunnah", label: "Sholat Sunnah Abah Anom" },
              { id: "maulid", label: "Maulid Nabi S.A.W." },
              { id: "dua", label: "Doa Harian" },
              { id: "sources", label: "Daftar Sumber Rujukan" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSection(item.id);
                setPublishError(null);
                setPublishSuccess(null);
              }}
              className={`tadzkira-press min-h-[44px] rounded-xl px-3 text-left text-xs font-semibold ${
                section === item.id
                  ? "bg-accent text-accent-contrast"
                  : "text-muted hover:bg-surface-muted hover:text-text"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-6 hidden border-t border-border pt-4 lg:block">
          <button
            type="button"
            onClick={() => setAuthenticated(false)}
            className="tadzkira-press inline-flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-xs font-semibold text-danger hover:bg-danger-soft"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Keluar Sesi Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 p-4 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Admin Terverifikasi (Mock Tahap 2B)</span>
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
          <section className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-text">Sumber Rujukan Terdaftar</h2>
              <span className="inline-flex items-center gap-1 text-xs text-muted">
                <BookMarked className="h-4 w-4" aria-hidden="true" />
                <span>{sources.length} sumber</span>
              </span>
            </div>
            {sources.map((src) => (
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
                <p className="mt-1 text-xs text-text">{src.verificationNote}</p>
              </div>
            ))}
          </section>
        ) : (
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            {/* Editorial Form */}
            <form
              onSubmit={handlePublish}
              className="space-y-3.5 rounded-2xl border border-border bg-surface p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-text">Editor Naskah Resmi</h2>
                <button
                  type="button"
                  onClick={() => {
                    setTitle("");
                    setArabicText("");
                    setLatinText("");
                    setTranslationText("");
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-accent"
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
                  value={selectedSourceId}
                  onChange={(e) => setSelectedSourceId(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
                >
                  {sources.map((src) => (
                    <option key={src.id} value={src.id}>
                      [{src.authorityCode}] {src.title}
                    </option>
                  ))}
                </select>
                {requiresSuryalaya && selectedSource?.authorityCode !== "PP_SURYALAYA" && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-danger">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hanya rujukan PP_SURYALAYA yang diizinkan untuk modul ini.</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="cms-title" className="block text-xs font-semibold text-text">
                  Judul Bagian / Amaliah
                </label>
                <input
                  id="cms-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-border bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cms-arabic" className="block text-xs font-semibold text-text">
                  Teks Arab (Pratinjau Huruf LPMQ Isep Misbah)
                </label>
                <textarea
                  id="cms-arabic"
                  dir="rtl"
                  lang="ar"
                  rows={3}
                  value={arabicText}
                  onChange={(e) => setArabicText(e.target.value)}
                  className="tadzkira-mushaf-text mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-right text-xl text-text focus:border-accent focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-accent focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-text focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cms-repeat" className="block text-xs font-semibold text-text">
                  Target Hitungan (opsional)
                </label>
                <input
                  id="cms-repeat"
                  type="number"
                  min={1}
                  value={repeatCount}
                  onChange={(e) => setRepeatCount(Number(e.target.value))}
                  className="mt-1 min-h-[44px] w-28 rounded-xl border border-border bg-surface px-3 font-mono text-sm tabular-nums text-text focus:border-accent focus:outline-none"
                />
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
                  className="flex items-center gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-xs font-semibold text-accent"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{publishSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                className="tadzkira-press min-h-[44px] w-full rounded-xl bg-accent text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
              >
                Simpan & Terbitkan Naskah
              </button>
            </form>

            {/* Live Mushaf Preview */}
            <section className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <h2 className="text-base font-bold text-text">Pratinjau Langsung Pembaca</h2>
                <span className="text-xs font-medium text-muted">Tampilan Aplikasi</span>
              </div>

              <div className="mt-4 space-y-3 rounded-2xl border border-border bg-surface-elevated p-4">
                {selectedSource?.authorityCode === "PP_SURYALAYA" && (
                  <div>
                    <SuryalayaBadge citation="Rujukan Resmi Pondok Pesantren Suryalaya" />
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold text-text">{title || "Judul Naskah"}</h3>
                  <p className="mt-0.5 text-xs font-semibold text-gold tabular-nums">
                    Target bacaan: {repeatCount || 0}x
                  </p>
                </div>
                <div
                  dir="rtl"
                  lang="ar"
                  className="tadzkira-mushaf-text rounded-xl border border-border bg-gold-soft/45 p-4 text-right text-2xl text-text dark:bg-gold-soft/55"
                >
                  {arabicText || "النص العربي"}
                </div>
                {latinText && <p className="text-sm italic text-muted">{latinText}</p>}
                <p className="text-sm leading-relaxed text-text">
                  {translationText || "Terjemahan Bahasa Indonesia tampil di sini."}
                </p>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Revision History Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revisions-title"
          className="fixed inset-0 z-50 flex justify-end bg-black/50"
        >
          <div className="h-full w-full max-w-md overflow-y-auto border-l border-border bg-surface p-5 shadow-xl">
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
              {revisions.map((rev) => (
                <li
                  key={rev.id}
                  className="rounded-xl border border-border bg-surface-elevated p-3 text-xs"
                >
                  <p className="font-semibold text-accent uppercase">{rev.action}</p>
                  <p className="mt-1 font-medium text-text">{rev.summary}</p>
                  <p className="mt-1 font-mono text-[11px] text-muted">{rev.createdAt}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
