"use client";

import { useEffect, useRef, useState } from "react";
import { isNewerBuild } from "../lib/changelog";

type Bridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<unknown> };
type Latest = { version: string; versionCode: number; url: string };
type Phase = "tawaran" | "mengunduh" | "siap" | "galat";

const DISMISS_KEY = "kas-pembaruan-ditutup";

function bridge(): Bridge | null {
  const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
  return cap?.nativePromise ? cap : null;
}

/** Hanya muncul di aplikasi Android bila ada APK lebih baru. Unduh dan pasang langsung dari sini. */
export default function UpdateBanner() {
  const [latest, setLatest] = useState<Latest | null>(null);
  const [phase, setPhase] = useState<Phase>("tawaran");
  const [percent, setPercent] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const native = bridge();
    if (!native) return;
    (async () => {
      try {
        const info = (await native.nativePromise!("RfApp", "getInfo", {})) as { versionCode?: number };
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
      if (timer.current) window.clearInterval(timer.current);
    };
  }, []);

  if (!latest) return null;
  const update = latest;

  function close() {
    try {
      sessionStorage.setItem(DISMISS_KEY, String(update.versionCode));
    } catch {
      /* abaikan */
    }
    setLatest(null);
  }

  async function install() {
    const native = bridge();
    if (!native) return;
    try {
      const r = (await native.nativePromise!("RfUpdate", "install", {})) as { needsPermission?: boolean };
      setNote(
        r.needsPermission
          ? "Izinkan pemasangan dari aplikasi ini di pengaturan yang terbuka, kembali ke sini, lalu ketuk Pasang lagi."
          : null,
      );
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Gagal membuka pemasang.");
    }
  }

  async function start() {
    const native = bridge();
    if (!native) return;
    setNote(null);
    setPhase("mengunduh");
    setPercent(0);
    try {
      await native.nativePromise!("RfUpdate", "start", { url: update.url });
    } catch (err) {
      setPhase("galat");
      setNote(err instanceof Error ? err.message : "Gagal memulai unduhan.");
      return;
    }
    if (timer.current) window.clearInterval(timer.current);
    timer.current = window.setInterval(async () => {
      try {
        const s = (await native.nativePromise!("RfUpdate", "status", {})) as {
          state: string;
          percent: number;
          message: string;
        };
        setPercent(s.percent);
        if (s.state === "ready") {
          if (timer.current) window.clearInterval(timer.current);
          setPhase("siap");
          void install();
        } else if (s.state === "error") {
          if (timer.current) window.clearInterval(timer.current);
          setPhase("galat");
          setNote(s.message || "Gagal mengunduh pembaruan.");
        }
      } catch {
        /* coba lagi pada putaran berikutnya */
      }
    }, 600);
  }

  return (
    <div role="status" className="card mb-4 flex flex-col gap-2 p-3 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span>
          {phase === "mengunduh"
            ? `Mengunduh versi ${update.version}... ${percent}%`
            : phase === "siap"
              ? `Versi ${update.version} siap dipasang.`
              : `Versi baru ${update.version} tersedia.`}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {phase === "tawaran" || phase === "galat" ? (
            <button type="button" className="btn-small" onClick={() => void start()}>
              {phase === "galat" ? "Coba lagi" : "Perbarui"}
            </button>
          ) : null}
          {phase === "siap" ? (
            <button type="button" className="btn-small" onClick={() => void install()}>
              Pasang
            </button>
          ) : null}
          {phase !== "mengunduh" ? (
            <button type="button" onClick={close} className="btn-ghost" aria-label="Tutup">
              Nanti
            </button>
          ) : null}
        </span>
      </div>
      {phase === "mengunduh" ? (
        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--border)" }}>
          <div className="h-full rounded-full" style={{ width: `${percent}%`, background: "var(--accent)" }} />
        </div>
      ) : null}
      {note ? <p className="text-xs opacity-80">{note}</p> : null}
    </div>
  );
}
