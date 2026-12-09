import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  createDailyDua,
  createMaulidSection,
  createReferenceSource,
  createSunnahGuide,
  createTqnContent,
  fetchAdminMe,
  fetchAdminRevisions,
  fetchAdminSources,
  fetchDailyDuas,
  fetchMaulidSections,
  fetchSunnahPrayers,
  fetchSurahDetail,
  fetchSurahs,
  fetchTqnCategories,
  fetchTqnContents,
  loginAdmin,
  logoutAdmin,
  searchQuranAyahs,
} from "./client";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: (failureCount, err) =>
        !(err instanceof ApiError && err.status < 500) && failureCount < 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function useSurahsQuery() {
  return useQuery({
    queryKey: ["quran", "surahs"],
    queryFn: fetchSurahs,
  });
}

export function useSurahDetailQuery(surahId: number) {
  return useQuery({
    queryKey: ["quran", "surah", surahId],
    queryFn: () => fetchSurahDetail(surahId),
    enabled: surahId >= 1 && surahId <= 114,
  });
}

export function useQuranSearchQuery(queryText: string, enabled: boolean) {
  const trimmed = queryText.trim();
  return useQuery({
    queryKey: ["quran", "search", trimmed],
    queryFn: () => searchQuranAyahs(trimmed),
    enabled: enabled && trimmed.length >= 2,
  });
}

export function useDuasQuery(category?: string, queryText?: string) {
  return useQuery({
    queryKey: ["duas", category ?? "Semua", queryText?.trim() ?? ""],
    queryFn: () => fetchDailyDuas(category, queryText),
  });
}

export function useTqnCategoriesQuery() {
  return useQuery({
    queryKey: ["tqn", "categories"],
    queryFn: fetchTqnCategories,
  });
}

export function useTqnContentsQuery(category?: string) {
  return useQuery({
    queryKey: ["tqn", "contents", category ?? "all"],
    queryFn: () => fetchTqnContents(category),
  });
}

export function useMaulidSectionsQuery() {
  return useQuery({
    queryKey: ["maulid", "sections"],
    queryFn: fetchMaulidSections,
  });
}

export function useSunnahPrayersQuery() {
  return useQuery({
    queryKey: ["sunnah", "prayers"],
    queryFn: fetchSunnahPrayers,
  });
}

export function useAdminMeQuery() {
  return useQuery({
    queryKey: ["admin", "me"],
    queryFn: fetchAdminMe,
    retry: false,
  });
}

export function useAdminSourcesQuery(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "sources"],
    queryFn: fetchAdminSources,
    enabled,
  });
}

export function useAdminRevisionsQuery(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "revisions"],
    queryFn: fetchAdminRevisions,
    enabled,
  });
}

export function useAdminLoginMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: loginAdmin,
    onSuccess: (admin) => {
      qc.setQueryData(["admin", "me"], admin);
      void qc.invalidateQueries({ queryKey: ["admin", "sources"] });
      void qc.invalidateQueries({ queryKey: ["admin", "revisions"] });
    },
  });
}

export function useAdminLogoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: logoutAdmin,
    onSuccess: () => {
      qc.setQueryData(["admin", "me"], null);
      qc.removeQueries({ queryKey: ["admin", "sources"] });
      qc.removeQueries({ queryKey: ["admin", "revisions"] });
    },
  });
}

export function useCreateSourceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createReferenceSource,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "sources"] });
      void qc.invalidateQueries({ queryKey: ["admin", "revisions"] });
    },
  });
}

export function useCreateTqnMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTqnContent,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["tqn", "contents"] });
      void qc.invalidateQueries({ queryKey: ["admin", "revisions"] });
    },
  });
}

export function useCreateSunnahMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createSunnahGuide,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["sunnah", "prayers"] });
      void qc.invalidateQueries({ queryKey: ["admin", "revisions"] });
    },
  });
}

export function useCreateMaulidMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMaulidSection,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["maulid", "sections"] });
      void qc.invalidateQueries({ queryKey: ["admin", "revisions"] });
    },
  });
}

export function useCreateDuaMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createDailyDua,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["duas"] });
      void qc.invalidateQueries({ queryKey: ["admin", "revisions"] });
    },
  });
}
