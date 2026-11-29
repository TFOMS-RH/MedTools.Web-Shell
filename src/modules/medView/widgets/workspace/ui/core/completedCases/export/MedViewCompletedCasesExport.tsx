import { useId, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Button,
  ButtonBase,
  Checkbox,
  CircularProgress,
  Drawer,
  FormControlLabel,
  IconButton,
  TextField,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { useSnackbar } from "notistack";
import { getApiError } from "../../../../../../../../shared/helpers/getApiError";
import { medViewDefaultInputSx } from "../../../../../../../../shared/sxConfigs/medViewDefaultInputSx";
import type { MedicalRegisterType } from "../../../../../../../../shared/types/TargetDbType";
import {
  exportCompletedCases,
  getCompletedCasesExportColumns,
  type CompletedCasesExportColumn,
} from "../../../../api/completedCasesExport";
import type { AppliedFilters } from "../../../../model/types/AppliedFilters";
import styles from "./styles.module.scss";

const groupTitles = new Map([
  ["completed_case", "Законченный случай"],
  ["person", "Персональные данные"],
  ["patient", "Данные пациента"],
  ["medical_case", "Медицинский случай"],
  ["sanction", "Санкции"],
]);

interface MedViewCompletedCasesExportProps {
  appliedFilters: AppliedFilters;
  registerType: MedicalRegisterType;
}

export const MedViewCompletedCasesExport = ({
  appliedFilters,
  registerType,
}: MedViewCompletedCasesExportProps) => {
  const titleId = useId();
  const { enqueueSnackbar } = useSnackbar();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());
  const inFlight = useRef(false);

  const columnsQuery = useQuery({
    queryKey: ["med-view", "completed-case-export", "columns"],
    queryFn: ({ signal }) => getCompletedCasesExportColumns(signal),
    enabled: open,
    retry: false,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: exportCompletedCases,
    onSuccess: () => setOpen(false),
    onError: (error) =>
      enqueueSnackbar(error.message || "Не удалось сформировать файл Excel.", {
        variant: "error",
      }),
    onSettled: () => { inFlight.current = false; },
  });

  const columns = columnsQuery.data ?? [];
  const selectedKeys = columns.filter(({ key }) => selected.has(key)).map(({ key }) => key);
  const term = search.trim().toLocaleLowerCase("ru");
  const groups = new Map<string, CompletedCasesExportColumn[]>();
  for (const column of columns) {
    const groupColumns = groups.get(column.group);
    if (groupColumns) groupColumns.push(column);
    else groups.set(column.group, [column]);
  }
  const visibleGroups = Array.from(groups, ([group, groupColumns]) => ({
    group,
    groupColumns,
    visibleColumns: groupColumns.filter(({ header, key }) =>
      header.toLocaleLowerCase("ru").includes(term) || key.toLowerCase().includes(term),
    ),
  })).filter(({ visibleColumns }) => visibleColumns.length > 0);

  const catalogLoading = columnsQuery.isPending || columnsQuery.isFetching;
  const catalogReady = !catalogLoading && !columnsQuery.isError;
  const canExport = catalogReady && selectedKeys.length > 0 && !isPending;

  const openDrawer = () => {
    setSearch("");
    setSelected(new Set());
    setCollapsedGroups(new Set());
    setOpen(true);
  };

  const closeDrawer = () => {
    if (!inFlight.current && !isPending) setOpen(false);
  };

  const updateSelection = (keys: string[], checked: boolean) => {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const key of keys) {
        if (checked) next.add(key);
        else next.delete(key);
      }
      return next;
    });
  };

  const toggleGroup = (group: string) => {
    setCollapsedGroups((previous) => {
      const next = new Set(previous);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  const startExport = () => {
    if (inFlight.current || !canExport) return;
    inFlight.current = true;
    mutate({ registerType, appliedFilters, columns: selectedKeys });
  };

  return (
    <>
      <Button
        className={styles.button}
        type="button"
        variant="outlined"
        size="small"
        aria-haspopup="dialog"
        aria-label="Экспорт законченных случаев"
        startIcon={<DownloadRoundedIcon />}
        onClick={openDrawer}
      >
        Экспорт
      </Button>
      <Drawer
        anchor="right"
        open={open}
        onClose={closeDrawer}
        slotProps={{
          paper: {
            className: styles.paper,
            "aria-labelledby": titleId,
            sx: {
              width: "min(100%, 36rem)",
              borderRadius: { xs: 0, sm: "var(--mt-radius-card) 0 0 var(--mt-radius-card)" },
              background: "var(--mt-surface)",
              overflow: "hidden",
            },
          },
        }}
      >
        <header className={styles.header}>
          <div className={styles.title}>
            <h2 id={titleId}>Экспорт в Excel</h2>
            <p>Выберите колонки для выгрузки всех законченных случаев по применённым фильтрам.</p>
          </div>
          <IconButton
            className={styles.closeButton}
            type="button"
            aria-label="Закрыть экспорт"
            disabled={isPending}
            onClick={closeDrawer}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </header>
        <div className={styles.toolbar}>
          <TextField
            size="small"
            variant="filled"
            label="Поиск по колонкам"
            value={search}
            disabled={isPending || !catalogReady || columns.length === 0}
            onChange={(event) => {
              setSearch(event.target.value);
              setCollapsedGroups(new Set());
            }}
            slotProps={{ input: { disableUnderline: true } }}
            sx={medViewDefaultInputSx}
          />
          <div className={styles.selectionActions}>
            <Button
              className={styles.button}
              type="button"
              size="small"
              disabled={isPending || !catalogReady || selectedKeys.length === columns.length}
              onClick={() => setSelected(new Set(columns.map(({ key }) => key)))}
            >
              Выбрать все
            </Button>
            <Button
              className={styles.button}
              type="button"
              size="small"
              disabled={isPending || !catalogReady || selectedKeys.length === 0}
              onClick={() => setSelected(new Set())}
            >
              Сбросить
            </Button>
          </div>
        </div>

        <div className={styles.scrollArea} aria-busy={catalogLoading}>
          {catalogLoading ? (
            <div className={styles.state} role="status">
              <CircularProgress size={22} color="inherit" />
              <p>Загрузка колонок…</p>
            </div>
          ) : columnsQuery.isError ? (
            <div className={styles.state}>
              <p role="alert">{getApiError(columnsQuery.error, "Не удалось загрузить колонки.").message}</p>
              <Button className={styles.button} type="button" variant="outlined" onClick={() => void columnsQuery.refetch()}>
                Повторить
              </Button>
            </div>
          ) : visibleGroups.length === 0 ? (
            <p className={styles.state} role="status">
              {columns.length === 0 ? "Нет доступных колонок" : "Колонки не найдены"}
            </p>
          ) : visibleGroups.map(({ group, groupColumns, visibleColumns }, index) => {
            const title = groupTitles.get(group) ?? (group || "Другое");
            const expanded = !collapsedGroups.has(group);
            const count = groupColumns.filter(({ key }) => selected.has(key)).length;
            const allSelected = count === groupColumns.length;
            const mixed = count > 0 && !allSelected;
            const listId = `${titleId}-group-${index}`;
            return (
              <section className={styles.group} key={group}>
                <div className={styles.groupHeader}>
                  <Checkbox
                    className={styles.checkbox}
                    size="small"
                    checked={allSelected}
                    indeterminate={mixed}
                    disabled={isPending}
                    onChange={(_, checked) => updateSelection(groupColumns.map(({ key }) => key), checked)}
                    slotProps={{ input: {
                      "aria-label": `Выбрать все колонки категории «${title}»`,
                      "aria-checked": mixed ? "mixed" : undefined,
                    } }}
                  />
                  <h3>
                    <ButtonBase
                      className={styles.groupToggle}
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={listId}
                      onClick={() => toggleGroup(group)}
                    >
                      <span>{title}</span>
                      <ExpandMoreRoundedIcon fontSize="small" />
                    </ButtonBase>
                  </h3>
                </div>
                <div className={styles.groupColumns} id={listId} hidden={!expanded}>
                  {visibleColumns.map(({ key, header }) => (
                    <FormControlLabel
                      className={styles.column}
                      key={key}
                      label={header}
                      disabled={isPending}
                      control={
                        <Checkbox
                          className={styles.checkbox}
                          size="small"
                          checked={selected.has(key)}
                          onChange={(_, checked) => updateSelection([key], checked)}
                        />
                      }
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <footer className={styles.footer}>
          <p aria-live="polite">Выбрано {selectedKeys.length} из {columns.length}</p>
          {isPending && <p role="status">Формирование большой выгрузки может занять некоторое время.</p>}
          <Button
            className={`${styles.button} ${styles.primaryButton}`}
            type="button"
            variant="contained"
            disabled={!canExport}
            loading={isPending}
            loadingPosition="start"
            startIcon={<DownloadRoundedIcon />}
            onClick={startExport}
          >
            {isPending ? "Формирование Excel…" : "Экспортировать"}
          </Button>
        </footer>
      </Drawer>
    </>
  );
};
