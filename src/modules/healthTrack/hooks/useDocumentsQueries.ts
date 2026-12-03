// ==========================================
// modules/healthTrack/hooks/useDocumentsQueries.ts
// ==========================================
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { htDocumentsService } from "../api/htDocumentsService";

import type {
  HTCheckDocumentResultItem,
  HTCheckDocumentsBatchResult,
  HTDocumentDetails,
  HTDocumentAuditItem,
  HTDocumentsPagedResult,
  HTDocumentsQueryParams,
  HTDocumentsSummary,
} from "../types/htDocuments";

// ==========================================
// Ключи кэша.
// ==========================================
export const HT_DOCUMENTS_QUERY_KEYS = {
  all: ["ht", "documents"] as const,

  list: (params: HTDocumentsQueryParams) =>
    ["ht", "documents", "list", params] as const,

  details: (id: number) =>
    ["ht", "documents", "details", id] as const,

  audit: (id: number) =>
    ["ht", "documents", "audit", id] as const,

  summary: () => ["ht", "documents", "summary"] as const,
};

// ==========================================
// QUERY: список документов (с polling для очереди).
// ==========================================
export const useDocumentsQuery = (params: HTDocumentsQueryParams) => {
  return useQuery<HTDocumentsPagedResult, Error>({
    queryKey: HT_DOCUMENTS_QUERY_KEYS.list(params),
    queryFn: () => htDocumentsService.getDocuments(params),
    placeholderData: (previousData) => previousData,
    staleTime: 30_000,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (!data) return false;
      const hasPending = data.items.some(d => d.status === "Queued" || d.status === "Checking");
      if (!hasPending) return false;
      // Останавливаемся, если запросов было больше 20 (защита от вечного поллинга)
      return query.state.dataUpdateCount > 20 ? false : 3000;
    },
  });
};

// ==========================================
// QUERY: сводные метрики.
// ==========================================
export const useDocumentsSummaryQuery = () => {
  return useQuery<HTDocumentsSummary, Error>({
    queryKey: HT_DOCUMENTS_QUERY_KEYS.summary(),
    queryFn: () => htDocumentsService.getSummary(),
    staleTime: 30_000,
    refetchInterval: (query) => {
      // Тоже опрашиваем, если есть pending-документы
      const data = query.state.data;
      if (!data) return false;
      const totalPending =
        data.byStatus.uploaded +
        data.byStatus.checking +
        data.byStatus.queued;
      return totalPending > 0 ? 5000 : false;
    },
  });
};

// ==========================================
// QUERY: детали одного документа.
// ==========================================
export const useDocumentDetailsQuery = (id: number | null) => {
  return useQuery<HTDocumentDetails, Error>({
    queryKey: HT_DOCUMENTS_QUERY_KEYS.details(id ?? 0),
    queryFn: () => htDocumentsService.getDocumentById(id!),
    enabled: id !== null,
    staleTime: 60_000,
  });
};

export const useDocumentAuditQuery = (id: number | null) => {
  return useQuery<HTDocumentAuditItem[], Error>({
    queryKey: HT_DOCUMENTS_QUERY_KEYS.audit(id ?? 0),
    queryFn: () => htDocumentsService.getDocumentAudit(id!),
    enabled: id !== null,
    staleTime: 30_000,
  });
};

// ==========================================
// MUTATION: одиночная проверка.
// ==========================================
export const useCheckDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<HTCheckDocumentResultItem, Error, number>({
    mutationFn: (documentId: number) =>
      htDocumentsService.checkDocument(documentId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: HT_DOCUMENTS_QUERY_KEYS.all,
      });
    },
  });
};

// ==========================================
// MUTATION: массовая проверка.
// ==========================================
export const useCheckDocumentsBatchMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<HTCheckDocumentsBatchResult, Error, number[]>({
    mutationFn: (documentIds: number[]) =>
      htDocumentsService.checkDocumentsBatch(documentIds),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: HT_DOCUMENTS_QUERY_KEYS.all,
      });
    },
  });
};

// ==========================================
// MUTATION: удаление документа.
// ==========================================
export const useDeleteDocumentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: (documentId: number) =>
      htDocumentsService.deleteDocument(documentId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: HT_DOCUMENTS_QUERY_KEYS.all,
      });
    },
  });
};

export const useEnrichDocumentsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<any, Error, number[]>({
    mutationFn: (documentIds: number[]) =>
      htDocumentsService.enrichDocumentsBatch(documentIds),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: HT_DOCUMENTS_QUERY_KEYS.all,
      });
    },
  });
};