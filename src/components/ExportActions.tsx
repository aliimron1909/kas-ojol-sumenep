"use client";

import { useState } from "react";
import { EXPORT_MIME, fileNameFromDisposition, shareMessage, whatsappTextLink, type ExportFormat } from "../lib/export-share";

type Bridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<unknown> };
type Action = "simpan" | "whatsapp";

function nativeBridge(): Bridge | null {
  const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
  return cap?.nativePromise ? cap : null;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Berkas tidak terbaca."));
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
}

function downloadInBrowser(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export default function ExportActions({ query }: { query: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(format: ExportFormat, action: Action) {
    const id = `${format}-${action}`;
    setBusy(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/ekspor/${format}?${query}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal membuat berkas. Coba lagi.");
      const blob = await res.blob();
      const name = fileNameFromDisposition(res.headers.get("Content-Disposition"), format);
      const mime = EXPORT_MIME[format];
      const native = nativeBridge();

      if (native) {
        const data = await blobToBase64(blob);
        if (action === "simpan") {
          await native.nativePromise!("RfFile", "save", { data, mime, name });
        } else {
          await native.nativePromise!("RfFile", "share", { data, mime, name, text: shareMessage(format), whatsapp: true });
        }
        return;
      }

      if (action === "simpan") {
        downloadInBrowser(blob, name);
        setMessage("Berkas diunduh.");
        return;
      }

      const file = new File([blob], name, { type: mime });
      const nav = navigator as Navigator & { canShare?: (d: object) => boolean };
      if (nav.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], text: shareMessage(format) });
        return;
      }
      downloadInBrowser(blob, name);
      window.open(whatsappTextLink(`${shareMessage(format)} Berkas ${name} sudah diunduh; lampirkan dari folder Unduhan.`), "_blank", "noopener");
      setMessage("Berkas diunduh. Lampirkan ke WhatsApp dari folder Unduhan.");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setMessage(err instanceof Error && err.message ? err.message : "Gagal. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  const rows: { format: ExportFormat; label: string }[] = [
    { format: "pdf", label: "Laporan PDF" },
    { format: "csv", label: "Data CSV" },
  ];

  return (
    <div className="card flex flex-col gap-3 p-4">
      <p className="text-sm font-semibold">Ekspor riwayat</p>
      {rows.map((row) => (
        <div key={row.format} className="flex items-center justify-between gap-2">
          <span className="text-sm">{row.label}</span>
          <span className="flex gap-2">
            <button
              type="button"
              className="btn-ghost"
              disabled={busy !== null}
              onClick={() => run(row.format, "simpan")}
            >
              {busy === `${row.format}-simpan` ? "Menyiapkan..." : "Simpan ke perangkat"}
            </button>
            <button
              type="button"
              className="btn-small"
              disabled={busy !== null}
              onClick={() => run(row.format, "whatsapp")}
            >
              {busy === `${row.format}-whatsapp` ? "Menyiapkan..." : "Bagikan ke WhatsApp"}
            </button>
          </span>
        </div>
      ))}
      {message ? (
        <p role="status" className="text-xs opacity-80">
          {message}
        </p>
      ) : null}
    </div>
  );
}
