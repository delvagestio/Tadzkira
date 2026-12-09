import type { ReferenceSource, TqnCategory, TqnContentItem } from "../core/types";

export const MOCK_PP_SURYALAYA_SOURCE: ReferenceSource = {
  id: "src-suryalaya-01",
  authorityCode: "PP_SURYALAYA",
  title: "Kitab Uqudul Juman & Maklumat Resmi Pondok Pesantren Suryalaya",
  authorOrMursyid: "Syekh Ahmad Shohibul Wafa Tajul Arifin (Abah Anom)",
  citationDetails: "Rujukan Resmi Pondok Pesantren Suryalaya, Tasikmalaya",
  verificationNote: "Wajib diverifikasi dan diinput teks finalnya oleh pengelola di /admin.",
  isVerified: true,
};

export const MOCK_TQN_CATEGORIES: TqnCategory[] = [
  { id: "DAILY", name: "Dzikir Harian", scheduleCycle: "daily", sortOrder: 1 },
  { id: "WEEKLY", name: "Dzikir Khataman", scheduleCycle: "weekly", sortOrder: 2 },
  {
    id: "MONTHLY",
    name: "Manaqib Tuan Syekh Abdul Qadir Jailani",
    scheduleCycle: "monthly",
    sortOrder: 3,
  },
];

/**
 * Structural Stage 2B preview items only.
 * Official Pondok Pesantren Suryalaya texts are entered and published via /admin.
 */
export const MOCK_TQN_ITEMS: TqnContentItem[] = [
  {
    id: "tqn-daily-slot-1",
    categoryId: "DAILY",
    referenceSourceId: "src-suryalaya-01",
    stepOrder: 1,
    title: "Rangkaian Pembuka Dzikir Harian (Slot Naskah Resmi)",
    textArabic: "لَا إِلٰهَ إِلَّا اللّٰهُ",
    transliterationId: "Lâ ilâha illallâh (menunggu input naskah lengkap PP Suryalaya via /admin).",
    translationId:
      "Slot pratinjau struktur Dzikir Harian TQN PP Suryalaya. Silakan lengkapi urutan dan bacaan resmi melalui halaman /admin.",
    defaultRepeatCount: 165,
    isTemplatePlaceholder: true,
    status: "published",
  },
  {
    id: "tqn-weekly-slot-1",
    categoryId: "WEEKLY",
    referenceSourceId: "src-suryalaya-01",
    stepOrder: 1,
    title: "Susunan Dzikir Khataman Mingguan (Slot Naskah Resmi)",
    textArabic: "اَسْتَغْفِرُ اللّٰهَ الْعَظِيْمَ",
    transliterationId: "Astaghfirullâhal-'azhîm (menunggu input susunan resmi Khataman via /admin).",
    translationId:
      "Slot pratinjau struktur Dzikir Khataman TQN PP Suryalaya. Seluruh urutan doa dan shalawat diisi resmi oleh pengelola di /admin.",
    defaultRepeatCount: 100,
    isTemplatePlaceholder: true,
    status: "published",
  },
  {
    id: "tqn-monthly-slot-1",
    categoryId: "MONTHLY",
    referenceSourceId: "src-suryalaya-01",
    stepOrder: 1,
    title: "Khidmat Manaqib Tuan Syekh Abdul Qadir Jailani (Slot Naskah Resmi)",
    textArabic: "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ",
    transliterationId: "Bismillâhir-rahmânir-rahîm (menunggu input naskah resmi Manaqib via /admin).",
    translationId:
      "Slot pratinjau struktur Manaqib bulanan Pondok Pesantren Suryalaya. Naskah lengkap dan tanbih diinput lewat /admin.",
    defaultRepeatCount: 33,
    isTemplatePlaceholder: true,
    status: "published",
  },
];
