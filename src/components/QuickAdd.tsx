"use client";

import Link from "next/link";
import { useState } from "react";

/** Tombol + di pojok kanan bawah dengan pilihan kas masuk dan kas keluar. */
export default function QuickAdd() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed right-4 z-30 flex flex-col items-end gap-2" style={{ bottom: "calc(6rem + var(--sab))" }}>
      {open ? (
        <>
          <Link href="/kas-keluar/baru" className="fab-item" onClick={() => setOpen(false)}>
            Kas keluar
          </Link>
          <Link href="/kas-masuk/baru" className="fab-item" onClick={() => setOpen(false)}>
            Kas masuk
          </Link>
        </>
      ) : null}
      <button
        type="button"
        aria-label={open ? "Tutup menu tambah" : "Tambah transaksi"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="fab"
      >
        <span className={`inline-block text-3xl leading-none transition-transform ${open ? "rotate-45" : ""}`}>+</span>
      </button>
    </div>
  );
}
