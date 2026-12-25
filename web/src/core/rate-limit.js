// Sliding-window in-memory rate limiter for API routes

const buckets = new Map();

/**
 * @param {Request} request
 * @param {{ keyPrefix?: string, limit?: number, windowMs?: number }} options
 * @returns {{ allowed: boolean, remaining: number, retryAfterSec: number }}
 */
export function checkRateLimit(request, options = {}) {
  const { keyPrefix = "api", limit = 120, windowMs = 60_000 } = options;
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";
  const key = `${keyPrefix}:${ip}`;

  const now = Date.now();
  const windowStart = now - windowMs;
  let timestamps = buckets.get(key) || [];
  timestamps = timestamps.filter((t) => t > windowStart);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, timestamps);
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  timestamps.push(now);
  buckets.set(key, timestamps);

  // Periodic cleanup to prevent unbounded memory growth
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.length === 0 || v[v.length - 1] <= windowStart) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true, remaining: limit - timestamps.length, retryAfterSec: 0 };
}

export function rateLimitResponse(retryAfterSec) {
  return Response.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  );
}
