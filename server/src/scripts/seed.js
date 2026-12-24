// Fills the website content (plans, trainers, products, reviews, settings). Skips anything that already has data.
import fs from 'node:fs'
import path from 'node:path'
import { ROOT } from '../config.js'
import { closeDB, connectDB, query } from '../db.js'

const c = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/site-content.json'), 'utf8'))
await connectDB()

const existingSettings = await query('SELECT id FROM settings WHERE id = ?', ['site'])
if (!existingSettings.length) {
  const s = c.settings
  await query(
    `INSERT INTO settings (id, name, phone, whatsapp, email, address, instagram, facebook, weekday_open, weekday_close, sunday_open, sunday_close)
     VALUES ('site', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [s.name, s.phone, s.whatsapp, s.email, s.address, s.instagram, s.facebook, s.weekdayOpen, s.weekdayClose, s.sundayOpen, s.sundayClose],
  )
  console.log('settings: added')
} else {
  console.log('settings: already there, skipped')
}

const [{ cnt: planCnt }] = await query('SELECT COUNT(*) AS cnt FROM plans')
if (!planCnt) {
  for (const p of c.plans) {
    await query(
      'INSERT INTO plans (kind, tier, months, price, sessions, includes, active, sort_order) VALUES (?, ?, ?, ?, ?, ?, 1, ?)',
      [p.kind, p.tier, p.months, p.price, p.sessions ?? null, p.includes || '', p.order || 0],
    )
  }
  console.log(`plans: ${c.plans.length} added`)
} else console.log('plans: already there, skipped')

const [{ cnt: trainerCnt }] = await query('SELECT COUNT(*) AS cnt FROM trainers')
if (!trainerCnt) {
  for (const t of c.trainers) {
    await query(
      'INSERT INTO trainers (name, role, bio, photo, active, sort_order) VALUES (?, ?, ?, ?, 1, ?)',
      [t.name, t.role || '', t.bio || '', t.photo || '', t.order || 0],
    )
  }
  console.log(`trainers: ${c.trainers.length} added`)
} else console.log('trainers: already there, skipped')

const [{ cnt: prodCnt }] = await query('SELECT COUNT(*) AS cnt FROM products')
if (!prodCnt) {
  for (const p of c.products) {
    await query(
      'INSERT INTO products (name, brand, category, price, photo, active, sort_order) VALUES (?, ?, ?, ?, ?, 1, ?)',
      [p.name, p.brand || '', p.category || '', p.price ?? null, p.photo || '', p.order || 0],
    )
  }
  console.log(`products: ${c.products.length} added`)
} else console.log('products: already there, skipped')

const [{ cnt: revCnt }] = await query('SELECT COUNT(*) AS cnt FROM reviews')
if (!revCnt) {
  for (const r of c.reviews) {
    await query(
      'INSERT INTO reviews (name, text, active, sort_order) VALUES (?, ?, 1, ?)',
      [r.name, r.text, r.order || 0],
    )
  }
  console.log(`reviews: ${c.reviews.length} added`)
} else console.log('reviews: already there, skipped')

await closeDB()
