// ==========================================
// modules/healthTrack/features/import/HTImportForm/HTImportForm.tsx
// ==========================================
import { useCallback, useEffect, useMemo, useState } from "react";
import LinearProgress from "@mui/material/LinearProgress";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";

import Button from "@mui/material/Button";
import { documentButtonSx } from "../../documents/controlsSx";
import { AppInput } from "../../../../../components/ui/AppInput/AppInput";

import { HTFileDropzone } from "../../../ui/HTFileDropzone/HTFileDropzone";
import { HTImportResultCard } from "../../../ui/HTImportResultCard/HTImportResultCard";
import { HTDocumentTypeBadge } from "../../../ui/HTDocumentTypeBadge/HTDocumentTypeBadge";

import { useImportMutation } from "../../../hooks/useImportMutation";
import { useHTNotify } from "../../../hooks/useHTNotify";
import { useQueryClient } from "@tanstack/react-query";
import { HT_DOCUMENTS_QUERY_KEYS } from "../../../hooks/useDocumentsQueries";

import { parseHTFileName } from "../../../utils/htFileNameParser";

import type { HTImportDisplayResult } from "../../../types/htImport";

import styles from "./styles.module.scss";

interface HTImportFormProps {
  onGoToDocument: (documentId: number) => void;
}

export const HTImportForm = ({ onGoToDocument }: HTImportFormProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [period, setPeriod] = useState("");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<HTImportDisplayResult | null>(null);

  const importMutation = useImportMutation();
  const notify = useHTNotify();
  const queryClient = useQueryClient();

  const parseResult = useMemo(() => {
    if (!file) return null;
    return parseHTFileName(file.name);
  }, [file]);

  useEffect(() => {
    if (!parseResult) return;
    if (parseResult.isValid) {
      if (parseResult.period) setPeriod(parseResult.period);
    }
  }, [parseResult]);

  const canSubmit = useMemo(() => {
    if (!file) return false;
    if (!parseResult?.isValid) return false;
    if (!period.trim()) return false;
    if (!/^\d{4}-\d{2}$/.test(period.trim())) return false;
    return true;
  }, [file, parseResult, period]);

  const handleFileChange = useCallback((selected: File | null) => {
    setFile(selected);
    setResult(null);
    setProgress(0);
    if (!selected) {
      setPeriod("");
    }
  }, []);

  const handleDropzoneError = useCallback(
    (message: string) => {
      notify.error(message);
    },
    [notify],
  );

  const handleSubmit = useCallback(() => {
    if (!file || !parseResult?.isValid) return;

    setResult({ status: "uploading" });
    setProgress(0);

    importMutation.mutate(
      {
        fileType: parseResult.fileType!,
        request: {
          file,
          period: period.trim(),
          hospitalCode: null,
        },
        onProgress: setProgress,
      },
      {
        onSuccess: (r) => {
          setResult({
            status: "success",
            documentId: r.documentId,
            fileName: file.name,
            fileType: parseResult.fileType,
          });

          notify.success(
            "Файл принят. Обработка идёт в фоне — следите за статусом в «Документах».",
          );

          // Инвалидируем кэш документов, чтобы новый (Queued) появился в списке
          queryClient.invalidateQueries({
            queryKey: HT_DOCUMENTS_QUERY_KEYS.all,
          });
        },
        onError: (err) => {
          setResult({
            status: "error",
            fileName: file.name,
            errorMessage: "Не удалось отправить файл на сервер",
          });

          notify.errorFrom(err, "Ошибка импорта");
        },
      },
    );
  }, [file, parseResult, period, importMutation, notify, queryClient]);

  const handleReset = useCallback(() => {
    setFile(null);
    setPeriod("");
    setProgress(0);
    setResult(null);
  }, []);

  const isUploading =
    importMutation.isPending && result?.status === "uploading";

  return (
    <section className={styles.formRoot}>
      <header className={styles.header}>
        <h2 className={styles.title}>Импорт файла</h2>
        <p className={styles.subtitle}>
          Загрузите XML или ZIP-архив от МО, СМО или ТФОМС. Тип файла,
          период и код МО определяются автоматически по имени файла.
        </p>
      </header>

      <HTFileDropzone
        file={file}
        onFileChange={handleFileChange}
        onError={handleDropzoneError}
        disabled={isUploading}
      />

      {file && parseResult && !parseResult.isValid && (
        <div className={styles.parseError} role="alert">
          <span>⚠</span>
          <span>{parseResult.errorMessage}</span>
        </div>
      )}

      {file && parseResult?.isValid && (
        <div className={styles.parsedInfo}>
          <div className={styles.parsedItem}>
            <span className={styles.parsedLabel}>Тип файла</span>
            <HTDocumentTypeBadge fileType={parseResult.fileType!} />
          </div>

          {parseResult.period && (
            <div className={styles.parsedItem}>
              <span className={styles.parsedLabel}>Период из имени</span>
              <span className={styles.parsedValue}>{parseResult.period}</span>
            </div>
          )}

          {parseResult.sender && (
            <div className={styles.parsedItem}>
              <span className={styles.parsedLabel}>Отправитель</span>
              <span className={styles.parsedValue}>
                {parseResult.sender === "MO"
                  ? "Медицинская организация"
                  : parseResult.sender === "SMO"
                    ? "Страховая организация"
                    : parseResult.sender === "TFOMS"
                      ? "ТФОМС"
                      : "Неизвестно"}
              </span>
            </div>
          )}
        </div>
      )}

      {file && parseResult?.isValid && (
        <div className={styles.fieldsRow}>
          <AppInput
            label="Период (ГГГГ-ММ)"
            variant="md"
            placeholder="2026-09"
            value={period}
            onChange={(e) => setPeriod(e.currentTarget.value)}
            disabled={isUploading}
          />
        </div>
      )}

      {isUploading && (
        <div className={styles.progressBlock} role="status" aria-live="polite">
          <LinearProgress
            variant={
              progress > 0 && progress < 100
                ? "determinate"
                : "indeterminate"
            }
            aria-label="Загрузка файла"
            value={progress}
            sx={{
              height: 6,
              borderRadius: "var(--radius-l)",
              backgroundColor: "var(--gray-200)",
              "& .MuiLinearProgress-bar": {
                backgroundColor: "var(--mt-healthtrack-accent)",
              },
            }}
          />
          <span className={styles.progressLabel}>
            {progress === 0
              ? "Загрузка файла…"
              : progress < 100
                ? `Загрузка… ${progress}%`
                : "Обработка на сервере…"}
          </span>
        </div>
      )}

      {file && parseResult?.isValid && !result && (
        <div className={styles.actions}>
          <Button
            sx={documentButtonSx}
            variant="contained"
            size="small"
            startIcon={<CloudUploadIcon sx={{ fontSize: 18 }} />}
            onClick={handleSubmit}
            disabled={!canSubmit || isUploading}
          >
            Загрузить
          </Button>
        </div>
      )}

      {result && result.status !== "uploading" && (
        <HTImportResultCard
          result={result}
          onGoToDocument={onGoToDocument}
          onRetry={handleReset}
        />
      )}
    </section>
  );
};