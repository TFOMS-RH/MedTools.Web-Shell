// ==========================================
// modules/healthTrack/api/htImportService.ts
// ==========================================
import apiClient from "../../../shared/api/client/apiClient";
import {
  HT_IMPORT_ENDPOINTS,
  type HTImportFileType,
  type HTImportRequest,
  type HTEnqueueResult,
} from "../types/htImport";

export type HTUploadProgressCallback = (percent: number) => void;

export const htImportService = {
  /**
   * Загрузить файл на бэк (постановка в очередь).
   *
   * Бэк мгновенно возвращает { documentId, status: "Queued" },
   * а обработка (парсинг + вставка) идёт в фоне.
   */
  importFile: async (
    fileType: HTImportFileType,
    request: HTImportRequest,
    onProgress?: HTUploadProgressCallback,
  ): Promise<HTEnqueueResult> => {
    const formData = new FormData();
    formData.append("file", request.file);
    formData.append("period", request.period);
    if (request.hospitalCode) {
      formData.append("hospitalCode", request.hospitalCode);
    }

    const endpoint = HT_IMPORT_ENDPOINTS[fileType];
    if (!endpoint) {
      throw new Error(`Неизвестный тип файла для импорта: ${fileType}`);
    }

    const response = await apiClient.post<HTEnqueueResult>(endpoint, formData, {
      headers: {
        "Content-Type": undefined,
      },
      timeout: 20 * 60 * 1000,
      onUploadProgress: (progressEvent) => {
        if (!onProgress || !progressEvent.total) return;
        const percent = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total,
        );
        onProgress(percent);
      },
    });

    return response.data;
  },
};