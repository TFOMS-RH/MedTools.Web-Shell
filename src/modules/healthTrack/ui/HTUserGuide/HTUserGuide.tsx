// ==========================================
// modules/healthTrack/ui/HTUserGuide/HTUserGuide.tsx
// ==========================================
import { Drawer, IconButton, Button, Tabs, Tab } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import HelpOutlineOutlinedIcon from "@mui/icons-material/HelpOutlineOutlined";
import { useState } from "react";
import styles from "./styles.module.scss";

export const HTUserGuide = () => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);

  return (
    <>
      {/* Обертка, чтобы кнопка выглядела как часть общей панели */}
      <div className={styles.guideRoot}>
        <Button
          variant="text" // Убираем рамку, делаем как таб
          onClick={() => setOpen(true)}
          startIcon={<HelpOutlineOutlinedIcon />}
          sx={{
            height: "100%",
            minHeight: 44, // Как у табов
            padding: "var(--mt-space-3) var(--mt-space-4)",
            borderRadius: "var(--mt-radius-control)",
            color: "var(--mt-text-secondary)",
            textTransform: "none",
            fontSize: "var(--mt-font-body)",
            fontWeight: "var(--fw-semibold)",
            whiteSpace: "nowrap",
            "&:hover": {
              background: "var(--mt-canvas)", // Как при ховере таба
              color: "var(--mt-text-primary)",
            },
            "&.Mui-focusVisible": {
              outline: "2px solid var(--mt-healthtrack-accent)",
              outlineOffset: "-3px",
            },
          }}
        >
          Справка
        </Button>
      </div>

      {/* Drawer с инструкцией */}
      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            sx: {
              width: { xs: "100%", sm: "36rem", md: "42rem" },
              maxWidth: "100%",
              borderRadius: { xs: 0, sm: "var(--mt-radius-card) 0 0 var(--mt-radius-card)" },
              background: "var(--mt-surface)",
            },
          },
        }}
      >
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>Инструкция для пользователя</h2>
          <IconButton onClick={() => setOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </div>

        {/* Tabs */}
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          variant="scrollable"
          sx={{ borderBottom: "1px solid var(--mt-surface-subtle)", px: 2 }}
        >
          <Tab label="Для МО" />
          <Tab label="Для СМО" />
          <Tab label="Общие правила" />
        </Tabs>

        {/* Content (как было) */}
        <div className={styles.content}>
          {tab === 0 && (
            <div className={styles.section}>
              <h3>1. Импорт файлов DSPN и PROF</h3>
              <p>Перейдите на вкладку «Импорт». Перетащите файл (.xml или .zip) в зону загрузки.</p>
              <p>Система автоматически определит тип, период и код МО. Проверьте и нажмите «Загрузить».</p>
              <h3>2. Проверка документов</h3>
              <p>В разделе «Документы» найдите свой файл и нажмите иконку «Проверить» (галочка).</p>
              <p>После проверки статус сменится на «Готов» или «Ошибка».</p>
              <h3>3. Выгрузка ответных файлов</h3>
              <p>Скачайте ответный файл (иконка скачивания). Он доступен как для успешных, так и для ошибочных документов.</p>
              <h3>4. Экспорт GF и PF</h3>
              <p>В блоке «Экспорт» выберите вкладку GF или PF, укажите период (и код МО для GF).</p>
            </div>
          )}
          {tab === 1 && (
            <div className={styles.section}>
              <h3>1. Импорт DSPN (с INF)</h3>
              <p>Загрузите файл DSPN с разделом INF. Система обновит существующие записи в базе данных.</p>
              <h3>2. Выгрузка данных для СМО</h3>
              <p>В блоке «Экспорт» выберите «DSPN → СМО» или «PROF → СМО».</p>
              <p>Укажите период. Код СМО подтянется автоматически из вашей учетной записи.</p>
              <h3>3. Регистр ДН</h3>
              <p>В разделе «Регистр ДН» вы видите всех пациентов региона. Используйте фильтры для поиска.</p>
            </div>
          )}
          {tab === 2 && (
            <div className={styles.section}>
              <h3>Форматы файлов</h3>
              <p>Поддерживаются .xml и .zip (внутри архива должен быть один XML-файл).</p>
              <h3>Статусы документов</h3>
              <ul>
                <li><strong>Загружен</strong> — файл в системе, ожидает проверки.</li>
                <li><strong>Проверяется</strong> — идет валидация записей.</li>
                <li><strong>Готов</strong> — проверка успешна, можно выгружать.</li>
                <li><strong>Ошибка</strong> — есть ошибки, но ответный файл доступен для скачивания.</li>
              </ul>
              <h3>Права доступа</h3>
              <p>МО видит только свои документы и пациентов. СМО — только свои данные. Админ (ТФОМС) — все данные региона.</p>
            </div>
          )}
        </div>
      </Drawer>
    </>
  );
};