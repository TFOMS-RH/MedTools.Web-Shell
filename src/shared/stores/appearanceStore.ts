import { create } from "zustand";

type Appearance = {
  mode: "light" | "dark";
  contrast: number;
};

const defaults: Appearance = { mode: "light", contrast: 0 };
// index.html has already validated and applied the stored values.
const root = document.documentElement;

export const useAppearanceStore = create<Appearance & {
  update: (settings: Partial<Appearance>) => void;
  reset: () => void;
}>((set) => ({
  mode: root.dataset.theme === "dark" ? "dark" : "light",
  contrast: parseInt(root.style.getPropertyValue("--mt-contrast"), 10) || 0,
  update: set,
  reset: () => set(defaults),
}));

useAppearanceStore.subscribe(({ mode, contrast }) => {
  root.dataset.theme = mode;
  root.toggleAttribute("data-contrast", contrast > 0);
  root.style.setProperty("--mt-contrast", contrast + "%");
  try {
    localStorage.setItem("medtools.appearance", JSON.stringify({ mode, contrast }));
  } catch {
    // Keep settings in memory when persistent storage is unavailable.
  }
});
