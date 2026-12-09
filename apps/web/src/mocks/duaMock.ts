import type { DailyDua } from "../core/types";

export const MOCK_DAILY_DUAS: DailyDua[] = [
  {
    id: "dua-sebelum-tidur",
    referenceSourceId: "src-kemenag-01",
    category: "Pagi & Petang",
    sortOrder: 1,
    title: "Doa Sebelum Tidur",
    textArabic: "بِاسْمِكَ اللّٰهُمَّ اَحْيَا وَاَمُوْتُ",
    transliterationId: "Bismikallâhumma ahyâ wa amût.",
    translationId: "Dengan nama-Mu ya Allah, aku hidup dan dengan nama-Mu aku mati.",
    benefitNote: "HR. Imam Bukhari",
    status: "published",
  },
  {
    id: "dua-bangun-tidur",
    referenceSourceId: "src-kemenag-01",
    category: "Pagi & Petang",
    sortOrder: 2,
    title: "Doa Bangun Tidur",
    textArabic:
      "اَلْحَمْدُ لِلّٰهِ الَّذِيْ اَحْيَانَا بَعْدَ مَا اَمَاتَنَا وَاِلَيْهِ النُّشُوْرُ",
    transliterationId:
      "Alhamdulillâhilladzî ahyânâ ba'da mâ amâtanâ wa ilaihin-nusyûr.",
    translationId:
      "Segala puji bagi Allah yang telah menghidupkan kami setelah mematikan kami, dan hanya kepada-Nya kami kembali.",
    benefitNote: "HR. Imam Bukhari",
    status: "published",
  },
  {
    id: "dua-masuk-masjid",
    referenceSourceId: "src-kemenag-01",
    category: "Masjid",
    sortOrder: 3,
    title: "Doa Masuk Masjid",
    textArabic: "اَللّٰهُمَّ افْتَحْ لِيْ اَبْوَابَ رَحْمَتِكَ",
    transliterationId: "Allâhummaftahlî abwâba rahmatik.",
    translationId: "Ya Allah, bukakanlah bagiku pintu-pintu rahmat-Mu.",
    benefitNote: "HR. Imam Muslim",
    status: "published",
  },
  {
    id: "dua-keluar-masjid",
    referenceSourceId: "src-kemenag-01",
    category: "Masjid",
    sortOrder: 4,
    title: "Doa Keluar Masjid",
    textArabic: "اَللّٰهُمَّ اِنِّيْ اَسْأَلُكَ مِنْ فَضْلِكَ",
    transliterationId: "Allâhumma innî as-aluka min fadllik.",
    translationId: "Ya Allah, sesungguhnya aku memohon kepada-Mu sebagian dari karunia-Mu.",
    benefitNote: "HR. Imam Muslim",
    status: "published",
  },
  {
    id: "dua-kebaikan-dunia-akhirat",
    referenceSourceId: "src-kemenag-01",
    category: "Harian",
    sortOrder: 5,
    title: "Doa Kebaikan Dunia dan Akhirat",
    textArabic:
      "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    transliterationId:
      "Rabbanâ âtinâ fid-dunyâ hasanatan wa fil-âkhirati hasanatan wa qinâ 'adzâban-nâr.",
    translationId:
      "Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka.",
    benefitNote: "QS. Al-Baqarah: 201",
    status: "published",
  },
];
