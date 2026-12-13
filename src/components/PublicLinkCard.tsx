"use client";

import { useState } from "react";
import { createPublicLinkAction, disablePublicLinkAction } from "../app/terbuka-actions";
import { publicLinkMessage } from "../lib/export-share";

/** Pengaturan tautan Kas Terbuka untuk bendahara dan developer. */
export default function PublicLinkCard({ url }: { url: string | null }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Salin tautan ini:", url);
    }
  }

  return (
    <div className="card flex flex-col gap-3 p-4 text-sm">
      <div>
        <p className="font-semibold">Kas Terbuka untuk anggota</p>
        <p className="text-xs opacity-70">
          Tautan hanya-lihat berisi saldo, kas keluar, dan daftar iuran yang belum dibayar. Tanpa login. Bagikan ke grup WhatsApp.
        </p>
      </div>
      {url ? (
        <>
          <input readOnly value={url} className="field text-xs" onFocus={(e) => e.currentTarget.select()} aria-label="Tautan Kas Terbuka" />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-small" onClick={() => void copy()}>
              {copied ? "Tersalin" : "Salin tautan"}
            </button>
            <a
              className="btn-small"
              href={`https://wa.me/?text=${encodeURIComponent(publicLinkMessage(url))}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Bagikan ke WhatsApp
            </a>
          </div>
          <div className="flex flex-wrap gap-2">
            <form
              action={createPublicLinkAction}
              onSubmit={(e) => {
                if (!window.confirm("Buat tautan baru? Tautan lama langsung tidak berlaku.")) e.preventDefault();
              }}
            >
              <button type="submit" className="btn-ghost">
                Ganti tautan
              </button>
            </form>
            <form
              action={disablePublicLinkAction}
              onSubmit={(e) => {
                if (!window.confirm("Matikan tautan? Anggota tidak bisa lagi membukanya.")) e.preventDefault();
              }}
            >
              <button type="submit" className="btn-ghost">
                Matikan
              </button>
            </form>
          </div>
        </>
      ) : (
        <form action={createPublicLinkAction}>
          <button type="submit" className="btn w-full">
            Aktifkan Kas Terbuka
          </button>
        </form>
      )}
    </div>
  );
}
