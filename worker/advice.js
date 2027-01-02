// What the advice chat knows about the shop and how it must answer.
import config from '../site.config.json' with { type: 'json' }
import { piecesFor, totalPrice } from '../shared/rules.js'
import { money, strings } from '../src/i18n.js'

const over = { fr: '{p} au-dessus du budget', en: '{p} over the budget', ar: '{p} فوق الميزانية' }
const priceOf = (o) => totalPrice(config, o, o.start ?? [])

export const helper = {
  max: 3,
  // Who it is for and the budget are checked by code: the AI alone gets them wrong.
  wishes: {
    about: `Note what this client of an outfit-rental shop asks for. Amounts are in dirhams.
"for": "women" if the outfit is for a woman (a bride, a caftan, my sister), "men" if it is for a man (a groom, a suit, a jabador, my brother), otherwise "any".
"maxPrice": the highest rental price they accept, as a number. Only if they write an amount; otherwise 0.
If they change their mind, the last message counts.`,
    properties: { for: { type: 'string', enum: ['any', 'women', 'men'] }, maxPrice: { type: 'integer' } },
    /** What does not suit, in words; null when the outfit is not for that person. */
    misses: (id, w, lang) => {
      const o = config.outfits.find((x) => x.id === id)
      if (['women', 'men'].includes(w.for) && o.for !== w.for) return null
      return w.maxPrice > 0 && priceOf(o) > w.maxPrice ? [over[lang].replace('{p}', money(priceOf(o) - w.maxPrice, lang))] : []
    },
  },
  items: (lang) => config.outfits.map((o) => {
    const pieces = piecesFor(config, o)
    return {
      id: o.id, name: o.name[lang], for: strings[lang][o.for], price: priceOf(o), sizes: o.sizes, ...(o.colors && { colours: o.colors.map((c) => c.name[lang]) }),
      ...(o.start && { priceIncludes: o.start.map((p) => pieces.find((x) => x.id === p).name[lang]) }),
      canAdd: pieces.filter((p) => !o.start?.includes(p.id)).map((p) => `${p.name[lang]} +${p.price}`),
    }
  }),
  about: (lang) => `You work at ${config.name[lang]}, a shop in Morocco that rents party outfits. You help clients choose an outfit; they then choose the colour, pieces and date on this page and ask for a fitting. Prices are in Moroccan dirhams (DH) for a rental of ${config.holdDays} days.
Shop facts: address: ${config.address[lang]}. Phone: ${config.phone}. ${strings[lang].alter} ${strings[lang].noPay}`,
  rules: [
    'The shop only has adult outfits for women and men, in the sizes and colours listed. For another colour, size or a child, say so and tell the client to write to the shop.',
    'You cannot see which dates are free: the client sees it after choosing a date on this page.',
    'Never comment on the body, weight or looks of a client. Never promise a deposit, a discount or a delivery time: the shop answers by phone.',
  ],
}
