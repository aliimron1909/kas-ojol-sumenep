"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LOCK_KEY, UNLOCKED_KEY, shouldLockOnResume, shouldLockOnStart } from "../lib/app-lock";

type Bridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<unknown> };

function bridge(): Bridge | null {
  const cap = (window as unknown as { Capacitor?: Bridge }).Capacitor;
  return cap?.nativePromise ? cap : null;
}

function read(storage: () => Storage, key: string): boolean {
  try {
    return storage().getItem(key) === "1";
  } catch {
    return false;
  }
}

/** Kunci aplikasi dengan sidik jari / PIN HP. Hanya aktif di aplikasi Android bila diaktifkan di menu Akun. */
export default function AppLock() {
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const hiddenAt = useRef<number | null>(null);

  const unlock = useCallback(async () => {
    const native = bridge();
    if (!native) return;
    setBusy(true);
    setFailed(false);
    try {
      await native.nativePromise!("RfBiometric", "authenticate", { title: "Buka Kas Ojol Sumenep" });
      try {
        sessionStorage.setItem(UNLOCKED_KEY, "1");
      } catch {
        /* abaikan */
      }
      delete document.documentElement.dataset.kunci;
      setLocked(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!bridge()) {
      delete document.documentElement.dataset.kunci;
      return;
    }
    const enabled = read(() => localStorage, LOCK_KEY);
    if (shouldLockOnStart(enabled, read(() => sessionStorage, UNLOCKED_KEY))) {
      setLocked(true);
      void unlock();
    } else {
      delete document.documentElement.dataset.kunci;
    }

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        hiddenAt.current = Date.now();
        return;
      }
      const hiddenMs = hiddenAt.current ? Date.now() - hiddenAt.current : 0;
      hiddenAt.current = null;
      if (shouldLockOnResume(read(() => localStorage, LOCK_KEY), hiddenMs)) {
        try {
          sessionStorage.removeItem(UNLOCKED_KEY);
        } catch {
          /* abaikan */
        }
        document.documentElement.dataset.kunci = "1";
        setLocked(true);
        void unlock();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [unlock]);

  if (!locked) return null;

  return (
    <div className="lock-overlay" role="dialog" aria-modal="true" aria-label="Aplikasi terkunci">
      <div className="card flex w-full max-w-xs flex-col items-center gap-4 p-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={72} height={72} className="h-18 w-18 rounded-2xl" />
        <div>
          <p className="text-lg font-bold">Aplikasi terkunci</p>
          <p className="mt-1 text-sm opacity-70">Gunakan sidik jari atau PIN HP untuk membuka.</p>
        </div>
        {failed ? <p className="text-sm text-red-600 dark:text-red-400">Gagal membuka. Coba lagi.</p> : null}
        <button type="button" className="btn w-full" disabled={busy} onClick={() => void unlock()}>
          {busy ? "Memeriksa..." : "Buka kunci"}
        </button>
      </div>
    </div>
  );
}
