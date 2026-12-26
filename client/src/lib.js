export const PREVIEW = import.meta.env.MODE === 'preview'
export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`
export const asset = (u) => (PREVIEW && u?.startsWith('/') ? `.${u}` : u)
export const todayIST = (offset = 0) => new Date(Date.now() + offset * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
export const niceDate = (d) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '')

export async function api(path, options = {}) {
  const { body, method = body ? 'POST' : 'GET', form } = options
  let res
  try {
    res = await fetch(`/api${path}`, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: form || (body && JSON.stringify(body)) })
  } catch { throw new Error('No connection. Check your internet and try again.') }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status })
  return data
}

const mins = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + (m || 0) }
export const clock = (t) => { const m = mins(t); const h = Math.floor(m / 60); return `${h % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}` }
export function openStatus(s) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]))
  const now = Number(p.hour) * 60 + Number(p.minute)
  const hours = (sunday) => (sunday ? [s.sundayOpen, s.sundayClose] : [s.weekdayOpen, s.weekdayClose])
  const [o, c] = hours(p.weekday === 'Sun')
  if (now < mins(o)) return `Open 24/7 · Front desk at ${clock(o)}`
  if (now < mins(c)) return `Open 24/7 · Front desk until ${clock(c)}`
  return `Open 24/7 · Front desk opens ${clock(hours(p.weekday === 'Sat')[0])}`
}
