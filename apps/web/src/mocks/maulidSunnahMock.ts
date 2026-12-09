import type { MaulidSection, SunnahPrayerGuide } from "../core/types";

export const MOCK_MAULID_SECTIONS: MaulidSection[] = [
  {
    id: "maulid-slot-1",
    referenceSourceId: "src-maulid-01",
    bookName: "Maulid Nabi Muhammad S.A.W.",
    sectionOrder: 1,
    title: "Sholawat Pembuka & Mahalul Qiyam (Slot Naskah Terverifikasi)",
    textArabic: "يَا نَبِي سَلَامٌ عَلَيْكَ • يَا رَسُولُ سَلَامٌ عَلَيْكَ",
    transliterationId:
      "Yâ Nabî salâmun 'alaika, yâ Rasûlu salâmun 'alaika (menunggu naskah lengkap via /admin).",
    translationId:
      "Slot pratinjau bacaan Maulid Nabi Muhammad S.A.W. Bagian lengkap bait dan terjemahan diinput dan diterbitkan lewat /admin.",
    isTemplatePlaceholder: true,
    status: "published",
  },
];

/**
 * Structural Stage 2B preview items only.
 * Official Abah Anom / Pondok Pesantren Suryalaya texts are entered via /admin.
 */
export const MOCK_SUNNAH_PRAYERS: SunnahPrayerGuide[] = [
  {
    id: "sunnah-abah-anom-slot-1",
    referenceSourceId: "src-suryalaya-01",
    sortOrder: 1,
    prayerName: "Panduan Sholat Sunnah (Bimbingan Abah Anom)",
    rakaatCount: 2,
    recommendedTime: "Sesuai maklumat & jadwal Pondok Pesantren Suryalaya",
    niatArabic: "اُصَلِّيْ سُنَّةً رَكْعَتَيْنِ لِلّٰهِ تَعَالٰى",
    niatLatin: "Ushallî sunnatan rak'ataini lillâhi ta'âlâ (slot lafaz niat resmi via /admin).",
    niatTranslationId:
      "Slot pratinjau panduan Sholat Sunnah bimbingan Syekh Ahmad Shohibul Wafa Tajul Arifin (Abah Anom). Rincian niat, bacaan surah, dan tata cara lengkap diisi resmi lewat /admin.",
    procedureSteps: [
      "Pastikan rujukan sumber tercatat resmi dari Pondok Pesantren Suryalaya.",
      "Masukkan daftar sholat sunnah, jumlah rakaat, waktu anjuran, dan tata cara melalui Panel Admin (/admin).",
    ],
    isTemplatePlaceholder: true,
    status: "published",
  },
];
