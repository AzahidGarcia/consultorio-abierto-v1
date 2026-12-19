/**
 * Simple in-memory IP-based rate limiter. Sufficient for single-instance
 * deployments. For multi-instance / serverless, replace with Upstash or
 * Supabase-backed counter.
 */

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

export interface RateLimitOptions {
  key: string
  max: number
  windowMs: number
}

export function rateLimit({
  key,
  max,
  windowMs,
}: RateLimitOptions): { ok: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  // Limpieza ocasional de cubetas vencidas, para que el Map no crezca
  // sin límite con cada IP nueva.
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt < now) buckets.delete(k)
  }
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt < now) {
    const fresh = { count: 1, resetAt: now + windowMs }
    buckets.set(key, fresh)
    return { ok: true, remaining: max - 1, resetAt: fresh.resetAt }
  }
  if (bucket.count >= max) {
    return { ok: false, remaining: 0, resetAt: bucket.resetAt }
  }
  bucket.count += 1
  return { ok: true, remaining: max - bucket.count, resetAt: bucket.resetAt }
}

export function getClientIp(request: Request): string {
  const xf = request.headers.get('x-forwarded-for') || ''
  return (
    xf.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    '0.0.0.0'
  )
}
