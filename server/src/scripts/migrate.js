// npm run migrate -- /path/to/u230744930_gym.sql.gz
// Copies members, PT clients, payments, inquiries and parking from the old PHP software's MySQL backup.
// Safe to run again: records already copied are skipped. Old admin logins are NOT copied.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { closeDB, connectDB, query } from '../db.js'
import { readTable } from './sql-dump.js'

const file = process.argv[2]
if (!file) { console.error('Usage: npm run migrate -- <backup.sql or backup.sql.gz>'); process.exit(1) }
const raw = fs.readFileSync(path.resolve(process.env.INIT_CWD || '.', file))
const sql = (raw[0] === 0x1f ? zlib.gunzipSync(raw) : raw).toString('utf8')

const t = (v) => (v ?? '').trim()
const n = (v) => Math.max(0, Number(v) || 0)
const d = (v) => { const s = t(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !s.startsWith('0000') && !Number.isNaN(Date.parse(s)) ? s : '' }
const none = (v) => (t(v).toLowerCase() === 'none' ? '' : t(v))
const mode = (v) => ({ upi: 'UPI', 'upi / online': 'UPI', cash: 'Cash', card: 'Card' })[t(v).toLowerCase()] || ''

const warnings = []
await connectDB()

const members = readTable(sql, 'members')
const pts = readTable(sql, 'pt_members')
const pays = readTable(sql, 'payments')
if (!members.length) { console.error('No members found in this file. Is it the gym database backup?'); await closeDB(); process.exit(1) }

async function copyRows(label, table, rows, mapFn) {
  const existing = await query(`SELECT legacy_id FROM \`${table}\` WHERE legacy_id IS NOT NULL`)
  const have = new Set(existing.map((x) => Number(x.legacy_id)))
  let added = 0
  for (const r of rows) {
    const legacyId = Number(r.id)
    if (have.has(legacyId)) continue
    const data = mapFn(r)
    data.legacy_id = legacyId
    if (data.join_date && data.end_date && data.end_date < data.join_date) {
      warnings.push(`${label} old id ${r.id}: end date was before start date, start date cleared`)
      data.join_date = ''
    }
    if ('discount' in data && data.discount > data.total_amount) {
      warnings.push(`${label} old id ${r.id}: discount was more than the total, check it`)
      data.discount = data.total_amount
    }
    if ('total_amount' in data) {
      const bal = Math.max(0, data.total_amount - data.discount - data.paid)
      const old = r.balance == null ? null : n(r.balance)
      if (old !== null && old !== bal) {
        warnings.push(`${label} old id ${r.id}: old software showed balance Rs ${old}, price minus discount minus paid gives Rs ${bal}`)
      }
    }
    const cols = Object.keys(data)
    await query(
      `INSERT INTO \`${table}\` (${cols.map((c) => `\`${c}\``).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
      cols.map((k) => data[k]),
    )
    added++
  }
  console.log(`${label}: ${rows.length} in backup, ${added} copied, ${rows.length - added} already there`)
}

await copyRows('members', 'members', members, (r) => ({
  name: t(r.name) || 'No name',
  mobile: t(r.mobile),
  alt_mobile: t(r.alt_mobile),
  gender: t(r.gender),
  dob: d(r.dob),
  address: t(r.address),
  photo: /^[\w-]+\.(jpe?g|png|webp)$/i.test(t(r.photo)) ? `/api/admin/photos/${t(r.photo)}` : '',
  trainer: none(r.trainer),
  referred_by: none(r.referred_by),
  locker_no: t(r.locker_no),
  parking_no: t(r.parking_no),
  plan: t(r.plan),
  join_date: d(r.join_date),
  end_date: d(r.end_date),
  total_amount: n(r.total_amount),
  discount: n(r.discount),
  paid: n(r.paid_amount),
  payment_mode: mode(r.payment_mode),
  balance_due_date: d(r.balance_due_date),
  representative: t(r.representative),
}))

const memberIdRows = await query('SELECT id, legacy_id FROM members WHERE legacy_id IS NOT NULL')
const idOf = new Map(memberIdRows.map((m) => [Number(m.legacy_id), m.id]))

await copyRows('PT clients', 'pt_clients', pts, (r) => ({
  name: t(r.name) || 'No name',
  mobile: t(r.mobile),
  alt_mobile: t(r.alt_mobile),
  gender: t(r.gender),
  member_id: idOf.get(Number(r.member_id)) || null,
  trainer: none(r.trainer_assigned),
  sessions: n(r.pt_sessions),
  plan: t(r.pt_plan) || t(r.plan),
  join_date: d(r.joining_date),
  end_date: d(r.ending_date),
  total_amount: n(r.total_amount),
  discount: n(r.discount),
  paid: n(r.pt_fees_paid),
  payment_mode: mode(r.payment_mode),
  balance_due_date: d(r.balance_due_date),
  representative: t(r.client_representative),
}))

await copyRows('inquiries', 'inquiries', readTable(sql, 'inquiries'), (r) => ({
  name: `${t(r.first_name)} ${t(r.last_name)}`.trim() || 'No name',
  mobile: t(r.contact),
  alt_mobile: t(r.alt_contact),
  email: t(r.email),
  gender: t(r.gender),
  address: t(r.address),
  interest: t(r.inquiry_for),
  source: t(r.source),
  status: d(r.followup_date) || t(r.status) ? 'Follow up' : 'New',
  followup_date: d(r.followup_date),
  trial_date: d(r.trial_date),
  attended_by: t(r.attended_by),
  notes: [t(r.status) && `Old status: ${t(r.status)}`, t(r.convertibility) && `Chance: ${t(r.convertibility)}`, t(r.feedback)].filter(Boolean).join('\n').slice(0, 2000),
}))

await copyRows('parking', 'parking', readTable(sql, 'parking'), (r) => ({
  name: t(r.client_name) || 'No name',
  vehicle_number: t(r.vehicle_number).toUpperCase(),
}))

for (const [kind, table, rows, dateCol, paidCol] of [
  ['gym', 'members', members, 'join_date', 'paid_amount'],
  ['pt', 'pt_clients', pts, 'joining_date', 'pt_fees_paid'],
]) {
  let added = 0
  const src = new Map(rows.map((r) => [Number(r.id), r]))
  const holders = await query(`SELECT id, legacy_id, name, term, payment_mode, representative FROM \`${table}\` WHERE legacy_id IS NOT NULL`)
  for (const h of holders) {
    const exists = await query('SELECT id FROM payments WHERE kind = ? AND ref_id = ? LIMIT 1', [kind, h.id])
    if (exists.length) continue
    const r = src.get(Number(h.legacy_id))
    if (!r) continue
    const later = pays.filter((p) => p.type === kind && Number(p.member_id) === Number(h.legacy_id) && n(p.amount) > 0)
    const sum = later.reduce((a, p) => a + n(p.amount), 0)
    const totalPaid = n(r[paidCol])
    const entries = []
    if (sum > totalPaid) {
      warnings.push(`${kind} old id ${h.legacy_id}: logged part-payments (Rs ${sum}) are more than the paid amount, so one entry was made for the paid amount`)
    } else {
      for (const p of later) entries.push([kind, h.id, h.term, h.name, n(p.amount), d(p.payment_date), '', t(p.representative), '', Number(p.id)])
    }
    const opening = totalPaid - entries.reduce((a, e) => a + e[4], 0)
    if (opening > 0) {
      entries.push([kind, h.id, h.term, h.name, opening, d(r.payment_date) || d(r[dateCol]), h.payment_mode, h.representative, 'From old software', null])
    }
    for (const e of entries) {
      await query(
        'INSERT INTO payments (kind, ref_id, term, name, amount, date, mode, received_by, note, legacy_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        e,
      )
      added++
    }
  }
  console.log(`${kind} payments: ${added} entries made`)
}

if (warnings.length) console.log(`\nPlease check these ${warnings.length} records:\n- ${warnings.join('\n- ')}`)
await closeDB()
