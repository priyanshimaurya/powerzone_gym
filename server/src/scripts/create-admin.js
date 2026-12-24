// npm run create-admin -- <username> [owner|staff]    Creates a login, or resets its password.
import { randomBytes } from 'node:crypto'
import { checkPassword, hash } from '../auth.js'
import { closeDB, connectDB, query } from '../db.js'
import { USERNAME_RE } from '../models.js'

const [rawUser, rawRole = 'owner'] = process.argv.slice(2)
if (!rawUser) {
  console.error('Usage: npm run create-admin -- <username> [owner|staff]')
  process.exit(1)
}
const username = rawUser.toLowerCase().trim()
if (!USERNAME_RE.test(username)) {
  console.error('Username: 3 to 40 letters, numbers, dots or dashes')
  process.exit(1)
}
const role = rawRole === 'staff' ? 'staff' : 'owner'
const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString('base64url')
checkPassword(password)

await connectDB()
const hashed = await hash(password)
const existing = await query('SELECT id, session FROM users WHERE username = ?', [username])
if (existing.length) {
  await query('UPDATE users SET role = ?, password = ?, session = session + 1 WHERE id = ?', [role, hashed, existing[0].id])
} else {
  await query('INSERT INTO users (username, password, role, session) VALUES (?, ?, ?, 1)', [username, hashed, role])
}
console.log(`Login ready\n  username: ${username}\n  password: ${process.env.ADMIN_PASSWORD ? '(from ADMIN_PASSWORD)' : password}\nChange it after the first sign-in.`)
await closeDB()
