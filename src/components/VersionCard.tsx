"use client";

import Link from "next/link";
import { useState } from "react";
import { isNewerBuild } from "../lib/changelog";
import UpdateFlow, { bridge, type Latest } from "./UpdateFlow";

type Status = "diam" | "memeriksa" | "terbaru" | "tersedia" | "galat" | "bukan-aplikasi";

/** Versi aplikasi dan tombol cek pembaruan manual (unduh dan pasang langsung di aplikasi Android). */
export default function VersionCard({ version }: { version: string }) {
  const [status, setStatus] = useState<Status>("diam");
  const [latest, setLatest] = useState<Latest | null>(null);

  async function check() {
    const native = bridge();
    if (!native) {
      setStatus("bukan-aplikasi");
      return;
    }
    setStatus("memeriksa");
    try {
      const info = (await native.nativePromise!("RfApp", "getInfo", {})) as { versionCode?: number };
      const res = await fetch("/api/pembaruan", { cache: "no-store" });
      if (!res.ok) throw new Error("gagal");
      const data = (await res.json()) as { latest: Latest | null };
      if (data.latest && isNewerBuild(Number(info.versionCode), data.latest.versionCode)) {
        setLatest(data.latest);
        setStatus("tersedia");
      } else {
        setStatus("terbaru");
      }
    } catch {
      setStatus("galat");
    }
  }

  return (
    <section className="card flex flex-col gap-3 p-4 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span>Versi aplikasi {version}</span>
        <Link href="/changelog" className="btn-ghost">
          Apa yang baru
        </Link>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="opacity-80">
          {status === "memeriksa"
            ? "Memeriksa..."
            : status === "terbaru"
              ? "Sudah versi terbaru."
              : status === "galat"
                ? "Gagal memeriksa. Periksa koneksi lalu coba lagi."
                : status === "bukan-aplikasi"
                  ? "Pembaruan manual hanya ada di aplikasi Android. Di browser, halaman otomatis terbaru."
                  : status === "tersedia"
                    ? "Ada pembaruan."
                    : "Periksa apakah ada versi baru."}
        </span>
        {status !== "tersedia" ? (
          <button type="button" className="btn-ghost shrink-0" disabled={status === "memeriksa"} onClick={() => void check()}>
            Cek pembaruan
          </button>
        ) : null}
      </div>
      {status === "tersedia" && latest ? <UpdateFlow update={latest} bare /> : null}
    </section>
  );
}
