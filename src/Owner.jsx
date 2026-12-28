import { useCallback, useEffect, useState } from 'react'
import config from '../site.config.json'
import { colorOf, whatsappUrl } from '../shared/rules.js'
import { dayName, money } from './i18n.js'

const savedKey = () => { try { return sessionStorage.getItem('farha-key') ?? '' } catch { return '' } }

export default function Owner({ t, lang, tools }) {
  const [key, setKey] = useState(savedKey)
  const [typed, setTyped] = useState('')
  const [list, setList] = useState(null)
  const [error, setError] = useState('')

  const api = useCallback((path, options) => fetch(`/api/owner/${path}`, { ...options, headers: { Authorization: `Bearer ${key}` } }), [key])
  const load = useCallback(async () => {
    if (!key) return
    try {
      const reply = await api('rentals')
      if (reply.status === 401) { setKey(''); setError(t.wrong); return }
      if (reply.status === 429) { setKey(''); setError(t.lockedOut); return }
      if (!reply.ok) throw new Error()
      setList(await reply.json())
      setError('')
      try { sessionStorage.setItem('farha-key', key) } catch { /* ignore */ }
    } catch { setError(t.loadError) }
  }, [api, key, t])
  useEffect(() => { load(); const timer = setInterval(load, 20000); return () => clearInterval(timer) }, [load])

  async function change(id, method) {
    try {
      const reply = await api(`rentals/${id}`, { method })
      if (reply.status === 409) { window.alert(t.already); return }
      if (!reply.ok) throw new Error()
      await load()
    } catch { setError(t.loadError) }
  }
  const remove = (s) => window.confirm(t.confirmRemove.replace('{n}', s.name)) && change(s.id, 'DELETE')

  if (!key) return (
    <main className="wrap signin">
      {tools}
      <h1>{t.owner}</h1>
      <form onSubmit={(e) => { e.preventDefault(); setError(''); setKey(typed) }}>
        <label>{t.password}<input type="password" autoComplete="current-password" value={typed} onChange={(e) => setTyped(e.target.value)} required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button">{t.signIn}</button>
      </form>
      <p><a href="#">{t.site}</a></p>
    </main>
  )

  const all = list ?? []
  const waiting = all.filter((s) => s.status === 'new')
  const bookings = all.filter((s) => s.status === 'confirmed')
  const outfit = (id, color) => {
    const o = config.outfits.find((x) => x.id === id)
    return o ? [o.name[lang], colorOf(o, color)?.name[lang]].filter(Boolean).join(', ') : id
  }
  const card = (s) => (
    <>
      <p className="when">{dayName(s.day, lang)}</p>
      <p><strong><bdi>{s.name}</bdi></strong><br />{outfit(s.item, s.color)}, {t.size} {s.size}{config.pieces.filter((p) => s.pieces?.includes(p.id)).map((p) => ` + ${p.name[lang]}`)}, <bdi>{money(s.price, lang)}</bdi></p>
      <div className="actions">
        <a className="button line" href={`tel:${s.phone}`} dir="ltr">{s.phone}</a>
        <a className="button line" href={whatsappUrl(`212${s.phone.slice(1)}`, '')} target="_blank" rel="noreferrer">WhatsApp</a>
      </div>
    </>
  )
  const column = (id, title, rows, empty, Title) => (
    <section aria-labelledby={id}>
      <Title id={id}>{title} ({rows.length})</Title>
      {!rows.length && <p className="muted">{empty}</p>}
      <ul className="people">
        {rows.map((s) => (
          <li key={s.id}>
            {card(s)}
            {s.status === 'new' ? (
              <div className="actions">
                <button className="button" onClick={() => change(s.id, 'PATCH')}>{t.confirm}</button>
                <button className="button line" onClick={() => remove(s)}>{t.remove}</button>
              </div>
            ) : <button className="link" onClick={() => remove(s)}>{t.remove}</button>}
          </li>
        ))}
      </ul>
    </section>
  )

  return (
    <main className="wrap owner">
      <div className="ownerhead">
        <a href="#">{t.site}</a>
        <button className="link" onClick={() => { try { sessionStorage.removeItem('farha-key') } catch { /* ignore */ } setKey(''); setList(null); setTyped('') }}>{t.signOut}</button>
        {tools}
      </div>
      {error && <p className="error" role="alert">{error} <button className="link" onClick={load}>{t.retry}</button></p>}
      {!list && !error && <p role="status">{t.loading}</p>}
      {list && <div className="columns">
        {column('requests', t.requests, waiting, t.noRequests, 'h1')}
        {column('bookings', t.bookings, bookings, t.noBookings, 'h2')}
      </div>}
    </main>
  )
}
