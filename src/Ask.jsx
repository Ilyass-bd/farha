import { useState } from 'react'
import config from '../site.config.json'
import { whatsappUrl } from '../shared/rules.js'

/** For a client who did not find the outfit they had in mind: their words go to the shop on WhatsApp. */
export default function Ask({ t }) {
  const [wish, setWish] = useState('')
  const message = [t.askHello, wish.trim()].filter(Boolean).join(' ')
  return (
    <section className="ask" aria-labelledby="ask">
      <h2 id="ask">{t.askTitle}</h2>
      <p className="muted">{t.askText}</p>
      <label>{t.askLabel}
        <textarea rows="3" maxLength="300" placeholder={t.askExample} value={wish} onChange={(e) => setWish(e.target.value)} />
      </label>
      <div className="actions">
        <a className="button" href={whatsappUrl(config.whatsappNumber, message)} target="_blank" rel="noreferrer">{t.askSend}</a>
        <a className="button line" href={`tel:${config.phone.replaceAll(' ', '')}`}>{t.call}</a>
      </div>
    </section>
  )
}
