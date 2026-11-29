import { isAxiosError } from "axios";
import apiClient from "../../../../../shared/api/client/apiClient";
import { getApiError } from "../../../../../shared/helpers/getApiError";
import { getDownloadFileName, saveBlobFile } from "../../../../../shared/helpers/saveBlobFile";
import type { MedicalRegisterType } from "../../../../../shared/types/TargetDbType";
import type { AppliedFilters } from "../model/types/AppliedFilters";

const endpoint = "settlements/medical-register/export/completed-cases";
const excelMimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export interface CompletedCasesExportColumn {
  key: string;
  header: string;
  group: string;
}

interface CompletedCasesExportInput {
  registerType: MedicalRegisterType;
  appliedFilters: AppliedFilters;
  columns: string[];
}

export const getCompletedCasesExportColumns = async (
  signal: AbortSignal,
): Promise<CompletedCasesExportColumn[]> => {
  const response = await apiClient.get<CompletedCasesExportColumn[]>(
    `${endpoint}/columns`,
    { signal },
  );
  if (!Array.isArray(response.data)) {
    throw new Error("Сервер вернул некорректный список колонок.");
  }
  return response.data;
};

const toNumericCodes = (codes: string[], min: number, max: number): number[] =>
  codes.map((code) => {
    const value = Number(code);
    if (!/^-?[0-9]+$/.test(code) || !Number.isInteger(value) || value < min || value > max) {
      throw new Error("В применённых фильтрах есть некорректный числовой код.");
    }
    return value;
  });

const byteCodes = (codes: string[]) => toNumericCodes(codes, 0, 255);
const intCodes = (codes: string[]) => toNumericCodes(codes, -2_147_483_648, 2_147_483_647);

// The export DTO uses numeric codes in lists backed by string-valued selectors.
const toExportFilters = (filters: AppliedFilters) => {
  const { completedCaseDetails } = filters.medicalCaseDetails;
  const { oncologyCase, oncologyService } = filters.oncology;
  const { basePrescription } = filters.prescription;

  return {
    ...filters,
    medicalCaseDetails: {
      ...filters.medicalCaseDetails,
      completedCaseDetails: {
        ...completedCaseDetails,
        screeningResults: intCodes(completedCaseDetails.screeningResults),
      },
    },
    oncology: {
      ...filters.oncology,
      oncologyCase: {
        ...oncologyCase,
        referralReasons: byteCodes(oncologyCase.referralReasons),
      },
      oncologyService: {
        serviceTypes: byteCodes(oncologyService.serviceTypes),
        surgicalTreatmentTypes: byteCodes(oncologyService.surgicalTreatmentTypes),
        drugTherapyLines: byteCodes(oncologyService.drugTherapyLines),
        drugTherapyCycles: byteCodes(oncologyService.drugTherapyCycles),
        radioTherapyTypes: byteCodes(oncologyService.radioTherapyTypes),
      },
    },
    prescription: {
      ...filters.prescription,
      basePrescription: {
        ...basePrescription,
        diagnosticMethods: byteCodes(basePrescription.diagnosticMethods),
        prescriptionTypes: byteCodes(basePrescription.prescriptionTypes),
      },
    },
    sanction: {
      ...filters.sanction,
      refusalReasons: intCodes(filters.sanction.refusalReasons),
    },
  };
};

const readErrorBlob = async (blob: Blob): Promise<unknown> => {
  const content = await blob.text().catch(() => "");
  try {
    return JSON.parse(content);
  } catch {
    return content.trim() || undefined;
  }
};

export const exportCompletedCases = async ({
  registerType,
  appliedFilters,
  columns,
}: CompletedCasesExportInput): Promise<void> => {
  try {
    const response = await apiClient.post<Blob>(
      endpoint,
      { registerType, appliedFilters: toExportFilters(appliedFilters), columns },
      { responseType: "blob" },
    );
    const blob = response.data;
    if (
      !(blob instanceof Blob) ||
      !blob.size ||
      blob.type.split(";")[0].trim().toLowerCase() !== excelMimeType
    ) {
      throw new Error("Сервер вернул ответ вместо файла Excel.");
    }

    const disposition = response.headers["content-disposition"];
    const name = getDownloadFileName(typeof disposition === "string" ? disposition : undefined);
    saveBlobFile(blob, name ?? "MedView_completed_cases.xlsx");
  } catch (error) {
    if (!isAxiosError(error)) throw error;
    if (error.response?.data instanceof Blob) {
      error.response.data = await readErrorBlob(error.response.data);
    }
    throw new Error(getApiError(error, "Не удалось сформировать файл Excel.").message);
  }
};
