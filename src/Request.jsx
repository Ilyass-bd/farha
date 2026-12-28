import { useEffect, useRef, useState } from 'react'
import config from '../site.config.json'
import { checkRequest, colorOf, photoOf, today, totalPrice, whatsappUrl } from '../shared/rules.js'
import { dayName, money } from './i18n.js'

export default function Request({ t, lang, outfit, color, picked, day, setDay, taken, reload, back }) {
  const [form, setForm] = useState({ size: '', name: '', phone: '', website: '' })
  const [errors, setErrors] = useState([])
  const [state, setState] = useState('edit')
  const heading = useRef(null)
  useEffect(() => { heading.current.focus({ preventScroll: true }) }, [state === 'ok'])
  const field = (name) => ({ name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), 'aria-invalid': errors.includes(name) || undefined, 'aria-describedby': errors.includes(name) ? `err-${name}` : undefined })
  const problem = (name) => errors.includes(name) && <span className="error" id={`err-${name}`}>{t.errors[name]}</span>
  const tomorrow = today(Date.now() + 86_400_000)

  async function send(e) {
    e.preventDefault()
    const body = { ...form, item: outfit.id, color, pieces: picked, day }
    const found = form.website ? [] : checkRequest(config, body).errors ?? []
    setErrors(found)
    if (found.length || taken) return e.target.querySelector(`[name="${found[0] ?? 'day'}"]`)?.focus()
    setState('sending')
    try {
      const reply = await fetch('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (reply.status === 409) { await reload(); setState('edit') } else setState(reply.ok ? 'ok' : reply.status === 429 ? 'tooMany' : 'failed')
    } catch {
      setState('failed')
    }
  }

  return (
    <section className="request">
      <button className="link" onClick={back}>{t.back}</button>
      <h1 ref={heading} tabIndex={-1} role={state === 'ok' ? 'status' : undefined}>{state === 'ok' ? t.ok : t.almost} <strong>{state === 'ok' ? t.okBold : t.almostBold}</strong></h1>
      <p className="chosen"><img src={`/photos/${photoOf(outfit, color)}.jpg`} alt="" width="56" height="70" /><b>{outfit.name[lang]}<small>{[colorOf(outfit, color)?.name[lang], ...config.pieces.filter((p) => picked.includes(p.id)).map((p) => p.name[lang])].filter(Boolean).join(', ')}</small></b><bdi>{money(totalPrice(config, outfit, picked), lang)}</bdi></p>
      {state === 'ok' ? (
        <>
          <p className="after">{dayName(day, lang)}. {t.okText}</p>
          <button className="button" onClick={back}>{t.site}</button>
        </>
      ) : (
        <form onSubmit={send} noValidate>
          <fieldset aria-describedby={errors.includes('size') ? 'err-size' : undefined}>
            <legend>{t.size}</legend>
            <div className="sizes">{outfit.sizes.map((s) => <label key={s}><input type="radio" name="size" value={s} checked={form.size === s} onChange={() => setForm({ ...form, size: s })} />{s}</label>)}</div>
            {problem('size')}
          </fieldset>
          <label>{t.day}<input type="date" name="day" min={tomorrow} value={day} onChange={(e) => setDay(e.target.value)} aria-invalid={errors.includes('day') || undefined} />{problem('day')}
            <span aria-live="polite" className={taken ? 'error' : 'muted'}>{day >= tomorrow && `${dayName(day, lang)}. ${taken ? t.takenText : t.freeText}`}</span>
          </label>
          <label>{t.name}<input autoComplete="name" {...field('name')} />{problem('name')}</label>
          <label>{t.phone}<input type="tel" dir="ltr" autoComplete="tel" placeholder="06 12 34 56 78" {...field('phone')} />{problem('phone')}</label>
          <label className="trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" {...field('website')} /></label>
          {['failed', 'tooMany'].includes(state) && <p className="error" role="alert">{t[state]} <a href={whatsappUrl(config.whatsappNumber, t.hello)}>WhatsApp</a></p>}
          <p className="muted">{t.noPay}</p>
          <button className="button" disabled={state === 'sending'}>{state === 'sending' ? t.sending : t.send}</button>
        </form>
      )}
    </section>
  )
}
