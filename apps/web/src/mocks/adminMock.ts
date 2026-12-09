import type { ContentRevision, ReferenceSource } from "../core/types";
import { MOCK_PP_SURYALAYA_SOURCE } from "./tqnMock";

export const MOCK_REFERENCE_SOURCES: ReferenceSource[] = [
  MOCK_PP_SURYALAYA_SOURCE,
  {
    id: "src-maulid-01",
    authorityCode: "OFFICIAL_VERIFIED",
    title: "Naskah Maulid Nabi Muhammad S.A.W. Terverifikasi",
    authorOrMursyid: "Penyusun Kitab Maulid Klasik",
    citationDetails: "Verifikasi Naskah Resmi oleh Pengelola Tadzkira",
    verificationNote: "Digunakan khusus untuk modul Maulid Nabi S.A.W.",
    isVerified: true,
  },
  {
    id: "src-kemenag-01",
    authorityCode: "KEMENAG_RI",
    title: "Kementerian Agama RI — Al-Qur'an & Doa Harian",
    authorOrMursyid: "Lajnah Pentashihan Mushaf Al-Qur'an Kemenag RI",
    citationDetails: "Dataset Resmi Kemenag RI",
    verificationNote: "Digunakan untuk Al-Qur'an Tajwid dan Doa Harian.",
    isVerified: true,
  },
];

export const MOCK_CONTENT_REVISIONS: ContentRevision[] = [
  {
    id: "rev-001",
    entityType: "reference_source",
    entityId: "src-suryalaya-01",
    action: "create",
    summary: "Mendaftarkan rujukan utama PP Suryalaya untuk Amaliah TQN & Sholat Sunnah.",
    createdAt: "2026-12-09T10:00:00.000Z",
  },
];
