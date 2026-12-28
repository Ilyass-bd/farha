import { useEffect, useState } from 'react'
import config from '../site.config.json'
import { clash, colorOf, photoOf, piecesFor, stockId, today, totalPrice, whatsappUrl } from '../shared/rules.js'
import { dayName, money, strings } from './i18n.js'
import Request from './Request.jsx'
import Owner from './Owner.jsx'
import Ask from './Ask.jsx'

const languages = { fr: ['FR', 'Français'], en: ['EN', 'English'], ar: ['ع', 'العربية'] }
const read = (key) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key, value) => { try { localStorage.setItem(key, value) } catch { /* private browsing */ } }
const firstLang = () => [read('farha-lang'), ...navigator.languages].map((c) => c?.slice(0, 2)).find((c) => strings[c]) ?? 'fr'
// With no saved choice, the page follows the phone's light or dark setting.
const firstDark = () => (read('farha-theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark'
const tel = `tel:${config.phone.replaceAll(' ', '')}`

export default function App() {
  const [lang, setLang] = useState(firstLang)
  const [dark, setDark] = useState(firstDark)
  const [hash, setHash] = useState(location.hash)
  const [who, setWho] = useState('women')
  const [id, setId] = useState(config.outfits[0].id)
  // What the picture shows comes ticked, and can be unticked.
  const [picked, setPicked] = useState(config.outfits[0].start ?? [])
  const [color, setColor] = useState(config.outfits[0].colors?.[0].id)
  const [day, setDay] = useState('')
  const [busy, setBusy] = useState([])
  const [signing, setSigning] = useState(false)
  const t = strings[lang]
  const outfit = config.outfits.find((o) => o.id === id)
  const tomorrow = today(Date.now() + 86_400_000)
  const booked = (key) => day >= tomorrow && busy.some((b) => b.item === key && clash(b.day, day, config.holdDays))
  // In the list, an outfit is taken only when every one of its colours is.
  const isTaken = (o) => (o.colors ? o.colors.every((c) => booked(stockId(o.id, c.id))) : booked(o.id))
  const taken = booked(stockId(outfit.id, color))
  const status = (no) => day >= tomorrow && <span className={no ? 'tag no' : 'tag ok'}>{no ? t.taken : t.free}</span>
  // Without the list the page still works: the server refuses a taken date.
  const loadBusy = () => fetch('/api/busy').then((r) => (r.ok ? r.json() : [])).then(setBusy).catch(() => {})
  useEffect(() => { loadBusy() }, [])

  const pick = (next) => {
    const o = config.outfits.find((x) => x.id === next)
    setId(next)
    setPicked(o.start ?? [])
    setColor(o.colors?.[0].id)
  }
  const pickWho = (value) => { setWho(value); pick(config.outfits.find((o) => o.for === value).id) }
  const pieces = piecesFor(config, outfit)
  const full = pieces.filter((p) => p.full).map((p) => p.id)
  const toggle = (piece) => setPicked(picked.includes(piece) ? picked.filter((p) => p !== piece) : [...picked, piece])

  useEffect(() => {
    const follow = () => { setHash(location.hash); setSigning(false) }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.title = `${config.name[lang]}, ${t.tagline}`
  }, [lang, t])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  }, [dark])

  const tools = (
    <div className="tools">
      <div role="group" aria-label={t.language} className="languages" dir="ltr">
        {Object.entries(languages).map(([code, [label, full]]) => <button key={code} lang={code} aria-label={full} aria-pressed={lang === code} onClick={() => { setLang(code); write('farha-lang', code) }}>{label}</button>)}
      </div>
      <button className="theme" aria-label={t.darkMode} aria-pressed={dark} onClick={() => { setDark(!dark); write('farha-theme', dark ? 'light' : 'dark') }}>{dark ? '☀' : '☾'}</button>
    </div>
  )

  if (hash === '#/owner') return <Owner t={t} lang={lang} tools={tools} />

  return (
    <>
      <header className="wrap top">
        <span className="brand"><img src="/logo.svg" alt="" width="32" height="32" /><span>{config.name[lang]}</span></span>
        {tools}
      </header>

      <main className="wrap">
        {signing ? (
          <Request t={t} lang={lang} outfit={outfit} color={color} picked={picked} day={day} setDay={setDay} taken={taken} reload={loadBusy} back={() => setSigning(false)} />
        ) : (
          <>
            <div className="who" role="group" aria-label={t.whoFor}>
              {['women', 'men'].map((w) => <button key={w} aria-pressed={who === w} onClick={() => pickWho(w)}>{t[w]}</button>)}
            </div>
            <div className="show">
              <figure className={outfit.colors ? 'hero whole' : 'hero'} key={stockId(outfit.id, color)}>
                <img src={`/photos/${photoOf(outfit, color)}.jpg`} alt={[outfit.name[lang], colorOf(outfit, color)?.name[lang]].filter(Boolean).join(', ')} width="800" height="1000" />
                <figcaption><h1>{outfit.name[lang]}</h1></figcaption>
              </figure>
              <div>
                {outfit.colors && (
                  <fieldset className="colors">
                    <legend>{t.color} <strong>{colorOf(outfit, color).name[lang]}</strong></legend>
                    {outfit.colors.map((c) => <button key={c.id} type="button" aria-label={c.name[lang]} aria-pressed={c.id === color} onClick={() => setColor(c.id)}><span style={{ background: c.hex }} /></button>)}
                  </fieldset>
                )}
                <dl className="facts" aria-live="polite">
                  <div><dt>{t.perDays.replace('{d}', config.holdDays)}</dt><dd><bdi>{money(totalPrice(config, outfit, outfit.start ?? []), lang)}</bdi></dd></div>
                  <div><dt>{t.sizes}</dt><dd><bdi dir="ltr">{outfit.sizes.join(' ')}</bdi></dd></div>
                </dl>
                <fieldset className="pieces">
                  <legend>{t.compose}</legend>
                  <button type="button" className="button line wide" onClick={() => setPicked([...new Set([...picked, ...full])])}>{who === 'men' && !outfit.group ? t.fullMen : t.fullWomen}</button>
                  {pieces.map((p) => (
                    <label key={p.id}>
                      <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} />
                      <span>{p.name[lang]}</span>
                      <bdi>+ {money(p.price, lang)}</bdi>
                    </label>
                  ))}
                  <p className="total" aria-live="polite"><span>{t.total}</span><strong><bdi>{money(totalPrice(config, outfit, picked), lang)}</bdi></strong></p>
                  <p className="muted">{t.alter}</p>
                </fieldset>
                <label className="date">{t.question} <strong>{t.questionBold}</strong>
                  <input type="date" min={tomorrow} value={day} onChange={(e) => setDay(e.target.value)} />
                </label>
                <p className="muted" aria-live="polite">{day >= tomorrow ? <>{dayName(day, lang)}. {status(taken)}</> : t.pickDay}</p>
                <button className="button wide" disabled={taken} onClick={() => { setSigning(true); window.scrollTo(0, 0) }}>{t.reserve}</button>

                <h2>{t.outfits}</h2>
                <ul className="rail">
                  {config.outfits.filter((o) => o.for === who).map((o) => (
                    <li key={o.id}>
                      <button aria-pressed={o.id === id} onClick={() => { pick(o.id); document.querySelector('.hero').scrollIntoView({ block: 'nearest' }) }}>
                        <img src={`/photos/${photoOf(o)}.jpg`} alt="" width="300" height="375" loading="lazy" />
                        <span>{o.name[lang]}</span>
                        <b><bdi>{money(totalPrice(config, o, o.start ?? []), lang)}</bdi></b>
                        {status(isTaken(o))}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}

        <Ask t={t} />

        <img className="banner" src="/photos/broderie.jpg" alt="" width="800" height="300" loading="lazy" />
        <section className="info">
          <div>
            <h2>{t.how}</h2>
            <ol>{[t.step1, t.step2, t.step3].map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
          <div>
            <h2>{t.open}</h2>
            <p>{config.address[lang]}</p>
            <div className="actions">
              <a className="button line" href={tel}>{t.call} <bdi dir="ltr">{config.phone}</bdi></a>
              <a className="button line" href={whatsappUrl(config.whatsappNumber, t.hello)} target="_blank" rel="noreferrer">WhatsApp</a>
            </div>
          </div>
        </section>
      </main>
      <footer className="wrap"><p>{t.sample}</p>
        <p>{t.photos} <a href="https://unsplash.com">Unsplash</a> · {t.aiPhotos}</p><a href="#/owner">{t.owner}</a>
        {config.credit.show && <p className="made">{t.likeIt} <a href={whatsappUrl(config.credit.whatsapp, t.likeItMessage.replace('{site}', config.name[lang]))} target="_blank" rel="noreferrer"><span><bdi>{config.credit.name}</bdi> · WhatsApp</span></a></p>}</footer>
    </>
  )
}
