"use client";

import { useState } from "react";

type Bridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<unknown> };
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Berkas tidak terbaca."));
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(blob);
  });
}

function nameFrom(header: string | null): string {
  const m = header ? /filename="?([^";]+)"?/i.exec(header) : null;
  return (m?.[1] ?? "cadangan-kas-ojol-sumenep.xlsx").replace(/[\\/:*?"<>|]/g, "_");
}

/** Unduh seluruh data kas sebagai Excel: simpan ke perangkat atau bagikan ke WhatsApp. */
export default function BackupCard() {
  const [busy, setBusy] = useState<"simpan" | "whatsapp" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: "simpan" | "whatsapp") {
    setBusy(action);
    setMessage(null);
    try {
      const res = await fetch("/api/cadangan", { cache: "no-store" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Gagal membuat cadangan. Coba lagi.");
      }
      const blob = await res.blob();
      const name = nameFrom(res.headers.get("Content-Disposition"));
      const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
      if (cap?.nativePromise) {
        const data = await blobToBase64(blob);
        if (action === "simpan") await cap.nativePromise("RfFile", "save", { data, mime: XLSX_MIME, name });
        else await cap.nativePromise("RfFile", "share", { data, mime: XLSX_MIME, name, text: "Cadangan data Kas Ojol Sumenep (Excel).", whatsapp: true });
        setMessage("Cadangan selesai.");
        return;
      }
      const file = new File([blob], name, { type: XLSX_MIME });
      const nav = navigator as Navigator & { canShare?: (d: object) => boolean };
      if (action === "whatsapp" && nav.canShare?.({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], text: "Cadangan data Kas Ojol Sumenep (Excel)." });
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setMessage("Cadangan diunduh.");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setMessage(err instanceof Error && err.message ? err.message : "Gagal. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card flex flex-col gap-2 p-4 text-sm">
      <h2 className="font-semibold">Cadangan data</h2>
      <p className="text-xs opacity-70">
        Unduh seluruh data (anggota, iuran, kas keluar) sebagai satu berkas Excel. Simpan di tempat aman, jangan dibagikan ke umum karena berisi nomor WhatsApp.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-small" disabled={busy !== null} onClick={() => void run("simpan")}>
          {busy === "simpan" ? "Menyiapkan..." : "Simpan ke perangkat"}
        </button>
        <button type="button" className="btn-ghost" disabled={busy !== null} onClick={() => void run("whatsapp")}>
          {busy === "whatsapp" ? "Menyiapkan..." : "Kirim ke WhatsApp"}
        </button>
      </div>
      {message ? (
        <p role="status" className="text-xs opacity-80">
          {message}
        </p>
      ) : null}
    </section>
  );
}
