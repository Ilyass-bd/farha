// What the search bar can find: the outfits. `text` holds every language, because clients mix them.
import config from '../site.config.json' with { type: 'json' }
import { photoOf, totalPrice } from '../shared/rules.js'
import { money, strings } from './i18n.js'

const all = (text) => Object.values(text).join(' ')
/** Other words people use for the same outfit. */
const also = { caftan: 'kaftan takchita تكشيطة', velours: 'kaftan takchita bleu blue أزرق', mariee: 'wedding dress bride robe blanche زفاف', costume: 'suit smoking طقم', jabador: 'djellaba traditionnel traditional تقليدي', smoking: 'costume suit tuxedo' }

export const entries = (lang) => {
  const t = strings[lang]
  return config.outfits.map((o) => ({
    id: o.id, name: o.name[lang], price: money(totalPrice(config, o, o.start ?? []), lang), photo: `photos/${photoOf(o)}.jpg`,
    info: [t[o.for], o.colors?.map((c) => c.name[lang]).join(', '), `${t.sizes} ${o.sizes.join(' ')}`].filter(Boolean).join('. '),
    text: `${all(o.name)} ${Object.values(strings).map((s) => s[o.for]).join(' ')} ${(o.colors ?? []).map((c) => all(c.name)).join(' ')} ${also[o.id] ?? ''}`,
  }))
}
