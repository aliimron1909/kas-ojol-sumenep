"use client";

import { useState } from "react";

export default function ReceiptActions({ text, waUrl }: { text: string; waUrl: string | null }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={copy} className="btn">
        {copied ? "Tersalin!" : "Salin Bukti WA"}
      </button>
      {waUrl ? (
        <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn text-center">
          Kirim WA
        </a>
      ) : (
        <p className="text-center text-xs opacity-70">Nomor WhatsApp anggota belum diisi, jadi tombol Kirim WA tidak tersedia.</p>
      )}
    </div>
  );
}
