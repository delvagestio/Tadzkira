import { Capacitor } from "@capacitor/core";
import type {
  AdminMe,
  AuthorityCode,
  ContentRevision,
  DailyDua,
  MaulidSection,
  QuranAyah,
  QuranSurah,
  ReferenceSource,
  SunnahPrayerGuide,
  TajweedRule,
  TajweedSpan,
  TqnCategory,
  TqnContentItem,
} from "../core/types";
import { getOfflineSnapshot, saveOfflineSnapshot } from "../core/webDb";
import type { components } from "./schema";

type Schemas = components["schemas"];

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export function getApiConnectionInfo(): {
  apiBase: string;
  isNativeWithoutApi: boolean;
} {
  const isNativeWithoutApi = Capacitor.isNativePlatform() && API_BASE.length === 0;
  return {
    apiBase: API_BASE,
    isNativeWithoutApi,
  };
}

const VALID_TAJWEED_RULES = new Set<TajweedRule>([
  "ghunnah",
  "ikhfa",
  "iqlab",
  "qalqalah",
  "mad",
  "silent",
]);

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  if (getApiConnectionInfo().isNativeWithoutApi) {
    throw new ApiError(
      503,
      "Alamat server API Tadzkira belum dikonfigurasi pada paket APK ini. Hubungkan APK ke server homeserver Tadzkira saat proses build atau gunakan konten yang sudah tersimpan offline."
    );
  }
  const url = `${API_BASE}${path}`;
  const headers = new Headers(init?.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (typeof init?.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });

  if (!response.ok) {
    let errorMessage = `Permintaan gagal dengan kode HTTP ${response.status}.`;
    try {
      const parsed = (await response.json()) as Partial<Schemas["ErrorBody"]>;
      if (typeof parsed.error === "string" && parsed.error.trim().length > 0) {
        errorMessage = parsed.error.trim();
      }
    } catch {
      // Preserve generic sanitized error when body is non-JSON.
    }
    throw new ApiError(response.status, errorMessage);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function fetchWithOfflineCache<T>(
  cacheKey: string,
  fetcher: () => Promise<T>
): Promise<T> {
  try {
    const fresh = await fetcher();
    await saveOfflineSnapshot(cacheKey, fresh).catch(() => undefined);
    return fresh;
  } catch (err) {
    if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
      throw err;
    }
    const cached = await getOfflineSnapshot<T>(cacheKey);
    if (cached !== null) {
      return cached;
    }
    throw err;
  }
}

function normalizeAuthority(value: string): AuthorityCode {
  if (value === "PP_SURYALAYA" || value === "KEMENAG_RI" || value === "OFFICIAL_VERIFIED") {
    return value;
  }
  return "OFFICIAL_VERIFIED";
}

function parseTajweedSpans(raw: unknown): TajweedSpan[] {
  if (!Array.isArray(raw)) return [];
  const valid: TajweedSpan[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.start === "number" &&
      typeof candidate.end === "number" &&
      typeof candidate.rule === "string" &&
      VALID_TAJWEED_RULES.has(candidate.rule as TajweedRule)
    ) {
      valid.push({
        start: candidate.start,
        end: candidate.end,
        rule: candidate.rule as TajweedRule,
      });
    }
  }
  return valid;
}

export function mapSurah(dto: Schemas["QuranSurahDto"]): QuranSurah {
  return {
    id: dto.id,
    nameArabic: dto.name_arabic,
    nameLatin: dto.name_latin,
    nameTranslationId: dto.name_translation_id,
    revelationPlace: dto.revelation_place === "Madaniyah" ? "Madaniyah" : "Makkiyah",
    totalAyahs: dto.total_ayahs,
  };
}

export function mapAyah(dto: Schemas["QuranAyahDto"]): QuranAyah {
  return {
    id: dto.id,
    surahId: dto.surah_id,
    ayahNumber: dto.ayah_number,
    textArabic: dto.text_arabic,
    tajweedSpans: parseTajweedSpans(dto.tajweed_spans),
    transliterationId: dto.transliteration_id,
    translationId: dto.translation_id,
    audioUrl: dto.audio_url ?? null,
  };
}

export function mapDua(dto: Schemas["DailyDuaDto"]): DailyDua {
  return {
    id: dto.id,
    referenceSourceId: dto.reference_source_id,
    category: dto.category,
    sortOrder: dto.sort_order,
    title: dto.title,
    textArabic: dto.text_arabic,
    transliterationId: dto.transliteration_id,
    translationId: dto.translation_id,
    benefitNote: dto.benefit_note ?? undefined,
    status: dto.status === "draft" ? "draft" : "published",
  };
}

export function mapTqnCategory(dto: Schemas["TqnCategoryDto"]): TqnCategory {
  const id =
    dto.id === "WEEKLY" || dto.id === "MONTHLY" ? dto.id : "DAILY";
  const scheduleCycle =
    dto.schedule_cycle === "weekly" || dto.schedule_cycle === "monthly"
      ? dto.schedule_cycle
      : "daily";
  return {
    id,
    name: dto.name,
    scheduleCycle,
    sortOrder: dto.sort_order,
  };
}

export function mapTqnContent(dto: Schemas["TqnContentDto"]): TqnContentItem {
  const categoryId =
    dto.category_id === "WEEKLY" || dto.category_id === "MONTHLY"
      ? dto.category_id
      : "DAILY";
  return {
    id: dto.id,
    categoryId,
    referenceSourceId: dto.reference_source_id,
    authorityCode: normalizeAuthority(dto.authority_code),
    citationDetails: dto.citation_details,
    stepOrder: dto.step_order,
    title: dto.title,
    textArabic: dto.text_arabic,
    transliterationId: dto.transliteration_id,
    translationId: dto.translation_id,
    defaultRepeatCount: dto.default_repeat_count,
    status: dto.status === "draft" ? "draft" : "published",
  };
}

export function mapMaulidSection(dto: Schemas["MaulidSectionDto"]): MaulidSection {
  return {
    id: dto.id,
    referenceSourceId: dto.reference_source_id,
    bookName: dto.book_name,
    sectionOrder: dto.section_order,
    title: dto.title,
    textArabic: dto.text_arabic,
    transliterationId: dto.transliteration_id,
    translationId: dto.translation_id,
    status: dto.status === "draft" ? "draft" : "published",
  };
}

export function mapSunnahGuide(dto: Schemas["SunnahPrayerGuideDto"]): SunnahPrayerGuide {
  const procedureSteps = Array.isArray(dto.procedure_steps)
    ? dto.procedure_steps.filter((s): s is string => typeof s === "string")
    : [];
  return {
    id: dto.id,
    referenceSourceId: dto.reference_source_id,
    authorityCode: normalizeAuthority(dto.authority_code),
    citationDetails: dto.citation_details,
    sortOrder: dto.sort_order,
    prayerName: dto.prayer_name,
    rakaatCount: dto.rakaat_count,
    recommendedTime: dto.recommended_time,
    niatArabic: dto.niat_arabic,
    niatLatin: dto.niat_latin,
    niatTranslationId: dto.niat_translation_id,
    procedureSteps,
    status: dto.status === "draft" ? "draft" : "published",
  };
}

export function mapReferenceSource(dto: Schemas["ReferenceSourceDto"]): ReferenceSource {
  return {
    id: dto.id,
    authorityCode: normalizeAuthority(dto.authority_code),
    title: dto.title,
    authorOrMursyid: dto.author_or_mursyid,
    citationDetails: dto.citation_details,
    verificationNote: dto.verification_note,
    isVerified: dto.is_verified,
  };
}

export function mapContentRevision(dto: Schemas["ContentRevisionDto"]): ContentRevision {
  const entityType =
    dto.entity_type === "reference_source" ||
    dto.entity_type === "tqn" ||
    dto.entity_type === "maulid" ||
    dto.entity_type === "sunnah" ||
    dto.entity_type === "dua"
      ? dto.entity_type
      : "tqn";
  const action =
    dto.action === "create" || dto.action === "update" || dto.action === "publish"
      ? dto.action
      : "update";
  return {
    id: dto.id,
    entityType,
    entityId: dto.entity_id,
    action,
    summary: dto.summary,
    createdAt: dto.created_at,
  };
}

export function mapAdminMe(dto: Schemas["AdminMeResponse"]): AdminMe {
  return {
    id: dto.id,
    email: dto.email,
    displayName: dto.display_name,
  };
}

export async function fetchSurahs(): Promise<QuranSurah[]> {
  return fetchWithOfflineCache("api:quran:surahs", async () => {
    const dtos = await apiFetch<Schemas["QuranSurahDto"][]>("/api/v1/quran/surahs");
    return dtos.map(mapSurah);
  });
}

export async function fetchSurahDetail(
  surahId: number
): Promise<{ surah: QuranSurah; ayahs: QuranAyah[] }> {
  return fetchWithOfflineCache(`quran:surah:${surahId}`, async () => {
    const res = await apiFetch<Schemas["SurahDetailResponse"]>(
      `/api/v1/quran/surahs/${surahId}`
    );
    return {
      surah: mapSurah(res.surah),
      ayahs: res.ayahs.map(mapAyah),
    };
  });
}

export async function searchQuranAyahs(q: string): Promise<QuranAyah[]> {
  const params = new URLSearchParams({ q: q.trim(), limit: "30" });
  const dtos = await apiFetch<Schemas["QuranAyahDto"][]>(
    `/api/v1/quran/search?${params.toString()}`
  );
  return dtos.map(mapAyah);
}

export async function fetchDailyDuas(category?: string, q?: string): Promise<DailyDua[]> {
  const params = new URLSearchParams();
  if (category && category !== "Semua") params.set("category", category);
  if (q && q.trim()) params.set("q", q.trim());
  const suffix = params.toString() ? `?${params.toString()}` : "";
  const cacheKey = `api:duas:${suffix || "all"}`;
  return fetchWithOfflineCache(cacheKey, async () => {
    const dtos = await apiFetch<Schemas["DailyDuaDto"][]>(`/api/v1/duas${suffix}`);
    return dtos.map(mapDua);
  });
}

export async function fetchTqnCategories(): Promise<TqnCategory[]> {
  return fetchWithOfflineCache("api:tqn:categories", async () => {
    const dtos = await apiFetch<Schemas["TqnCategoryDto"][]>("/api/v1/tqn/categories");
    return dtos.map(mapTqnCategory);
  });
}

export async function fetchTqnContents(category?: string): Promise<TqnContentItem[]> {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  const suffix = params.toString() ? `?${params.toString()}` : "";
  return fetchWithOfflineCache(`api:tqn:contents:${category ?? "all"}`, async () => {
    const dtos = await apiFetch<Schemas["TqnContentDto"][]>(
      `/api/v1/tqn/contents${suffix}`
    );
    return dtos.map(mapTqnContent);
  });
}

export async function fetchMaulidSections(): Promise<MaulidSection[]> {
  return fetchWithOfflineCache("api:maulid:sections", async () => {
    const dtos = await apiFetch<Schemas["MaulidSectionDto"][]>(
      "/api/v1/maulid/sections"
    );
    return dtos.map(mapMaulidSection);
  });
}

export async function fetchSunnahPrayers(): Promise<SunnahPrayerGuide[]> {
  return fetchWithOfflineCache("api:sunnah:prayers", async () => {
    const dtos = await apiFetch<Schemas["SunnahPrayerGuideDto"][]>(
      "/api/v1/sunnah-prayers"
    );
    return dtos.map(mapSunnahGuide);
  });
}

export async function loginAdmin(payload: Schemas["AdminLoginRequest"]): Promise<AdminMe> {
  const dto = await apiFetch<Schemas["AdminMeResponse"]>("/api/v1/admin/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapAdminMe(dto);
}

export async function logoutAdmin(): Promise<void> {
  await apiFetch<void>("/api/v1/admin/logout", {
    method: "POST",
  });
}

export async function fetchAdminMe(): Promise<AdminMe | null> {
  try {
    const dto = await apiFetch<Schemas["AdminMeResponse"]>("/api/v1/admin/me");
    return mapAdminMe(dto);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

export async function fetchAdminSources(): Promise<ReferenceSource[]> {
  const dtos = await apiFetch<Schemas["ReferenceSourceDto"][]>("/api/v1/admin/sources");
  return dtos.map(mapReferenceSource);
}

export async function fetchAdminRevisions(): Promise<ContentRevision[]> {
  const dtos = await apiFetch<Schemas["ContentRevisionDto"][]>("/api/v1/admin/revisions");
  return dtos.map(mapContentRevision);
}

export async function createReferenceSource(
  payload: Schemas["CreateReferenceSourceRequest"]
): Promise<ReferenceSource> {
  const dto = await apiFetch<Schemas["ReferenceSourceDto"]>("/api/v1/admin/sources", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapReferenceSource(dto);
}

export async function createTqnContent(
  payload: Schemas["UpsertTqnContentRequest"]
): Promise<TqnContentItem> {
  const dto = await apiFetch<Schemas["TqnContentDto"]>("/api/v1/admin/tqn", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapTqnContent(dto);
}

export async function createSunnahGuide(
  payload: Schemas["UpsertSunnahGuideRequest"]
): Promise<SunnahPrayerGuide> {
  const dto = await apiFetch<Schemas["SunnahPrayerGuideDto"]>(
    "/api/v1/admin/sunnah-prayers",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return mapSunnahGuide(dto);
}

export async function createMaulidSection(
  payload: Schemas["UpsertMaulidRequest"]
): Promise<MaulidSection> {
  const dto = await apiFetch<Schemas["MaulidSectionDto"]>("/api/v1/admin/maulid", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapMaulidSection(dto);
}

export async function createDailyDua(
  payload: Schemas["UpsertDuaRequest"]
): Promise<DailyDua> {
  const dto = await apiFetch<Schemas["DailyDuaDto"]>("/api/v1/admin/duas", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapDua(dto);
}
