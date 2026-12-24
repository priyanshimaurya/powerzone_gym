import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { HttpError } from '../auth.js'
import { query } from '../db.js'
import { mapPlan, mapProduct, mapReview, mapSettings, mapTrainer, str } from '../models.js'
import { hasWhatsappSender, notifyOwnerWhatsApp } from '../notify.js'

export const publicRoutes = Router()

publicRoutes.get('/site', async (req, res) => {
  const [settingsRows, planRows, trainerRows, productRows, reviewRows] = await Promise.all([
    query('SELECT * FROM settings WHERE id = ? LIMIT 1', ['site']),
    query('SELECT * FROM plans WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM trainers WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM products WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM reviews WHERE active = 1 ORDER BY sort_order ASC, id ASC'),
  ])
  res.set('Cache-Control', 'public, max-age=60').json({
    settings: mapSettings(settingsRows[0]),
    plans: planRows.map(mapPlan),
    trainers: trainerRows.map(mapTrainer),
    products: productRows.map(mapProduct),
    reviews: reviewRows.map(mapReview),
  })
})

publicRoutes.post('/enquiries', rateLimit({ windowMs: 36e5, limit: 8, message: { error: 'Too many enquiries from this connection. Please call us instead.' } }), async (req, res) => {
  const b = req.body
  if (b.website) return res.status(201).json({ ok: true }) // hidden field that only bots fill
  const mobile = String(b.mobile || '').replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '')
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new HttpError(400, 'Enter a 10-digit mobile number')
  const name = str(b.name, 120, 'Name')
  if (!name) throw new HttpError(400, 'Name is required')
  const trialDate = /^\d{4}-\d{2}-\d{2}$/.test(str(b.trialDate, 10)) ? str(b.trialDate, 10) : ''
  const interest = str(b.interest, 160, 'Interest')
  const message = str(b.message, 1000, 'Message')
  const source = b.source === 'Ask AI' ? 'Ask AI' : 'Website'
  await query(
    'INSERT INTO inquiries (name, mobile, interest, message, trial_date, source, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [name, mobile, interest, message, trialDate, source, 'New'],
  )

  if (hasWhatsappSender()) {
    const text = [
      `🏋️ *New Gym Enquiry (${source})*`,
      `Name: ${name}`,
      `Mobile: ${mobile}`,
      interest && `Interest: ${interest}`,
      trialDate && `Trial date: ${trialDate}`,
      message && `Message: ${message}`,
    ].filter(Boolean).join('\n')
    notifyOwnerWhatsApp(text, { event: 'new_enquiry', name, mobile, interest, message, source, trialDate }).catch(() => {})
  }

  res.status(201).json({ ok: true })
})

// Silently stores every Ask AI chat message in MySQL AND auto-pushes to owner's WhatsApp if configured in server/.env.
publicRoutes.post('/chat-logs', rateLimit({ windowMs: 60 * 6e4, limit: 60, message: { error: 'Slow down a bit.' } }), async (req, res) => {
  const b = req.body
  const message = str(b.message, 500, 'Message')
  if (!message) return res.status(204).end()
  const sessionId = str(b.sessionId, 64)
  const reply = str(b.reply, 1500)
  const topic = str(b.topic, 60)
  const page = str(b.page || '/', 120)
  await query(
    'INSERT INTO chat_logs (session_id, message, reply, topic, page) VALUES (?, ?, ?, ?, ?)',
    [sessionId, message, reply, topic, page],
  )

  if (hasWhatsappSender()) {
    const text = [
      '💬 *Ask AI Website Chat*',
      `User asked: ${message}`,
      topic && `Topic: ${topic}`,
      `Page: ${page}`,
      sessionId && `Session: ${sessionId.slice(-6)}`,
    ].filter(Boolean).join('\n')
    notifyOwnerWhatsApp(text, { event: 'chat_message', sessionId, message, reply, topic, page }).catch(() => {})
  }

  res.status(201).json({ ok: true, whatsappSent: hasWhatsappSender() })
})
