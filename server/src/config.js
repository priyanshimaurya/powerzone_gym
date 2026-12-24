import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const here = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(here, '../..')
dotenv.config({ path: path.join(ROOT, 'server/.env'), quiet: true })

export const config = {
  db: {
    url: process.env.DATABASE_URL || process.env.MYSQL_URL || '',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'powerzone',
    ssl: process.env.DB_SSL === 'true' || process.env.DB_SSL === '1',
  },
  jwtSecret: process.env.JWT_SECRET,
  port: Number(process.env.PORT) || 5000,
  prod: process.env.NODE_ENV === 'production',
  siteUrl: (process.env.SITE_URL || 'https://powerzonegym.in').replace(/\/$/, ''),
  uploads: process.env.UPLOAD_DIR ? path.resolve(process.env.UPLOAD_DIR) : path.join(ROOT, 'server/uploads'),
  trustProxy: Number(process.env.TRUST_PROXY ?? 1),
}

/** Today's date in Mumbai as YYYY-MM-DD, whatever time zone the server runs in. */
export const today = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
