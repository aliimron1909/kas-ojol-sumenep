"use client";

import { useCallback, useEffect, useState } from "react";
import {
  MODE_LABEL,
  NEXT_MODE,
  THEME_COLOR,
  THEME_KEY,
  parseMode,
  resolveTheme,
  type ThemeMode,
} from "../lib/theme";

function applyTheme(mode: ThemeMode) {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = resolveTheme(mode, systemDark);
  const root = document.documentElement;
  root.dataset.mode = mode;
  root.dataset.theme = theme;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute("content", THEME_COLOR[theme]);
  });
  // Aplikasi Android: samakan warna status bar dan navigation bar.
  try {
    const cap = (window as unknown as { Capacitor?: { nativePromise?: (p: string, m: string, o: object) => Promise<unknown> } }).Capacitor;
    cap?.nativePromise?.("RfSystemBars", "setTheme", { dark: theme === "dark" })?.catch(() => {});
  } catch {
    /* bukan di aplikasi Android */
  }
}

const PATHS: Record<ThemeMode, string> = {
  auto: "M3 5h18v11H3z M8 20h8 M12 16v4",
  light:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4",
  dark: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
};

function ModeIcon({ mode }: { mode: ThemeMode }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[mode]} />
    </svg>
  );
}

export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>("auto");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch {
      saved = null;
    }
    const initial = parseMode(saved);
    setMode(initial);
    applyTheme(initial);
  }, []);

  useEffect(() => {
    if (mode !== "auto") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("auto");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [mode]);

  const cycle = useCallback(() => {
    const next = NEXT_MODE[mode];
    setMode(next);
    try {
      if (next === "auto") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      /* penyimpanan tidak tersedia: tema tetap berlaku untuk sesi ini */
    }
    applyTheme(next);
  }, [mode]);

  return (
    <button
      type="button"
      onClick={cycle}
      className={compact ? "icon-btn" : "btn-ghost inline-flex items-center gap-1.5"}
      aria-label={`Tema: ${MODE_LABEL[mode]}. Ketuk untuk mengganti.`}
      title={`Tema: ${MODE_LABEL[mode]}`}
    >
      <ModeIcon mode={mode} />
      {compact ? null : <span className="text-xs">{MODE_LABEL[mode]}</span>}
    </button>
  );
}
