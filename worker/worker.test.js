// Runs the server against a real SQLite database in memory, shaped like Cloudflare D1.
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { handle } from './index.js'
import config from '../site.config.json' with { type: 'json' }
import { strings } from '../src/i18n.js'

function env() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
  const prepare = (sql) => {
    let values = []
    const statement = {
      bind: (...v) => { values = v; return statement },
      first: async () => db.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...values) }),
      run: async () => db.prepare(sql).run(...values),
    }
    return statement
  }
  return { DB: { prepare }, OWNER_KEY: 'test-only-key' }
}

const now = Date.parse('2026-12-28T12:00:00Z')
const call = (e, method, path, body, key) => handle(new Request(`http://test${path}`, {
  method, body: body && JSON.stringify(body), headers: key ? { Authorization: `Bearer ${key}` } : {},
}), e, now)
const owner = (e, method, path, body) => call(e, method, `/api/owner/${path}`, body, 'test-only-key')
const entry = { name: 'Test', phone: '+212 6 00 00 00 00', item: 'velours', size: 'M', day: '2027-06-19' }
const list = async (e) => (await owner(e, 'GET', 'rentals')).json()
const send = (e, more) => call(e, 'POST', '/api/requests', { ...entry, ...more })

test('a request takes its price from the settings', async () => {
  const e = env()
  assert.equal((await send(e, { price: 1 })).status, 201)
  const [r] = await list(e)
  assert.deepEqual([r.phone, r.price, r.item, r.size, r.status], ['0600000000', 500, 'velours', 'M', 'new'])
})

test('chosen pieces are added to the price, pieces of the other side are refused', async () => {
  const e = env()
  assert.equal((await send(e, { item: 'smoking', size: 'L', pieces: ['pantalon', 'chemise', 'pantalon'] })).status, 201)
  assert.equal((await list(e))[0].price, 450)
  assert.deepEqual((await (await send(e, { pieces: ['pantalon'] })).json()).fields, ['pieces'])
})

test('a confirmed outfit is held for three days, other outfits stay free', async () => {
  const e = env()
  await send(e)
  await send(e, { phone: '0600000001', day: '2027-06-21' })
  const [a, b] = await list(e)
  assert.equal((await owner(e, 'PATCH', `rentals/${a.id}`)).status, 200)
  assert.deepEqual(await (await call(e, 'GET', '/api/busy')).json(), [{ item: 'velours', day: '2027-06-19' }])
  assert.equal((await owner(e, 'PATCH', `rentals/${b.id}`)).status, 409)
  assert.equal((await send(e, { phone: '0600000002', day: '2027-06-17' })).status, 409)
  assert.equal((await send(e, { phone: '0600000002', day: '2027-06-22' })).status, 201)
  assert.equal((await send(e, { phone: '0600000003', item: 'mariee' })).status, 201)
  await owner(e, 'DELETE', `rentals/${a.id}`)
  assert.equal((await owner(e, 'PATCH', `rentals/${b.id}`)).status, 200)
  assert.equal((await owner(e, 'PATCH', 'rentals/999')).status, 404)
})

test('each colour is booked on its own, and pieces follow the outfit', async () => {
  const e = env()
  const blue = { item: 'caftan', color: 'bleu' }
  assert.equal((await send(e, blue)).status, 201)
  await owner(e, 'PATCH', `rentals/${(await list(e))[0].id}`)
  assert.equal((await send(e, { ...blue, phone: '0600000001' })).status, 409)
  assert.equal((await send(e, { item: 'caftan', color: 'vert', phone: '0600000002' })).status, 201)
  assert.deepEqual((await (await send(e, { item: 'caftan', color: 'rose' })).json()).fields, ['color'])
  assert.deepEqual((await (await send(e, { item: 'jabador', color: 'noir', pieces: ['pantalon'] })).json()).fields, ['pieces'])
  assert.equal((await send(e, { item: 'jabador', color: 'noir', pieces: ['belgha'], phone: '0600000003' })).status, 201)
})

test('only the owner reads or changes requests', async () => {
  const e = env()
  assert.equal((await call(e, 'GET', '/api/owner/rentals')).status, 401)
  assert.equal((await call(e, 'GET', '/api/owner/rentals', null, 'wrong')).status, 401)
  assert.equal((await call({ DB: e.DB }, 'GET', '/api/owner/rentals', null, '')).status, 401)
})

test('bad or repeated requests are refused, robots are ignored', async () => {
  const e = env()
  const bad = await call(e, 'POST', '/api/requests', { name: ' ', phone: '1', item: 'x', size: 'Z', day: '2027-02-30' })
  assert.deepEqual((await bad.json()).fields, ['item', 'size', 'day', 'name', 'phone'])
  assert.equal((await send(e, { day: '2026-12-28' })).status, 400)
  await send(e, { website: 'spam' })
  assert.equal((await list(e)).length, 0)
  for (let i = 0; i < 3; i++) await send(e)
  assert.equal((await send(e)).status, 429)
})

test('every language has every text and every outfit has its photo', () => {
  for (const l of ['en', 'ar']) assert.deepEqual(Object.keys(strings[l]), Object.keys(strings.fr))
  for (const p of config.pieces) for (const l of ['fr', 'en', 'ar']) assert.ok(p.name[l], p.id)
  for (const o of config.outfits) {
    for (const l of ['fr', 'en', 'ar']) assert.ok(o.name[l], o.id)
    for (const c of o.colors ?? []) for (const l of ['fr', 'en', 'ar']) assert.ok(c.name[l], c.id)
    for (const photo of o.colors?.map((c) => c.photo) ?? [o.photo]) assert.ok(existsSync(new URL(`../public/photos/${photo}.jpg`, import.meta.url)), photo)
  }
})
