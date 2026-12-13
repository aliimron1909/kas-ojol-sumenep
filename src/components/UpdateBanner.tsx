"use client";

import { useEffect, useState } from "react";
import { isNewerBuild } from "../lib/changelog";
import UpdateFlow, { bridge, type Latest } from "./UpdateFlow";

const DISMISS_KEY = "kas-pembaruan-ditutup";

/** Hanya muncul di aplikasi Android bila ada APK lebih baru. Unduh dan pasang langsung dari sini. */
export default function UpdateBanner() {
  const [latest, setLatest] = useState<Latest | null>(null);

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

  return <UpdateFlow update={update} onClose={close} />;
}
