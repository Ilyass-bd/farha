// Rules used by both the page and the server.

/** Moroccan mobile or landline, written 06…, +212 6… or 00212 6…; returns 0XXXXXXXXX or null. */
export function cleanPhone(value) {
  const digits = String(value ?? '').replace(/[\s.()-]/g, '').replace(/^(\+|00)212/, '0')
  return /^0[5-7]\d{8}$/.test(digits) ? digits : null
}

/** Today in Morocco, written YYYY-MM-DD. */
export const today = (now = Date.now()) => new Date(now).toLocaleDateString('en-CA', { timeZone: 'Africa/Casablanca' })

/** A real calendar day after today and within two years. */
export function goodDay(day, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '')) return false
  const date = new Date(`${day}T12:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day) && day > today(now) && day <= today(now + 730 * 86_400_000)
}

/** An outfit is away for `holdDays` days around a party, so two parties that close cannot share it. */
export const clash = (a, b, holdDays) => Math.abs(Date.parse(a) - Date.parse(b)) < holdDays * 86_400_000

/** The pieces that can go with an outfit. */
export const piecesFor = (config, outfit) => config.pieces.filter((p) => [outfit.group ?? outfit.for, 'all'].includes(p.for))

export const totalPrice = (config, outfit, ids) => piecesFor(config, outfit).filter((p) => ids.includes(p.id)).reduce((sum, p) => sum + p.price, outfit.price)

/** Each colour is its own garment, so it is booked on its own. */
export const stockId = (item, color) => (color ? `${item}-${color}` : item)

export const colorOf = (outfit, id) => outfit.colors?.find((c) => c.id === id)

export const photoOf = (outfit, id) => (outfit.colors ? (colorOf(outfit, id) ?? outfit.colors[0]).photo : outfit.photo)

/** A request: { request } when it is complete, otherwise { errors: [field] }. */
export function checkRequest(config, body, now = Date.now()) {
  const outfit = config.outfits.find((o) => o.id === body?.item)
  const size = outfit?.sizes.includes(body?.size) && body.size
  const color = colorOf(outfit ?? {}, body?.color)?.id ?? null
  const badColor = outfit?.colors && !color
  const pieces = Array.isArray(body?.pieces) ? [...new Set(body.pieces)] : []
  const badPiece = outfit && pieces.some((id) => !piecesFor(config, outfit).some((p) => p.id === id))
  const day = goodDay(body?.day, now) && body.day
  const name = String(body?.name ?? '').trim().slice(0, 60)
  const phone = cleanPhone(body?.phone)
  const errors = [!outfit && 'item', badColor && 'color', !size && 'size', badPiece && 'pieces', !day && 'day', !name && 'name', !phone && 'phone'].filter(Boolean)
  if (errors.length) return { errors }
  // The price comes from the settings, never from the browser. It stays as it was on the day of the request.
  return { request: { item: outfit.id, color, size, pieces, price: totalPrice(config, outfit, pieces), day, name, phone } }
}

export const whatsappUrl = (number, text) => `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
