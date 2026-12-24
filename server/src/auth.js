import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { config } from './config.js'
import { query } from './db.js'

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status }
}
const cookie = { httpOnly: true, sameSite: 'strict', secure: config.prod, path: '/' }

export function checkPassword(p) {
  if (typeof p !== 'string' || p.length < 10 || p.length > 72) throw new HttpError(400, 'Password must be 10 to 72 characters')
}
export const hash = (p) => bcrypt.hash(p, 12)
const DUMMY = bcrypt.hashSync('not-a-real-password', 12)

export function setSession(res, user) {
  const token = jwt.sign({ id: user.id, s: user.session }, config.jwtSecret, { expiresIn: '12h' })
  res.cookie('pz', token, { ...cookie, maxAge: 12 * 36e5 })
}
export async function login(req, res) {
  const username = typeof req.body.username === 'string' ? req.body.username.toLowerCase().trim() : ''
  const password = typeof req.body.password === 'string' ? req.body.password : ''
  const rows = username ? await query('SELECT id, username, password, role, session FROM users WHERE username = ? LIMIT 1', [username]) : []
  const user = rows[0]
  const ok = await bcrypt.compare(password, user?.password || DUMMY)
  if (!user || !ok) throw new HttpError(401, 'Wrong username or password')
  setSession(res, user)
  res.json({ username: user.username, role: user.role })
}
export const logout = (req, res) => res.clearCookie('pz', cookie).json({ ok: true })

export async function requireUser(req, res, next) {
  let data
  try { data = jwt.verify(req.cookies.pz || '', config.jwtSecret) } catch { throw new HttpError(401, 'Please sign in') }
  const rows = await query('SELECT id, username, role, session FROM users WHERE id = ? LIMIT 1', [Number(data.id) || 0])
  const user = rows[0]
  if (!user || user.session !== data.s) throw new HttpError(401, 'Please sign in')
  req.user = user
  next()
}
export function requireOwner(req, res, next) {
  if (req.user.role !== 'owner') throw new HttpError(403, 'Only the owner can do this')
  next()
}
export async function changePassword(req, res) {
  const rows = await query('SELECT id, username, password, role, session FROM users WHERE id = ? LIMIT 1', [req.user.id])
  const user = rows[0]
  if (!user || !(await bcrypt.compare(String(req.body.current || ''), user.password))) throw new HttpError(400, 'Current password is wrong')
  checkPassword(req.body.password)
  const newHash = await hash(req.body.password)
  const nextSession = user.session + 1
  await query('UPDATE users SET password = ?, session = ? WHERE id = ?', [newHash, nextSession, user.id])
  setSession(res, { ...user, session: nextSession })
  res.json({ ok: true })
}
