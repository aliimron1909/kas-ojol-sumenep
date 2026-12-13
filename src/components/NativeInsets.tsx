"use client";

import { useEffect } from "react";

type Bridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<unknown> };

/** Di aplikasi Android: meneruskan tinggi status bar dan navigation bar ke CSS (--inset-top, --inset-bottom). */
export default function NativeInsets() {
  useEffect(() => {
    const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
    if (!cap?.nativePromise) return;
    const root = document.documentElement;
    const update = async () => {
      try {
        const r = (await cap.nativePromise!("RfSystemBars", "getInsets", {})) as { top?: number; bottom?: number };
        root.style.setProperty("--inset-top", `${Number(r.top) || 0}px`);
        root.style.setProperty("--inset-bottom", `${Number(r.bottom) || 0}px`);
      } catch {
        /* abaikan: tanpa inset, tampilan tetap berfungsi */
      }
    };
    void update();
    // Ukuran bar baru tersedia setelah jendela selesai ditata.
    const timers = [200, 800, 2000].map((ms) => window.setTimeout(update, ms));
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);
  return null;
}
