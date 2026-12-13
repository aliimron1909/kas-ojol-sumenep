"use client";

import { useState } from "react";

type Bridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<unknown> };

/** Pratinjau laporan, lalu salin atau bagikan ke WhatsApp. */
export default function ReportShare({ text }: { text: string }) {
  const [message, setMessage] = useState<string | null>(null);

  async function copy(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  async function onCopy() {
    setMessage((await copy()) ? "Laporan disalin." : "Gagal menyalin. Tekan lama teks lalu salin.");
  }

  async function onShare() {
    setMessage(null);
    const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
    try {
      if (cap?.nativePromise) {
        await cap.nativePromise("RfFile", "shareText", { text, whatsapp: true });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      const copied = await copy();
      window.open("https://wa.me/", "_blank", "noopener");
      setMessage(copied ? "Laporan disalin. Tempel di WhatsApp." : "Buka WhatsApp lalu tempel laporan.");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setMessage("Gagal membagikan. Coba Salin laporan.");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <pre className="card whitespace-pre-wrap break-words p-4 text-sm" style={{ fontFamily: "inherit" }}>
        {text}
      </pre>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-small" onClick={() => void onShare()}>
          Bagikan ke WhatsApp
        </button>
        <button type="button" className="btn-ghost" onClick={() => void onCopy()}>
          Salin laporan
        </button>
      </div>
      {message ? (
        <p role="status" className="text-xs opacity-80">
          {message}
        </p>
      ) : null}
    </div>
  );
}
