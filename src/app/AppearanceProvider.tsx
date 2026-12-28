import type { PropsWithChildren } from "react";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { useAppearanceStore } from "../shared/stores/appearanceStore";

const themes = {
  light: createTheme(),
  dark: createTheme({
    palette: {
      mode: "dark",
      background: { default: "var(--mt-canvas)", paper: "var(--mt-surface)" },
      divider: "var(--border-default)",
    },
    components: {
      MuiPaper: { styleOverrides: { root: { backgroundImage: "none", color: "var(--mt-text-primary)" } } },
    },
  }),
};

export function AppearanceProvider({ children }: PropsWithChildren) {
  const mode = useAppearanceStore((state) => state.mode);
  return <ThemeProvider theme={themes[mode]}>{children}</ThemeProvider>;
}
