import styles from "./styles.module.scss";
import { MedViewCompletedCasesTableBody } from "./MedViewCompletedCasesTableBody";
import { useMedViewWorkspaceStore } from "../../../../model/stores/useMedViewWorkspaceStore";
import { useMedViewFiltersStore } from "../../../../../filters/model/stores/useMedViewFiltersStore";
import { useCompletedCasesQuery } from "../../../../model/queries/useCompletedCasesQuery";
import { resolveDataState } from "../../../../../../../../shared/helpers/resolveDataState";
import { MedViewCompletedCasesTableHeader } from "./MedViewCompletedCasesTableHeader";
import { MedViewCompletedCasesExport } from "../export/MedViewCompletedCasesExport";
import { Divider } from "../../../../../../../../components/ui/Divider/Divider";
import { DataState } from "../../../../../../../../shared/ui/DataState/DataState";

export const MedViewCompletedCasesTableRoot = () => {
  return <MedViewCompletedCasesTable />;
};

const MedViewCompletedCasesTable = () => {
  const {
    completedCasePaginationState,
    setCompletedCasesTablePagination,
    selectedCompletedCaseUid,
    selectCompletedCase,
  } = useMedViewWorkspaceStore();

  const { appliedFilters, registerType } = useMedViewFiltersStore();
  const {
    data: getCompletedCasesResult,
    isPending,
    isLoading,
    isError,
    isSuccess,
    isFetching,
    error,
  } = useCompletedCasesQuery(
    appliedFilters,
    completedCasePaginationState,
    registerType,
  );

  const completedCases = getCompletedCasesResult?.values ?? [];

  const dataState = resolveDataState({
    isEnabled: appliedFilters !== null,
    isEmpty: completedCases.length === 0 && !isLoading,
    isError: isError,
    isLoading: isLoading,
    isSuccess: isSuccess,
    isFetching: isFetching,
  });

  const onPageChange = (
    _event: React.MouseEvent<HTMLButtonElement> | null,
    page: number,
  ) => {
    if (page >= 0) {
      setCompletedCasesTablePagination({
        page: page,
      });
    }
  };

  const onRowsPerPageChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const newPageSize = parseInt(event.target.value, 10);
    setCompletedCasesTablePagination({
      pageSize: newPageSize,
      page: 0,
    });
  };

  return (
    <section className={styles.CompletedCasesTableRoot}>
      <MedViewCompletedCasesTableHeader
        totalCount={getCompletedCasesResult?.totalRecords ?? 0}
        pagination={completedCasePaginationState}
        onPageChange={onPageChange}
        onRowsPerPageChange={onRowsPerPageChange}
        disabled={isFetching}
        isLoading={isLoading}
        exportAction={appliedFilters !== null && registerType !== null && (
          <MedViewCompletedCasesExport
            appliedFilters={appliedFilters}
            registerType={registerType}
          />
        )}
      />
      <Divider />

      <div className={styles.content}>
        {dataState === "waiting" ? (
          <DataState
            variant="waiting"
            title="Примените фильтры"
            description="Просто укажите по каким полям будем искать случаи"
          />
        ) : dataState === "error" ? (
          <DataState
            variant="error"
            title="Ошибка данных"
            description={error?.message ?? "Неизвестная ошибка"}
          />
        ) : dataState === "empty" ? (
          <DataState
            variant="empty"
            title="Данных не найдено"
            description="Нет данных по текущим фильтрам"
          />
        ) : (
          <MedViewCompletedCasesTableBody
            isPending={isPending}
            completedCases={completedCases}
            totalCount={completedCasePaginationState.pageSize}
            selectCompletedCase={selectCompletedCase}
            selectedCompletedCaseUid={selectedCompletedCaseUid}
          />
        )}
      </div>
    </section>
  );
};
