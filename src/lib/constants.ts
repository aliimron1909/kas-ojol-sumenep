export const APP_NAME = "Kas Ojol Sumenep";
export const APP_VERSION = "1.3.1";
export const DEFAULT_MONTHLY_AMOUNT = 5000;
export const INITIAL_BALANCE = 1930000;
export const PLATFORMS = ["gojek", "grab", "shopeefood", "lainnya"] as const;
export type Platform = (typeof PLATFORMS)[number];
export const ROLES = ["bendahara", "ketua", "pengawas", "developer", "anggota"] as const;
export type Role = (typeof ROLES)[number];
