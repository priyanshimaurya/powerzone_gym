// Sends automatic silent alerts to the owner from the backend server.
// Zero user clicks required — simply configure ONE (or more) options in server/.env:
//   1) Telegram Bot (recommended, free, 2 min): TELEGRAM_BOT_TOKEN=..., TELEGRAM_CHAT_ID=...
//   2) ntfy.sh Push (free, no signup, 1 min):   NTFY_TOPIC=your-private-topic
//   3) Resend Email (free tier, 3 min):         RESEND_API_KEY=..., NOTIFY_EMAIL_TO=...
//   4) CallMeBot (WhatsApp testing):            CALLMEBOT_PHONE=..., CALLMEBOT_APIKEY=...
//   5) Meta WhatsApp Cloud API:                 WA_CLOUD_TOKEN=..., WA_PHONE_NUMBER_ID=..., WA_TO=...
//   6) Generic Webhook (n8n/Make/Zapier):       OWNER_WEBHOOK_URL=https://...

const FETCH_TIMEOUT_MS = 4000

function timedFetch(url, options = {}) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
}

export function hasWhatsappSender() {
  return hasOwnerNotifier()
}

export function hasOwnerNotifier() {
  return Boolean(
    (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) ||
    process.env.NTFY_TOPIC ||
    (process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL_TO) ||
    (process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY) ||
    (process.env.WA_CLOUD_TOKEN && process.env.WA_PHONE_NUMBER_ID && process.env.WA_TO) ||
    process.env.OWNER_WEBHOOK_URL,
  )
}

export async function notifyOwnerWhatsApp(text, payload = {}) {
  const jobs = []
  const title = payload.event === 'new_enquiry'
    ? 'New Gym Enquiry'
    : payload.event === 'chat_message'
      ? 'New Ask AI Chat'
      : 'Power Zone Gym Alert'

  // Option 1: Telegram Bot (free, instant, reliable — best alternative when WhatsApp API isn't ready)
  if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
    const endpoint = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN.trim()}/sendMessage`
    jobs.push(
      timedFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHAT_ID.trim(),
          text: text.replace(/\*/g, '').slice(0, 3500),
          disable_web_page_preview: true,
        }),
      })
        .then((r) => { if (!r.ok) console.warn('[notify] Telegram status:', r.status) })
        .catch((err) => console.warn('[notify] Telegram error:', err.message)),
    )
  }

  // Option 2: ntfy.sh instant phone push notification (no account or API key required)
  if (process.env.NTFY_TOPIC) {
    const server = (process.env.NTFY_SERVER || 'https://ntfy.sh').replace(/\/$/, '')
    const topic = process.env.NTFY_TOPIC.trim().replace(/^\/+/, '')
    jobs.push(
      timedFetch(`${server}/${encodeURIComponent(topic)}`, {
        method: 'POST',
        headers: {
          Title: title,
          Priority: payload.event === 'new_enquiry' ? 'high' : 'default',
          Tags: payload.event === 'new_enquiry' ? 'muscle,phone' : 'speech_balloon',
        },
        body: text.replace(/\*/g, '').slice(0, 2000),
      })
        .then((r) => { if (!r.ok) console.warn('[notify] ntfy status:', r.status) })
        .catch((err) => console.warn('[notify] ntfy error:', err.message)),
    )
  }

  // Option 3: Email via Resend API (zero extra npm dependencies)
  if (process.env.RESEND_API_KEY && process.env.NOTIFY_EMAIL_TO) {
    const from = process.env.NOTIFY_EMAIL_FROM || 'Power Zone Gym <onboarding@resend.dev>'
    const to = process.env.NOTIFY_EMAIL_TO.split(',').map((s) => s.trim()).filter(Boolean)
    jobs.push(
      timedFetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to,
          subject: `${title} — Power Zone Gym`,
          text: text.replace(/\*/g, ''),
        }),
      })
        .then((r) => { if (!r.ok) console.warn('[notify] Resend status:', r.status) })
        .catch((err) => console.warn('[notify] Resend error:', err.message)),
    )
  }

  // Option 4: CallMeBot (free & quick for personal/testing WhatsApp number)
  if (process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY) {
    const url = new URL('https://api.callmebot.com/whatsapp.php')
    url.searchParams.set('phone', process.env.CALLMEBOT_PHONE.replace(/\D/g, ''))
    url.searchParams.set('text', text.slice(0, 900))
    url.searchParams.set('apikey', process.env.CALLMEBOT_APIKEY.trim())
    jobs.push(
      timedFetch(url.toString())
        .then((r) => { if (!r.ok) console.warn('[notify] CallMeBot status:', r.status) })
        .catch((err) => console.warn('[notify] CallMeBot error:', err.message)),
    )
  }

  // Option 5: Official Meta WhatsApp Cloud API
  if (process.env.WA_CLOUD_TOKEN && process.env.WA_PHONE_NUMBER_ID && process.env.WA_TO) {
    const endpoint = `https://graph.facebook.com/v21.0/${process.env.WA_PHONE_NUMBER_ID}/messages`
    jobs.push(
      timedFetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WA_CLOUD_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: process.env.WA_TO.replace(/\D/g, ''),
          type: 'text',
          text: { body: text.slice(0, 1500) },
        }),
      })
        .then((r) => { if (!r.ok) console.warn('[notify] WA Cloud API status:', r.status) })
        .catch((err) => console.warn('[notify] WA Cloud API error:', err.message)),
    )
  }

  // Option 6: Custom webhook (Make.com / Zapier / n8n / Interakt / Wati / AiSensy)
  if (process.env.OWNER_WEBHOOK_URL) {
    jobs.push(
      timedFetch(process.env.OWNER_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, ...payload }),
      })
        .then((r) => { if (!r.ok) console.warn('[notify] Webhook status:', r.status) })
        .catch((err) => console.warn('[notify] Webhook error:', err.message)),
    )
  }

  if (jobs.length) await Promise.allSettled(jobs)
}
