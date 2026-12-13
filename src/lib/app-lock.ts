export const LOCK_KEY = "kas-kunci";
export const UNLOCKED_KEY = "kas-terbuka";
/** Aplikasi terkunci lagi bila ditinggalkan lebih lama dari ini (milidetik). */
export const LOCK_GRACE_MS = 30_000;

/** Skrip awal di <head>: sembunyikan isi halaman sampai kunci dibuka (hanya di aplikasi Android). */
export const LOCK_INIT_SCRIPT = `(function(){try{if(window.Capacitor&&window.Capacitor.nativePromise&&localStorage.getItem("${LOCK_KEY}")==="1"&&sessionStorage.getItem("${UNLOCKED_KEY}")!=="1"){document.documentElement.dataset.kunci="1";}}catch(e){}})();`;

export function shouldLockOnStart(enabled: boolean, unlockedThisSession: boolean): boolean {
  return enabled && !unlockedThisSession;
}

export function shouldLockOnResume(enabled: boolean, hiddenMs: number, graceMs: number = LOCK_GRACE_MS): boolean {
  return enabled && hiddenMs >= graceMs;
}
