import { useId, useState } from "react";
import { Button, Popover, Slider, ToggleButton, ToggleButtonGroup } from "@mui/material";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import { useAppearanceStore } from "../../../shared/stores/appearanceStore";
import styles from "./styles.module.scss";

export function AppearanceSettings() {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const id = useId();
  const { mode, contrast, update, reset } = useAppearanceStore();

  return (
    <>
      <button
        type="button"
        className={styles.appearance}
        aria-label="Внешний вид"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        aria-controls={anchor ? id : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {mode === "light" ? <LightModeOutlined /> : <DarkModeOutlined />}
      </button>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { id, role: "dialog", "aria-label": "Внешний вид", className: styles.settings } }}
      >
        <strong>Внешний вид</strong>
        <ToggleButtonGroup
          exclusive fullWidth size="small" value={mode} aria-label="Тема"
          onChange={(_, value) => { if (value) update({ mode: value }); }}
        >
          <ToggleButton value="light"><LightModeOutlined fontSize="small" />Светлая</ToggleButton>
          <ToggleButton value="dark"><DarkModeOutlined fontSize="small" />Тёмная</ToggleButton>
        </ToggleButtonGroup>
        {mode === "light" && (
          <div>
            <div className={styles.contrast}>Контрастность <span>{contrast}%</span></div>
            <Slider
              aria-label="Контрастность" getAriaValueText={(value) => value + "%"}
              size="small" sx={{ color: "var(--mt-text-primary)" }} value={contrast}
              onChange={(_, value) => { if (typeof value === "number") update({ contrast: value }); }}
            />
          </div>
        )}
        <Button color="inherit" size="small" onClick={reset}>Сбросить настройки</Button>
      </Popover>
    </>
  );
}
