/** Pembatas percobaan sederhana (di memori, per instance server). */
export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return {
    check(key: string, now: number): { allowed: boolean; retryAfterMs: number } {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= max) {
        hits.set(key, recent);
        return { allowed: false, retryAfterMs: windowMs - (now - recent[0]) };
      }
      recent.push(now);
      hits.set(key, recent);
      return { allowed: true, retryAfterMs: 0 };
    },
    reset(key: string): void {
      hits.delete(key);
    },
  };
}
