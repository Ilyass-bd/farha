// The server: a Cloudflare Worker with a D1 (SQLite) database. It only handles /api/*.
import { adviceApi } from './advice-api.js'
import { guard } from './guard.js'
import config from '../site.config.json' with { type: 'json' }
import { checkRequest, stockId, today } from '../shared/rules.js'

const day = 86_400_000
const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const sha256 = async (value) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))

/** Compares hashes so the answer time does not reveal the password. */
async function isOwner(request, env) {
  if (!env.OWNER_KEY) return false
  const given = (request.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
  const [a, b] = await Promise.all([sha256(given), sha256(env.OWNER_KEY)])
  return a.reduce((diff, byte, i) => diff | (byte ^ b[i]), 0) === 0
}

const readBody = async (request) => {
  const raw = await request.text()
  if (raw.length > 4_000) return null
  try { return JSON.parse(raw) } catch { return null }
}

async function create(request, env, now) {
  const body = await readBody(request)
  // Robots fill the hidden field; they are told all went well and nothing is saved.
  if (body?.website) return json({ ok: true }, 201)
  const { request: entry, errors } = checkRequest(config, body, now)
  if (errors) return json({ error: 'invalid', fields: errors }, 400)

  // The `item` column holds what is really booked: the outfit in one colour.
  const stock = stockId(entry.item, entry.color)
  const taken = await env.DB.prepare("SELECT id FROM farha_rentals WHERE item = ? AND status = 'confirmed' AND abs(julianday(day) - julianday(?)) < ?").bind(stock, entry.day, config.holdDays).first()
  if (taken) return json({ error: 'taken' }, 409)
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM farha_rentals WHERE phone = ? AND created_at > ?').bind(entry.phone, now - 600_000).first()
  if (recent.n >= 3) return json({ error: 'too-many' }, 429)

  // Personal details are not kept for ever: unanswered requests and past rentals are deleted after six months.
  await env.DB.prepare("DELETE FROM farha_rentals WHERE (status = 'new' AND created_at < ?) OR day < ?").bind(now - 180 * day, today(now - 180 * day)).run()
  await env.DB.prepare('INSERT INTO farha_rentals (created_at, status, item, day, phone, data) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(now, 'new', stock, entry.day, entry.phone, JSON.stringify(entry)).run()
  return json({ ok: true }, 201)
}

// One statement, so two confirmations arriving together cannot promise the same outfit twice.
async function confirm(env, id) {
  const row = await env.DB.prepare(`UPDATE farha_rentals SET status = 'confirmed' WHERE id = ? AND NOT EXISTS (
    SELECT 1 FROM farha_rentals AS other WHERE other.status = 'confirmed' AND other.id <> farha_rentals.id
    AND other.item = farha_rentals.item AND abs(julianday(other.day) - julianday(farha_rentals.day)) < ?) RETURNING id, status`).bind(id, config.holdDays).first()
  if (row) return json(row)
  const exists = await env.DB.prepare('SELECT id FROM farha_rentals WHERE id = ?').bind(id).first()
  return exists ? json({ error: 'taken' }, 409) : json({ error: 'not-found' }, 404)
}

export async function handle(request, env, now = Date.now()) {
  const { pathname } = new URL(request.url)
  const route = `${request.method} ${pathname}`
  if (route === 'POST /api/requests') return create(request, env, now)
  // Visitors only learn which outfit is taken on which day, nothing about who took it.
  if (route === 'GET /api/busy') {
    const { results } = await env.DB.prepare("SELECT item, day FROM farha_rentals WHERE status = 'confirmed' AND day >= ? ORDER BY day").bind(today(now - config.holdDays * day)).all()
    return json(results)
  }

  if (pathname.startsWith('/api/owner/')) {
    if (!(await isOwner(request, env))) return json({ error: 'password' }, 401)
    if (route === 'GET /api/owner/rentals') {
      const { results } = await env.DB.prepare('SELECT id, status, data FROM farha_rentals ORDER BY day, id LIMIT 500').all()
      return json(results.map((r) => ({ ...JSON.parse(r.data), id: r.id, status: r.status })))
    }
    const one = route.match(/^(PATCH|DELETE) \/api\/owner\/rentals\/(\d+)$/)
    if (one?.[1] === 'PATCH') return confirm(env, Number(one[2]))
    if (one) {
      await env.DB.prepare('DELETE FROM farha_rentals WHERE id = ?').bind(Number(one[2])).run()
      return json({ ok: true })
    }
  }
  return json({ error: 'not-found' }, 404)
}

// The advice chat touches neither the database nor the owner area.
export default { fetch: (request, env) => new URL(request.url).pathname === '/api/advice' ? adviceApi(request, env) : guard('farha', request, env, () => handle(request, env)) }
