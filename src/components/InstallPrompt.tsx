"use client";

import { useEffect, useState } from "react";
import { installMode, type InstallMode } from "../lib/install-prompt";

const DISMISS_KEY = "kas-saran-pasang-ditutup";

/** Saran pasang aplikasi untuk pengunjung web. Tombol unduh mengarah ke APK rilis terbaru. */
export default function InstallPrompt({ apk }: { apk: { version: string; url: string } | null }) {
  const [mode, setMode] = useState<InstallMode>("none");

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      dismissed = false;
    }
    if (dismissed) return;
    const native = Boolean((window as unknown as { Capacitor?: { nativePromise?: unknown } }).Capacitor?.nativePromise);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    setMode(installMode(navigator.userAgent, native, standalone));
  }, []);

  function close() {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* abaikan */
    }
    setMode("none");
  }

  if (mode === "none" || (mode === "apk" && !apk)) return null;

  return (
    <div role="status" className="card flex flex-col gap-2 p-4 text-sm">
      <p className="font-semibold">Pasang aplikasi Kas Ojol Sumenep</p>
      {mode === "apk" && apk ? (
        <>
          <p className="opacity-80">
            Unduh aplikasi Android versi {apk.version} agar lebih cepat dibuka dan bisa diperbarui langsung dari dalam aplikasi. Bila
            diminta, izinkan pemasangan dari browser.
          </p>
          <div className="flex items-center gap-2">
            <a href={apk.url} className="btn-small" rel="noopener noreferrer">
              Unduh aplikasi
            </a>
            <button type="button" onClick={close} className="btn-ghost">
              Nanti saja
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="opacity-80">Ketuk tombol Bagikan di Safari, lalu pilih Tambahkan ke Layar Utama.</p>
          <div>
            <button type="button" onClick={close} className="btn-ghost">
              Mengerti
            </button>
          </div>
        </>
      )}
    </div>
  );
}
