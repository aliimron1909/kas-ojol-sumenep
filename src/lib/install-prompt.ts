export type InstallMode = "apk" | "ios" | "none";

/**
 * Saran pasang aplikasi bagi pengunjung web.
 * Android di browser: unduh APK rilis terbaru. iPhone: tambahkan ke layar utama. Selain itu, tanpa saran.
 * Tidak ada saran di dalam aplikasi Android maupun saat sudah dibuka sebagai aplikasi terpasang (PWA).
 */
export function installMode(userAgent: string, isNativeApp: boolean, isStandalone: boolean): InstallMode {
  if (isNativeApp || isStandalone) return "none";
  if (/android/i.test(userAgent)) return "apk";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  return "none";
}
