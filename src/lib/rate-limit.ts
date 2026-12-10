import "server-only";

/**
 * Fixed-window in-memory limiter. Good for a single Node process (this app runs as
 * one `next start`); swap for Redis if the app is ever scaled horizontally.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function hit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterMs: 0 };
  }
  bucket.count += 1;
  return { allowed: bucket.count <= limit, retryAfterMs: bucket.resetAt - now };
}

export function isLimited(key: string, limit: number) {
  const bucket = buckets.get(key);
  return !!bucket && bucket.resetAt > Date.now() && bucket.count >= limit
    ? { limited: true, retryAfterMs: bucket.resetAt - Date.now() }
    : { limited: false, retryAfterMs: 0 };
}

export function reset(key: string) {
  buckets.delete(key);
}

// Keep memory bounded.
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}, 60_000).unref?.();
