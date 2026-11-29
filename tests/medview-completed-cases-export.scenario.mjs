import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const runCompletedCasesExportScenario = async ({
  send,
  evaluate,
  until,
  pause,
  check,
  intercept,
}) => {
  const endpoint = "/api/settlements/medical-register/export/completed-cases";
  const excelType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const columns = [
    { key: "completed_case.uid", header: "UID законченного случая", group: "completed_case" },
    { key: "patient.last_name", header: "Фамилия пациента", group: "person" },
    { key: "dynamic.new_column", header: "Новая колонка с сервера", group: "extra" },
    { key: "person.first_name", header: "Имя пациента", group: "person" },
    ...Array.from({ length: 50 }, (_, index) => ({
      key: "sanction." + index, header: "Демонстрационная колонка " + (index + 1), group: "sanction",
    })),
  ];
  const tableRequests = [];
  const exportRequests = [];
  const pendingExports = [];
  let columnRequests = 0;
  let firstCatalogRequest;
  const respond = (requestId, status, contentType, body, headers = []) =>
    send("Fetch.fulfillRequest", {
      requestId,
      responseCode: status,
      responseHeaders: [{ name: "Content-Type", value: contentType }, ...headers],
      body: Buffer.from(body).toString("base64"),
    });
  const json = (requestId, data, status = 200) =>
    respond(requestId, status, status >= 400 ? "application/problem+json" : "application/json", JSON.stringify(data));

  intercept(async ({ requestId, request }) => {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) {
      await send("Fetch.continueRequest", { requestId });
    } else if (pathname === endpoint + "/columns" && request.method === "GET") {
      columnRequests++;
      if (columnRequests === 1) firstCatalogRequest = requestId;
      else await json(requestId, columns);
    } else if (pathname === endpoint && request.method === "POST") {
      exportRequests.push(JSON.parse(request.postData));
      pendingExports.push(requestId);
    } else if (pathname === "/api/settlements/medical-register/completed-cases") {
      const body = JSON.parse(request.postData);
      tableRequests.push(body);
      await json(requestId, {
        totalRecords: 40,
        values: [{
          completedCaseUid: body.page, entryNumber: body.page, entryPositionNumber: body.page,
          patientLastName: "ТЕСТ-СТРОКА", patientFirstName: "", patientMiddleName: "",
          medicalCareConditionsCode: 1, medicalCareConditionsName: "Тест",
          insurancePolicySeries: null, insurancePolicyNumber: "0000",
          amountBilled: 100, approvedAmount: null, insuranceCompanyApprovedAmount: null,
        }],
      });
    } else {
      await json(requestId, []);
    }
  });

  const downloadDirectory = await mkdtemp(join(tmpdir(), "medview-export-download-"));
  await send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloadDirectory });
  await send("Fetch.enable", { patterns: [{ urlPattern: "*/api/*" }] });
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 640, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: "http://127.0.0.1:5189/med-view" });
  await until('document.body.textContent.includes("Начните с поиска")');

  await evaluate(`(async () => {
    const { useMedViewWorkspaceStore } =
      await import('/src/modules/medView/widgets/workspace/model/stores/useMedViewWorkspaceStore.tsx');
    const { useMedViewFiltersStore } =
      await import('/src/modules/medView/widgets/filters/model/stores/useMedViewFiltersStore.tsx');
    window.exportTest = {
      workspace: useMedViewWorkspaceStore,
      filters: useMedViewFiltersStore,
      button: (label, root = document) => [...root.querySelectorAll("button")]
        .find((item) => item.textContent.trim() === label),
      checkbox: (label) => [...document.querySelectorAll('[role=dialog] label')]
        .find((item) => item.textContent.trim() === label)?.querySelector("input"),
      downloads: [],
      revoked: [],
    };
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (this.href.startsWith("blob:")) exportTest.downloads.push({ name: this.download, url: this.href });
      click.call(this);
    };
    const revoke = URL.revokeObjectURL;
    URL.revokeObjectURL = function (url) {
      exportTest.revoked.push(url);
      revoke.call(URL, url);
    };
  })()`);

  const dialog = 'document.querySelector("[role=dialog]")';
  const trigger = 'document.querySelector(\'button[aria-label="Экспорт законченных случаев"]\')';
  const button = (label) => `exportTest.button(${JSON.stringify(label)}, ${dialog})`;
  const checkbox = (label) => `exportTest.checkbox(${JSON.stringify(label)})`;
  const exportButton = button("Экспортировать");
  const search = `${dialog}.querySelector('input[type=text]')`;
  const surname = 'document.querySelector("input[placeholder=Иванов]")';
  const uid = checkbox("UID законченного случая");
  const lastName = checkbox("Фамилия пациента");
  const newColumn = checkbox("Новая колонка с сервера");
  const count = (selected) => `${dialog}.textContent.includes("Выбрано ${selected} из ${columns.length}")`;
  const click = (selector) => evaluate(`${selector}.click()`);
  const type = (selector, value) => evaluate(`(() => {
    const input = ${selector};
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, ${JSON.stringify(value)});
    input.dispatchEvent(new Event("input", { bubbles: true }));
  })()`);
  const waitFor = async (predicate) => {
    for (let attempt = 0; attempt < 140 && !predicate(); attempt++) await pause(100);
    if (!predicate()) throw Error("Timed out waiting for intercepted request");
  };

  check("export is unavailable before applying filters", columnRequests === 0 && await evaluate(`!${trigger}`));
  await click('document.querySelector("button[value=Interterritorial]")');
  await type(surname, "Тестов");
  await click('exportTest.button("Применить фильтры")');
  await until('document.querySelector("table tbody")?.textContent.includes("ТЕСТ-СТРОКА")');

  await evaluate(`(() => {
    const original = exportTest.filters.getState().appliedFilters;
    exportTest.filters.setState({
      appliedFilters: {
        ...original,
        oncology: { ...original.oncology, oncologyCase: { ...original.oncology.oncologyCase, referralReasons: ["2"] } },
      },
    });
    exportTest.workspace.getState().setCompletedCasesTablePagination({ page: 2 });
  })()`);
  await waitFor(() => tableRequests.some(({ page }) => page === 3));
  await until('document.querySelector("table tbody")?.textContent.includes("ТЕСТ-СТРОКА")');
  await type(surname, "Черновик");
  const beforeExportRequests = tableRequests.length;

  await click(trigger);
  await until(`${dialog}?.textContent.includes("Загрузка колонок")`);
  await waitFor(() => !!firstCatalogRequest);
  await json(firstCatalogRequest, { detail: "Каталог временно недоступен" }, 503);
  await until(`${dialog}.textContent.includes("Каталог временно недоступен")`);
  await click(button("Повторить"));
  await until(newColumn);
  check("catalog retries and displays a newly supplied group",
    columnRequests === 2 && await evaluate(`${dialog}.textContent.includes("extra") && ${exportButton}.disabled`));

  const collapse = button("Санкции");
  await click(collapse);
  await until(`${collapse}.getAttribute("aria-expanded") === "false"`);
  check("collapse hides the options and keeps their accessible association",
    await evaluate(`document.getElementById(${collapse}.getAttribute("aria-controls")).hidden`));
  await click(collapse);
  await until(`${collapse}.getAttribute("aria-expanded") === "true"`);

  await click(newColumn);
  await type(search, "Фамилия");
  await until(`${lastName} && !${newColumn}`);
  await click(lastName);
  const personGroup = `${dialog}.querySelector('input[aria-label="Выбрать все колонки категории «Персональные данные»"]')`;
  check("search keeps hidden selections and partial groups are announced",
    await evaluate(`${count(2)} && ${personGroup}.getAttribute("aria-checked") === "mixed"`));
  await click(personGroup);
  await until(count(3));
  await click(button("Выбрать все"));
  await until(count(columns.length));
  await click(button("Сбросить"));
  await until(`${count(0)} && ${exportButton}.disabled`);
  await type(search, "");
  await until(newColumn);

  const scrollArea = `${lastName}.closest('section').parentElement`;
  check("column list scrolls in the mobile drawer with fixed header and footer",
    await evaluate(`(() => {
      const list = ${scrollArea};
      const header = ${dialog}.querySelector("header");
      const footer = ${dialog}.querySelector("footer");
      const top = header.getBoundingClientRect().top;
      const bottom = footer.getBoundingClientRect().bottom;
      list.scrollTop = list.scrollHeight;
      return list.scrollTop > 0 && top === header.getBoundingClientRect().top &&
        bottom === footer.getBoundingClientRect().bottom && bottom <= innerHeight;
    })()`));

  await click(newColumn);
  await click(lastName);
  await click(uid);
  await evaluate(`(() => { const button = ${exportButton}; button.click(); button.click(); })()`);
  await waitFor(() => pendingExports.length > 0);
  await until(button("Формирование Excel…"));
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await evaluate('document.querySelector(".MuiBackdrop-root").click()');
  const payload = exportRequests[0];
  check("export uses current registry, applied filters and catalog order without pagination",
    payload.registerType === "Interterritorial" && payload.appliedFilters.person.patient.lastName === "Тестов" &&
    payload.appliedFilters.oncology.oncologyCase.referralReasons[0] === 2 &&
    Object.keys(payload).length === 3 &&
    JSON.stringify(payload.columns) === JSON.stringify(columns.slice(0, 3).map(({ key }) => key)));
  check("pending export blocks repeats, selection and drawer closing",
    exportRequests.length === 1 && await evaluate(`${uid}.disabled &&
      ${button("Формирование Excel…")}.disabled &&
      ${dialog}.querySelector('[role="progressbar"]') &&
      ${dialog}.querySelector('button[aria-label="Закрыть экспорт"]').disabled &&
      ${dialog}.textContent.includes("может занять некоторое время")`));

  await json(pendingExports.shift(), { detail: "Тестовая ошибка формирования" }, 422);
  await until('document.body.textContent.includes("Тестовая ошибка формирования")');
  check("HTTP Blob error preserves the selection and starts no download",
    await evaluate(`${uid}.checked && ${lastName}.checked && ${newColumn}.checked &&
      !${uid}.disabled && !${exportButton}.disabled && exportTest.downloads.length === 0`));
  await click(exportButton);
  await waitFor(() => pendingExports.length > 0);
  await json(pendingExports.shift(), { status: "error" });
  await until('document.body.textContent.includes("Сервер вернул ответ вместо файла Excel")');
  check("unexpected content type is not downloaded", await evaluate("exportTest.downloads.length === 0"));

  const sampleBytes = [80, 75, 3, 4, 84, 69, 83, 84];
  const fileName = "Выгрузка.xlsx";
  await click(exportButton);
  await waitFor(() => pendingExports.length > 0);
  await respond(pendingExports.shift(), 200, excelType, sampleBytes, [
    { name: "Content-Disposition", value: "attachment; filename=export.xlsx; filename*=UTF-8''" + encodeURIComponent(fileName) },
  ]);
  await until(`!${dialog} && exportTest.downloads[0]?.name === ${JSON.stringify(fileName)}`);
  await until('exportTest.revoked.includes(exportTest.downloads[0].url)');
  check("XLSX Blob is downloaded with the server name and its URL is freed",
    (await readFile(join(downloadDirectory, fileName))).equals(Buffer.from(sampleBytes)));

  await click(trigger);
  await until(`${uid} && ${exportButton}.disabled`);
  await click(uid);
  await click(exportButton);
  await waitFor(() => pendingExports.length > 0);
  await respond(pendingExports.shift(), 200, excelType, sampleBytes);
  await until(`!${dialog} && exportTest.downloads[1]?.name === "MedView_completed_cases.xlsx"`);
  await until('exportTest.revoked.includes(exportTest.downloads[1].url)');
  check("XLSX has a fallback filename and export leaves table requests unchanged",
    tableRequests.length === beforeExportRequests &&
    (await readFile(join(downloadDirectory, "MedView_completed_cases.xlsx"))).equals(Buffer.from(sampleBytes)) &&
    await evaluate('exportTest.workspace.getState().completedCasePaginationState.page === 2'));
};
