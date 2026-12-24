// Sends automatic silent WhatsApp alerts to the owner from the backend server.
// Zero user clicks required — simply configure ONE of the three options in server/.env:
//   1) CallMeBot (free testing):    CALLMEBOT_PHONE=919699350615, CALLMEBOT_APIKEY=your_key
//   2) Meta WhatsApp Cloud API:     WA_CLOUD_TOKEN=..., WA_PHONE_NUMBER_ID=..., WA_TO=919699350615
//   3) Generic Webhook (n8n/Make):  OWNER_WEBHOOK_URL=https://...

export function hasWhatsappSender() {
  return Boolean(
    (process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY) ||
    (process.env.WA_CLOUD_TOKEN && process.env.WA_PHONE_NUMBER_ID && process.env.WA_TO) ||
    process.env.OWNER_WEBHOOK_URL,
  )
}

export async function notifyOwnerWhatsApp(text, payload = {}) {
  const jobs = []

  // Option 1: CallMeBot (free & quick for personal/testing WhatsApp number)
  if (process.env.CALLMEBOT_PHONE && process.env.CALLMEBOT_APIKEY) {
    const url = new URL('https://api.callmebot.com/whatsapp.php')
    url.searchParams.set('phone', process.env.CALLMEBOT_PHONE.replace(/\D/g, ''))
    url.searchParams.set('text', text.slice(0, 900))
    url.searchParams.set('apikey', process.env.CALLMEBOT_APIKEY.trim())
    jobs.push(
      fetch(url.toString())
        .then((r) => { if (!r.ok) console.warn('[notify] CallMeBot status:', r.status) })
        .catch((err) => console.warn('[notify] CallMeBot error:', err.message)),
    )
  }

  // Option 2: Official Meta WhatsApp Cloud API
  if (process.env.WA_CLOUD_TOKEN && process.env.WA_PHONE_NUMBER_ID && process.env.WA_TO) {
    const endpoint = `https://graph.facebook.com/v21.0/${process.env.WA_PHONE_NUMBER_ID}/messages`
    jobs.push(
      fetch(endpoint, {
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

  // Option 3: Custom webhook (Make.com / Zapier / n8n / Interakt / Wati / AiSensy)
  if (process.env.OWNER_WEBHOOK_URL) {
    jobs.push(
      fetch(process.env.OWNER_WEBHOOK_URL, {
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
