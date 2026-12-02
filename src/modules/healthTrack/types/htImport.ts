// ==========================================
// modules/healthTrack/types/htImport.ts
// ==========================================
import type { HTDocumentFileType } from "./htDocuments";

// ==========================================
// Типы файлов, которые можно импортировать.
// ==========================================
export type HTImportFileType = HTDocumentFileType;

// ==========================================
// Результат постановки в очередь (новый формат).
// ==========================================
export interface HTEnqueueResult {
  /** ID созданного документа. */
  documentId: number;
  /** Статус: "Queued". */
  status: string;
}

// ==========================================
// Результат успешного импорта (старый формат, для совместимости).
// ==========================================
export interface HTImportResult {
  documentId: number;
  recordsCount: number;
  updatedCount?: number;
  warnings: string[];
}

// ==========================================
// Что мы отправляем на бэк.
// ==========================================
export interface HTImportRequest {
  file: File;
  period: string;
  hospitalCode: string | null;
}

// ==========================================
// Статус импорта в UI.
// ==========================================
export type HTImportStatus =
  | "idle"
  | "uploading"
  | "success"
  | "error";

// ==========================================
// Информация о результате для отображения.
// ==========================================
export interface HTImportDisplayResult {
  status: HTImportStatus;
  documentId?: number;
  fileName?: string;
  fileType?: HTImportFileType;
  recordsCount?: number;
  updatedCount?: number;
  warnings?: string[];
  errorMessage?: string;
}

// ==========================================
// Маппинг: тип файла → URL эндпоинта импорта.
// ==========================================
export const HT_IMPORT_ENDPOINTS: Record<HTImportFileType, string> = {
  GST:  "health-track/import/gst",
  GPT:  "health-track/import/gpt",
  GSM:  "health-track/import/gsm",
  GPM:  "health-track/import/gpm",
  GF:   "health-track/import/gf",
  PF:   "health-track/import/pf",
  DSPN: "health-track/import/dspn",
  PROF: "health-track/import/prof",
};

// ==========================================
// Русские названия для UI.
// ==========================================
export const HT_IMPORT_TYPE_LABELS: Record<HTImportFileType, string> = {
  GST:  "GST — сводный список ЗЛ на ДН",
  GPT:  "GPT — сводный план-график ДН",
  GSM:  "GSM — сведения о ЗЛ на ДН (от МО)",
  GPM:  "GPM — план-график ДН (от МО)",
  GF:   "GF — результаты сверки ГИС ОМС",
  PF:   "PF — списки на диспансеризацию",
  DSPN: "DSPN — сведения о ЗЛ на ДН (от МО/СМО)",
  PROF: "PROF — сведения о диспансеризации (от МО/СМО)",
};

// ==========================================
// Допустимые расширения файлов.
// ==========================================
export const HT_IMPORT_ALLOWED_EXTENSIONS = [".xml", ".zip"];

/** Максимальный размер файла для загрузки (в байтах) = 100 MB. */
export const HT_IMPORT_MAX_FILE_SIZE = 100 * 1024 * 1024;

/** Формат файлов для input accept="..." */
export const HT_IMPORT_ACCEPT_ATTR = ".xml,.zip,application/xml,application/zip";