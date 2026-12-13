"use client";

import { useEffect, useState } from "react";
import { isNewerBuild } from "../lib/changelog";

type Bridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<unknown> };
type Latest = { version: string; versionCode: number; url: string };

const DISMISS_KEY = "kas-pembaruan-ditutup";

/** Hanya muncul di aplikasi Android bila ada APK yang lebih baru di Releases. */
export default function UpdateBanner() {
  const [latest, setLatest] = useState<Latest | null>(null);

  useEffect(() => {
    let cancelled = false;
    const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
    if (!cap?.nativePromise) return;
    (async () => {
      try {
        const info = (await cap.nativePromise!("RfApp", "getInfo", {})) as { versionCode?: number };
        const res = await fetch("/api/pembaruan", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { latest: Latest | null };
        if (!data.latest || !isNewerBuild(Number(info.versionCode), data.latest.versionCode)) return;
        let dismissed: string | null = null;
        try {
          dismissed = sessionStorage.getItem(DISMISS_KEY);
        } catch {
          dismissed = null;
        }
        if (dismissed === String(data.latest.versionCode)) return;
        if (!cancelled) setLatest(data.latest);
      } catch {
        /* pemeriksaan gagal: abaikan, aplikasi tetap berjalan */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!latest) return null;

  const close = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, String(latest.versionCode));
    } catch {
      /* abaikan */
    }
    setLatest(null);
  };

  return (
    <div role="status" className="card mb-4 flex items-center justify-between gap-3 p-3 text-sm">
      <span>Versi baru {latest.version} tersedia.</span>
      <span className="flex shrink-0 items-center gap-2">
        <a href={latest.url} className="btn-small" target="_blank" rel="noopener noreferrer">
          Unduh
        </a>
        <button type="button" onClick={close} className="btn-ghost" aria-label="Tutup">
          Nanti
        </button>
      </span>
    </div>
  );
}
