/**
 * Minimal test runner — prints PASS/FAIL table, exits non-zero on failure.
 */

export const results = []

export function pass(name) {
  results.push({ ok: true, name })
  console.log(`  [PASS] ${name}`)
}

export function fail(name, reason = '') {
  results.push({ ok: false, name, reason })
  console.log(`  [FAIL] ${name}${reason ? ` — ${reason}` : ''}`)
}

export function summary() {
  const passed = results.filter((r) => r.ok).length
  const failed = results.filter((r) => !r.ok).length
  console.log('\n══════════════════════════')
  console.log(`RESULTADO: ${passed} PASS / ${failed} FAIL`)
  console.log('══════════════════════════\n')
  if (failed > 0) {
    console.log('Fallos:')
    results.filter((r) => !r.ok).forEach((r) => console.log(`  ✗ ${r.name}: ${r.reason}`))
    process.exit(1)
  }
  process.exit(0)
}

/**
 * Authenticate with the portal and return the session cookie string.
 * Uses the /api/auth/session endpoint (Next.js server action flow).
 * Falls back to direct Supabase signIn if available.
 */
export async function getSessionCookie(baseUrl, username, password) {
  // Use the login form action — POST to /api/auth/login-json (custom endpoint)
  // For now we call the Supabase REST API directly via service key to get a JWT,
  // then pass it as Bearer in subsequent requests.
  // (The portal validates cookies; for API tests we use direct Supabase auth.)
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_KEY

  // Step 1: Resolve username → email via profiles (requires service key)
  const profileRes = await fetch(
    `${supabaseUrl}/rest/v1/profiles?username=eq.${encodeURIComponent(username)}&select=email`,
    { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } },
  )
  if (!profileRes.ok) throw new Error(`Cannot resolve username ${username}`)
  const profiles = await profileRes.json()
  if (!profiles.length) throw new Error(`User ${username} not found`)
  const email = profiles[0].email

  // Step 2: Sign in
  const authRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: serviceKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!authRes.ok) {
    const err = await authRes.json().catch(() => ({}))
    throw new Error(`Auth failed for ${username}: ${err.error_description || authRes.status}`)
  }
  const { access_token } = await authRes.json()
  return access_token
}

/**
 * Make an authenticated request to the portal's API.
 * Passes the JWT as Authorization: Bearer header.
 * NOTE: The portal uses cookie-based sessions for Next.js server actions.
 * For pure API routes (/api/*) that use getProfile() → createServerClient(),
 * the JWT must be in the cookie. This helper sets both.
 */
/**
 * Nombre de la cookie de sesión de Supabase. Se deriva del SUPABASE_URL
 * igual que lo hace @supabase/ssr: `sb-<ref>-auth-token`, donde <ref> es el
 * primer segmento del host (p. ej. "abcd1234" en https://abcd1234.supabase.co).
 */
export function authCookieName(supabaseUrl = process.env.SUPABASE_URL) {
  if (!supabaseUrl) throw new Error('Missing env var: SUPABASE_URL')
  const ref = new URL(supabaseUrl).hostname.split('.')[0]
  return `sb-${ref}-auth-token`
}

export async function apiRequest(baseUrl, path, { method = 'GET', body, token } = {}) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Cookie: `${authCookieName()}=${token}` } : {}),
    },
    redirect: 'manual',
  }
  if (body) opts.body = JSON.stringify(body)
  return fetch(`${baseUrl}${path}`, opts)
}

export function env(name) {
  const v = process.env[name]
  if (!v) throw new Error(`Missing env var: ${name}`)
  return v
}
