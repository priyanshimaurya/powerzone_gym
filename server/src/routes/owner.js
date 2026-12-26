import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { HttpError, login, logout, requireUser } from '../auth.js'
import { query } from '../db.js'
import { INQUIRY_STATUSES, mapChatLog, mapInquiry, str } from '../models.js'

export const ownerRoutes = Router()

ownerRoutes.post(
  '/login',
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 15, message: { error: 'Too many sign-in attempts. Try again in a few minutes.' } }),
  login,
)
ownerRoutes.post('/logout', logout)

ownerRoutes.use(requireUser)

ownerRoutes.get('/me', (req, res) => {
  res.json({ username: req.user.username, role: req.user.role })
})

ownerRoutes.get('/inbox', async (req, res) => {
  const [inqRows, chatRows] = await Promise.all([
    query('SELECT * FROM inquiries ORDER BY created_at DESC, id DESC LIMIT 200'),
    query('SELECT * FROM chat_logs ORDER BY created_at DESC, id DESC LIMIT 400'),
  ])
  res.set('Cache-Control', 'no-store').json({
    inquiries: inqRows.map(mapInquiry),
    chatLogs: chatRows.map(mapChatLog),
  })
})

ownerRoutes.patch('/inquiries/:id', async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid enquiry ID')
  const status = str(req.body.status, 30, 'Status')
  if (!INQUIRY_STATUSES.includes(status)) throw new HttpError(400, 'Invalid status')
  const notes = req.body.notes !== undefined ? str(req.body.notes, 2000, 'Notes') : undefined

  if (notes !== undefined) {
    await query('UPDATE inquiries SET status = ?, notes = ? WHERE id = ?', [status, notes, id])
  } else {
    await query('UPDATE inquiries SET status = ? WHERE id = ?', [status, id])
  }
  const rows = await query('SELECT * FROM inquiries WHERE id = ? LIMIT 1', [id])
  if (!rows.length) throw new HttpError(404, 'Enquiry not found')
  res.json(mapInquiry(rows[0]))
})
