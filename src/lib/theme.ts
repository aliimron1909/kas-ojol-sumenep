export type ThemeMode = "auto" | "light" | "dark";

export const THEME_KEY = "kas-tema";
export const THEME_COLOR = { dark: "#0a1a15", light: "#e7f5ef" } as const;

export const MODE_LABEL: Record<ThemeMode, string> = {
  auto: "Otomatis",
  light: "Terang",
  dark: "Gelap",
};

export const NEXT_MODE: Record<ThemeMode, ThemeMode> = {
  auto: "light",
  light: "dark",
  dark: "auto",
};

export function parseMode(value: string | null | undefined): ThemeMode {
  return value === "light" || value === "dark" ? value : "auto";
}

export function resolveTheme(mode: ThemeMode, systemDark: boolean): "light" | "dark" {
  if (mode === "auto") return systemDark ? "dark" : "light";
  return mode;
}

/** Skrip kecil di <head> agar tema terpasang sebelum halaman tergambar (tanpa kedip). */
export const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem("${THEME_KEY}");if(m!=="light"&&m!=="dark")m="auto";var d=m==="dark"||(m==="auto"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.dataset.mode=m;r.dataset.theme=d?"dark":"light";}catch(e){}})();`;
