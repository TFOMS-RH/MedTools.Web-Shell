// ==========================================
// modules/healthTrack/ui/HTImportResultCard/HTImportResultCard.tsx
// ==========================================
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutlineOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import RefreshIcon from "@mui/icons-material/Refresh";
import ScheduleIcon from "@mui/icons-material/Schedule";

import Button from "@mui/material/Button";
import { documentButtonSx } from "../../features/documents/controlsSx";

import type { HTImportDisplayResult } from "../../types/htImport";
import { HT_FILE_TYPE_LABELS } from "../../types/htDocuments";

import styles from "./styles.module.scss";

// ==========================================
// Пропсы.
// ==========================================
interface HTImportResultCardProps {
  result: HTImportDisplayResult;
  onGoToDocument: (documentId: number) => void;
  onRetry: () => void;
}

/**
 * Карточка результата импорта.
 * Показывает успех (в очереди) или ошибку операции.
 */
export const HTImportResultCard = ({
  result,
  onGoToDocument,
  onRetry,
}: HTImportResultCardProps) => {
  const rootClassName = [
    styles.card,
    result.status === "success" ? styles.success : "",
    result.status === "error" ? styles.error : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className={rootClassName}
      role={result.status === "error" ? "alert" : "status"}
    >
      {/* Заголовок */}
      <header className={styles.header}>
        <div className={styles.headerIcon}>
          {result.status === "success" ? (
            <CheckCircleIcon sx={{ fontSize: 32 }} />
          ) : (
            <ErrorOutlineIcon sx={{ fontSize: 32 }} />
          )}
        </div>

        <div className={styles.headerText}>
          <h3 className={styles.title}>
            {result.status === "success"
              ? "Файл принят"
              : "Ошибка импорта"}
          </h3>
          {result.fileName && (
            <p className={styles.fileName}>{result.fileName}</p>
          )}
        </div>
      </header>

      {/* Успех — в очереди */}
      {result.status === "success" && (
        <>
          <div className={styles.queueBlock}>
            <ScheduleIcon sx={{ fontSize: 20, color: "#996600" }} />
            <span>
              Обработка идёт в фоне. Отслеживайте статус в разделе
              «Документы» — он обновится автоматически.
            </span>
          </div>

          <div className={styles.statsBlock}>
            {result.fileType && (
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Тип</span>
                <span className={styles.statValue}>
                  {HT_FILE_TYPE_LABELS[result.fileType]}
                </span>
              </div>
            )}

            {result.documentId !== undefined && (
              <div className={styles.statItem}>
                <span className={styles.statLabel}>ID документа</span>
                <span className={styles.statValue}>
                  #{result.documentId}
                </span>
              </div>
            )}
          </div>

          <div className={styles.actions}>
            {result.documentId !== undefined && (
              <Button
                sx={documentButtonSx}
                variant="contained"
                size="small"
                onClick={() => onGoToDocument(result.documentId!)}
              >
                Перейти к документу
                <ChevronRightIcon
                  sx={{ fontSize: 18, color: "var(--white)" }}
                />
              </Button>
            )}

            <Button
              sx={documentButtonSx}
              variant="outlined"
              size="small"
              onClick={onRetry}
            >
              <RefreshIcon sx={{ fontSize: 18 }} />
              Загрузить ещё
            </Button>
          </div>
        </>
      )}

      {/* Ошибка */}
      {result.status === "error" && (
        <>
          <div className={styles.errorBlock}>
            <p className={styles.errorMessage}>
              {result.errorMessage ??
                "Произошла ошибка при импорте файла"}
            </p>
          </div>

          <div className={styles.actions}>
            <Button
              sx={documentButtonSx}
              variant="contained"
              size="small"
              onClick={onRetry}
            >
              <RefreshIcon sx={{ fontSize: 18, color: "var(--white)" }} />
              Попробовать снова
            </Button>
          </div>
        </>
      )}
    </section>
  );
};