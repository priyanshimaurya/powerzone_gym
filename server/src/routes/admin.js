import { randomBytes } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { Router } from 'express'
import multer from 'multer'
import { changePassword, checkPassword, hash, HttpError, requireOwner, requireUser } from '../auth.js'
import { config, today } from '../config.js'
import { query, withTx } from '../db.js'
import {
  boolNum, dateStr, INQUIRY_STATUSES, mapChatLog, mapHistory, mapInquiry, mapMember, mapParking,
  mapPayment, mapPlan, mapProduct, mapPt, mapReview, mapSettings, mapTrainer,
  modeStr, money, posInt, reqStr, str, USERNAME_RE, validateBilling, ValidationError,
} from '../models.js'

export const adminRoutes = Router()
adminRoutes.use(requireUser)
adminRoutes.get('/me', (req, res) => res.json({ username: req.user.username, role: req.user.role }))
adminRoutes.post('/password', changePassword)

const parseId = (v) => {
  const n = Number(v)
  if (!Number.isInteger(n) || n <= 0) throw new HttpError(404, 'Not found')
  return n
}

const BAL_SQL = '(total_amount + previous_due - discount - paid)'

const termFilters = {
  active: () => ['end_date >= ?', [today()]],
  expiring: () => ['end_date >= ? AND end_date <= ?', [today(), today(7)]],
  expired: () => ['end_date <> ? AND end_date < ?', ['', today()]],
  due: () => [`${BAL_SQL} > 0`, []],
}

const RESOURCES = {
  members: {
    table: 'members',
    kind: 'gym',
    map: mapMember,
    search: ['name', 'mobile', 'alt_mobile', 'plan', 'trainer'],
    filters: termFilters,
    sortMap: { name: 'name', plan: 'plan', endDate: 'end_date', balance: BAL_SQL, createdAt: 'created_at' },
    defaultSort: 'created_at DESC, id DESC',
    exportCols: [['ID', 'id'], ['Name', 'name'], ['Mobile', 'mobile'], ['Plan', 'plan'], ['Trainer', 'trainer'], ['Start Date', 'joinDate'], ['End Date', 'endDate'], ['Total', 'totalAmount'], ['Discount', 'discount'], ['Paid', 'paid'], ['Balance', 'balance'], ['Mode', 'paymentMode'], ['Locker', 'lockerNo'], ['Parking', 'parkingNo']],
    build(b, existing) {
      const joinDate = b.joinDate !== undefined ? dateStr(b.joinDate, 'Start date') : (existing?.join_date ?? '')
      const endDate = b.endDate !== undefined ? dateStr(b.endDate, 'End date') : (existing?.end_date ?? '')
      const totalAmount = b.totalAmount !== undefined ? money(b.totalAmount, 'Plan price') : Number(existing?.total_amount ?? 0)
      const discount = b.discount !== undefined ? money(b.discount, 'Discount') : Number(existing?.discount ?? 0)
      const previousDue = Number(existing?.previous_due ?? 0)
      validateBilling({ joinDate, endDate, totalAmount, previousDue, discount })
      return {
        name: b.name !== undefined ? reqStr(b.name, 120, 'Name') : existing?.name,
        mobile: b.mobile !== undefined ? str(b.mobile, 40, 'Mobile') : (existing?.mobile ?? ''),
        alt_mobile: b.altMobile !== undefined ? str(b.altMobile, 40, 'Other mobile') : (existing?.alt_mobile ?? ''),
        gender: b.gender !== undefined ? str(b.gender, 20, 'Gender') : (existing?.gender ?? ''),
        dob: b.dob !== undefined ? dateStr(b.dob, 'Date of birth') : (existing?.dob ?? ''),
        address: b.address !== undefined ? str(b.address, 500, 'Address') : (existing?.address ?? ''),
        photo: b.photo !== undefined ? str(b.photo, 500, 'Photo') : (existing?.photo ?? ''),
        trainer: b.trainer !== undefined ? str(b.trainer, 120, 'Trainer') : (existing?.trainer ?? ''),
        referred_by: b.referredBy !== undefined ? str(b.referredBy, 120, 'Referred by') : (existing?.referred_by ?? ''),
        locker_no: b.lockerNo !== undefined ? str(b.lockerNo, 40, 'Locker number') : (existing?.locker_no ?? ''),
        parking_no: b.parkingNo !== undefined ? str(b.parkingNo, 40, 'Parking number') : (existing?.parking_no ?? ''),
        notes: b.notes !== undefined ? str(b.notes, 2000, 'Notes') : (existing?.notes ?? ''),
        plan: b.plan !== undefined ? str(b.plan, 150, 'Plan') : (existing?.plan ?? ''),
        join_date: joinDate,
        end_date: endDate,
        total_amount: totalAmount,
        discount,
        payment_mode: b.paymentMode !== undefined ? modeStr(b.paymentMode) : (existing?.payment_mode ?? ''),
        balance_due_date: b.balanceDueDate !== undefined ? dateStr(b.balanceDueDate, 'Balance due date') : (existing?.balance_due_date ?? ''),
        representative: b.representative !== undefined ? str(b.representative, 120, 'Representative') : (existing?.representative ?? ''),
      }
    },
  },
  pt: {
    table: 'pt_clients',
    kind: 'pt',
    map: mapPt,
    search: ['name', 'mobile', 'alt_mobile', 'plan', 'trainer'],
    filters: termFilters,
    sortMap: { name: 'name', plan: 'plan', trainer: 'trainer', endDate: 'end_date', balance: BAL_SQL, sessions: 'sessions_done', createdAt: 'created_at' },
    defaultSort: 'created_at DESC, id DESC',
    exportCols: [['ID', 'id'], ['Name', 'name'], ['Mobile', 'mobile'], ['Package', 'plan'], ['Trainer', 'trainer'], ['Sessions Done', 'sessionsDone'], ['Sessions Total', 'sessions'], ['Start Date', 'joinDate'], ['End Date', 'endDate'], ['Total', 'totalAmount'], ['Discount', 'discount'], ['Paid', 'paid'], ['Balance', 'balance']],
    build(b, existing) {
      const joinDate = b.joinDate !== undefined ? dateStr(b.joinDate, 'Start date') : (existing?.join_date ?? '')
      const endDate = b.endDate !== undefined ? dateStr(b.endDate, 'End date') : (existing?.end_date ?? '')
      const totalAmount = b.totalAmount !== undefined ? money(b.totalAmount, 'Plan price') : Number(existing?.total_amount ?? 0)
      const discount = b.discount !== undefined ? money(b.discount, 'Discount') : Number(existing?.discount ?? 0)
      const previousDue = Number(existing?.previous_due ?? 0)
      validateBilling({ joinDate, endDate, totalAmount, previousDue, discount })
      return {
        name: b.name !== undefined ? reqStr(b.name, 120, 'Name') : existing?.name,
        mobile: b.mobile !== undefined ? str(b.mobile, 40, 'Mobile') : (existing?.mobile ?? ''),
        alt_mobile: b.altMobile !== undefined ? str(b.altMobile, 40, 'Other mobile') : (existing?.alt_mobile ?? ''),
        gender: b.gender !== undefined ? str(b.gender, 20, 'Gender') : (existing?.gender ?? ''),
        trainer: b.trainer !== undefined ? str(b.trainer, 120, 'Trainer') : (existing?.trainer ?? ''),
        sessions: b.sessions !== undefined ? posInt(b.sessions, 0, 'Sessions') : (existing?.sessions ?? 0),
        sessions_done: b.sessionsDone !== undefined ? posInt(b.sessionsDone, 0, 'Sessions done') : (existing?.sessions_done ?? 0),
        notes: b.notes !== undefined ? str(b.notes, 2000, 'Notes') : (existing?.notes ?? ''),
        plan: b.plan !== undefined ? str(b.plan, 150, 'Package') : (existing?.plan ?? ''),
        join_date: joinDate,
        end_date: endDate,
        total_amount: totalAmount,
        discount,
        payment_mode: b.paymentMode !== undefined ? modeStr(b.paymentMode) : (existing?.payment_mode ?? ''),
        balance_due_date: b.balanceDueDate !== undefined ? dateStr(b.balanceDueDate, 'Balance due date') : (existing?.balance_due_date ?? ''),
        representative: b.representative !== undefined ? str(b.representative, 120, 'Representative') : (existing?.representative ?? ''),
      }
    },
  },
  inquiries: {
    table: 'inquiries',
    map: mapInquiry,
    search: ['name', 'mobile', 'interest', 'source', 'status'],
    filters: {
      followup: () => ["followup_date <> '' AND followup_date <= ? AND status NOT IN ('Joined','Not interested')", [today()]],
      new: () => ["status = 'New'", []],
      trial: () => ["status = 'Trial booked'", []],
      website: () => ["source = 'Website'", []],
    },
    sortMap: { name: 'name', interest: 'interest', status: 'status', followupDate: 'followup_date', source: 'source', createdAt: 'created_at' },
    defaultSort: 'created_at DESC, id DESC',
    exportCols: [['ID', 'id'], ['Name', 'name'], ['Mobile', 'mobile'], ['Email', 'email'], ['Interest', 'interest'], ['Source', 'source'], ['Status', 'status'], ['Follow-up Date', 'followupDate'], ['Trial Date', 'trialDate'], ['Attended By', 'attendedBy'], ['Message', 'message'], ['Notes', 'notes']],
    build(b, existing) {
      const status = b.status !== undefined ? str(b.status, 30, 'Status') : (existing?.status ?? 'New')
      if (!INQUIRY_STATUSES.includes(status)) throw new ValidationError('Choose a valid status')
      return {
        name: b.name !== undefined ? reqStr(b.name, 120, 'Name') : existing?.name,
        mobile: b.mobile !== undefined ? str(b.mobile, 40, 'Mobile') : (existing?.mobile ?? ''),
        alt_mobile: b.altMobile !== undefined ? str(b.altMobile, 40, 'Other mobile') : (existing?.alt_mobile ?? ''),
        email: b.email !== undefined ? str(b.email, 160, 'Email') : (existing?.email ?? ''),
        gender: b.gender !== undefined ? str(b.gender, 20, 'Gender') : (existing?.gender ?? ''),
        address: b.address !== undefined ? str(b.address, 500, 'Address') : (existing?.address ?? ''),
        interest: b.interest !== undefined ? str(b.interest, 160, 'Interest') : (existing?.interest ?? ''),
        message: b.message !== undefined ? str(b.message, 1000, 'Message') : (existing?.message ?? ''),
        source: b.source !== undefined ? str(b.source, 80, 'Source') : (existing?.source ?? ''),
        status,
        followup_date: b.followupDate !== undefined ? dateStr(b.followupDate, 'Follow up date') : (existing?.followup_date ?? ''),
        trial_date: b.trialDate !== undefined ? dateStr(b.trialDate, 'Trial date') : (existing?.trial_date ?? ''),
        attended_by: b.attendedBy !== undefined ? str(b.attendedBy, 120, 'Attended by') : (existing?.attended_by ?? ''),
        notes: b.notes !== undefined ? str(b.notes, 2000, 'Notes') : (existing?.notes ?? ''),
      }
    },
  },
  payments: {
    table: 'payments',
    map: mapPayment,
    search: ['name', 'mode', 'received_by', 'note'],
    readOnly: true,
    filters: {
      month: () => ['date >= ?', [`${today().slice(0, 7)}-01`]],
      gym: () => ["kind = 'gym'", []],
      pt: () => ["kind = 'pt'", []],
    },
    sortMap: { date: 'date', name: 'name', amount: 'amount', mode: 'mode', receivedBy: 'received_by' },
    defaultSort: 'date DESC, created_at DESC, id DESC',
    exportCols: [['ID', 'id'], ['Date', 'date'], ['Name', 'name'], ['Type', 'kind'], ['Amount', 'amount'], ['Mode', 'mode'], ['Received By', 'receivedBy'], ['Note', 'note']],
  },
  parking: {
    table: 'parking',
    map: mapParking,
    search: ['name', 'vehicle_number'],
    sortMap: { name: 'name', vehicleNumber: 'vehicle_number', createdAt: 'created_at' },
    defaultSort: 'created_at DESC, id DESC',
    exportCols: [['ID', 'id'], ['Name', 'name'], ['Vehicle Number', 'vehicleNumber']],
    build(b, existing) {
      return {
        name: b.name !== undefined ? reqStr(b.name, 120, 'Name') : existing?.name,
        vehicle_number: b.vehicleNumber !== undefined ? str(b.vehicleNumber, 60, 'Vehicle number').toUpperCase() : (existing?.vehicle_number ?? ''),
      }
    },
  },
  plans: {
    table: 'plans',
    map: mapPlan,
    owner: true,
    search: ['tier', 'kind'],
    sortMap: { kind: 'kind', tier: 'tier', months: 'months', price: 'price', order: 'sort_order' },
    defaultSort: 'kind ASC, sort_order ASC, id ASC',
    build(b, existing) {
      const kind = b.kind !== undefined ? str(b.kind, 10, 'Type') : (existing?.kind ?? 'gym')
      if (!['gym', 'pt'].includes(kind)) throw new ValidationError('Choose gym or pt')
      return {
        kind,
        tier: b.tier !== undefined ? reqStr(b.tier, 80, 'Name') : existing?.tier,
        months: b.months !== undefined ? posInt(b.months, 1, 'Months') : (existing?.months ?? 1),
        price: b.price !== undefined ? money(b.price, 'Price') : Number(existing?.price ?? 0),
        sessions: b.sessions === '' || b.sessions === null ? null : (b.sessions !== undefined ? posInt(b.sessions, 0, 'Sessions') : existing?.sessions ?? null),
        includes: b.includes !== undefined ? str(b.includes, 500, 'Includes') : (existing?.includes ?? ''),
        active: b.active !== undefined ? boolNum(b.active) : (existing?.active ?? 1),
        sort_order: b.order !== undefined ? posInt(b.order, 0, 'Order') : (existing?.sort_order ?? 0),
      }
    },
  },
  trainers: {
    table: 'trainers',
    map: mapTrainer,
    owner: true,
    search: ['name', 'role'],
    sortMap: { name: 'name', role: 'role', order: 'sort_order' },
    defaultSort: 'sort_order ASC, id ASC',
    build(b, existing) {
      return {
        name: b.name !== undefined ? reqStr(b.name, 120, 'Name') : existing?.name,
        role: b.role !== undefined ? str(b.role, 120, 'Role') : (existing?.role ?? ''),
        bio: b.bio !== undefined ? str(b.bio, 500, 'Bio') : (existing?.bio ?? ''),
        photo: b.photo !== undefined ? str(b.photo, 500, 'Photo') : (existing?.photo ?? ''),
        active: b.active !== undefined ? boolNum(b.active) : (existing?.active ?? 1),
        sort_order: b.order !== undefined ? posInt(b.order, 0, 'Order') : (existing?.sort_order ?? 0),
      }
    },
  },
  products: {
    table: 'products',
    map: mapProduct,
    owner: true,
    search: ['name', 'brand', 'category'],
    sortMap: { name: 'name', brand: 'brand', category: 'category', price: 'price', order: 'sort_order' },
    defaultSort: 'sort_order ASC, id ASC',
    build(b, existing) {
      return {
        name: b.name !== undefined ? reqStr(b.name, 120, 'Product name') : existing?.name,
        brand: b.brand !== undefined ? str(b.brand, 120, 'Brand') : (existing?.brand ?? ''),
        category: b.category !== undefined ? str(b.category, 80, 'Category') : (existing?.category ?? ''),
        price: b.price === '' || b.price === null ? null : (b.price !== undefined ? money(b.price, 'Price') : existing?.price ?? null),
        photo: b.photo !== undefined ? str(b.photo, 500, 'Photo') : (existing?.photo ?? ''),
        active: b.active !== undefined ? boolNum(b.active) : (existing?.active ?? 1),
        sort_order: b.order !== undefined ? posInt(b.order, 0, 'Order') : (existing?.sort_order ?? 0),
      }
    },
  },
  reviews: {
    table: 'reviews',
    map: mapReview,
    owner: true,
    search: ['name', 'text'],
    sortMap: { name: 'name', order: 'sort_order' },
    defaultSort: 'sort_order ASC, id ASC',
    build(b, existing) {
      return {
        name: b.name !== undefined ? reqStr(b.name, 120, 'Name') : existing?.name,
        text: b.text !== undefined ? reqStr(b.text, 1000, 'Review') : existing?.text,
        active: b.active !== undefined ? boolNum(b.active) : (existing?.active ?? 1),
        sort_order: b.order !== undefined ? posInt(b.order, 0, 'Order') : (existing?.sort_order ?? 0),
      }
    },
  },
  chats: {
    table: 'chat_logs',
    map: mapChatLog,
    readOnly: true,
    search: ['message', 'topic', 'session_id', 'page'],
    sortMap: { createdAt: 'created_at', topic: 'topic', page: 'page' },
    defaultSort: 'created_at DESC, id DESC',
    exportCols: [['ID', 'id'], ['Time', 'createdAt'], ['Session', 'sessionId'], ['Topic', 'topic'], ['Page', 'page'], ['User Question', 'message'], ['Bot Reply', 'reply']],
  },
}

async function loadHistory(kind, refId) {
  const rows = await query('SELECT * FROM term_history WHERE kind = ? AND ref_id = ? ORDER BY term ASC, id ASC', [kind, refId])
  return rows.map(mapHistory)
}

async function findRow(r, rawId, withHistory = false) {
  const id = parseId(rawId)
  const rows = await query(`SELECT * FROM \`${r.table}\` WHERE id = ? LIMIT 1`, [id])
  if (!rows[0]) throw new HttpError(404, 'Not found')
  if (withHistory && r.kind) {
    const history = await loadHistory(r.kind, id)
    return { raw: rows[0], doc: r.map(rows[0], history) }
  }
  return { raw: rows[0], doc: r.map(rows[0]) }
}

function buildWhere(r, reqQuery) {
  const clauses = []
  const params = []
  const q = String(reqQuery.q || '').trim().slice(0, 80)
  if (q && r.search?.length) {
    const like = `%${q.replace(/[%_\\]/g, '\\$&')}%`
    clauses.push(`(${r.search.map((col) => `\`${col}\` LIKE ?`).join(' OR ')})`)
    for (let i = 0; i < r.search.length; i++) params.push(like)
  }
  const f = String(reqQuery.filter || '')
  if (r.filters && Object.hasOwn(r.filters, f)) {
    const [sql, fParams] = r.filters[f]()
    clauses.push(`(${sql})`)
    params.push(...fParams)
  }
  return { whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params }
}

function buildOrder(r, reqQuery) {
  const sortKey = String(reqQuery.sort || '')
  const dir = String(reqQuery.dir || '').toLowerCase() === 'asc' ? 'ASC' : 'DESC'
  if (r.sortMap && Object.hasOwn(r.sortMap, sortKey)) {
    return `ORDER BY ${r.sortMap[sortKey]} ${dir}, id ${dir}`
  }
  return `ORDER BY ${r.defaultSort}`
}

/* Dashboard */
adminRoutes.get('/dashboard', async (req, res) => {
  const nowDay = today()
  const weekAhead = today(7)
  const monthAgo = today(-30)
  const month = nowDay.slice(0, 7)
  const start = new Date(`${month}-01T00:00:00Z`)
  start.setUTCMonth(start.getUTCMonth() - 5)
  const startStr = start.toISOString().slice(0, 10)

  const [
    [{ total: members }],
    [{ total: active }],
    [{ total: expiringCount }],
    [{ total: expiredCount }],
    [{ total: ptActive }],
    [{ total: ptTotal }],
    expiringRows,
    expiredRows,
    followupRows,
    [dueGym],
    [duePt],
    revenueRows,
    recentPaymentRows,
    inquiryPipelineRows,
  ] = await Promise.all([
    query('SELECT COUNT(*) AS total FROM members'),
    query('SELECT COUNT(*) AS total FROM members WHERE end_date >= ?', [nowDay]),
    query('SELECT COUNT(*) AS total FROM members WHERE end_date >= ? AND end_date <= ?', [nowDay, weekAhead]),
    query("SELECT COUNT(*) AS total FROM members WHERE end_date <> '' AND end_date < ?", [nowDay]),
    query('SELECT COUNT(*) AS total FROM pt_clients WHERE end_date >= ?', [nowDay]),
    query('SELECT COUNT(*) AS total FROM pt_clients'),
    query('SELECT * FROM members WHERE end_date >= ? AND end_date <= ? ORDER BY end_date ASC LIMIT 50', [nowDay, weekAhead]),
    query("SELECT * FROM members WHERE end_date <> '' AND end_date < ? AND end_date >= ? ORDER BY end_date DESC LIMIT 50", [nowDay, monthAgo]),
    query("SELECT * FROM inquiries WHERE (followup_date <> '' AND followup_date <= ? AND status NOT IN ('Joined','Not interested')) OR (status = 'New' AND source = 'Website') ORDER BY (followup_date = '') ASC, followup_date ASC LIMIT 50", [nowDay]),
    query(`SELECT COALESCE(SUM(GREATEST(0, ${BAL_SQL})), 0) AS amt, COALESCE(SUM(${BAL_SQL} > 0), 0) AS cnt FROM members`),
    query(`SELECT COALESCE(SUM(GREATEST(0, ${BAL_SQL})), 0) AS amt, COALESCE(SUM(${BAL_SQL} > 0), 0) AS cnt FROM pt_clients`),
    query("SELECT LEFT(date, 7) AS m, COALESCE(SUM(CASE WHEN kind='gym' THEN amount ELSE 0 END), 0) AS gym, COALESCE(SUM(CASE WHEN kind='pt' THEN amount ELSE 0 END), 0) AS pt FROM payments WHERE date >= ? GROUP BY LEFT(date, 7)", [startStr]),
    query('SELECT * FROM payments ORDER BY date DESC, created_at DESC, id DESC LIMIT 8'),
    query('SELECT status, COUNT(*) AS cnt FROM inquiries GROUP BY status'),
  ])

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(start)
    d.setUTCMonth(d.getUTCMonth() + i)
    const k = d.toISOString().slice(0, 7)
    const f = revenueRows.find((x) => x.m === k)
    return { month: k, gym: Number(f?.gym || 0), pt: Number(f?.pt || 0) }
  })

  const pipeline = Object.fromEntries(INQUIRY_STATUSES.map((s) => [s, 0]))
  for (const row of inquiryPipelineRows) pipeline[row.status] = Number(row.cnt)

  res.json({
    members: Number(members),
    active: Number(active),
    ptActive: Number(ptActive),
    ptTotal: Number(ptTotal),
    expiring: expiringRows.map((r) => mapMember(r)),
    expired: expiredRows.map((r) => mapMember(r)),
    followups: followupRows.map(mapInquiry),
    months,
    recentPayments: recentPaymentRows.map(mapPayment),
    breakdown: {
      active: Math.max(0, Number(active) - Number(expiringCount)),
      expiring: Number(expiringCount),
      expired: Number(expiredCount),
      noDate: Math.max(0, Number(members) - Number(active) - Number(expiredCount)),
    },
    pipeline,
    due: {
      amount: Math.round((Number(dueGym.amt || 0) + Number(duePt.amt || 0)) * 100) / 100,
      people: Number(dueGym.cnt || 0) + Number(duePt.cnt || 0),
    },
  })
})

/* Atomic transactional payment helper */
async function takePayment(r, refId, b, user) {
  const amount = Number(b.amount)
  if (!Number.isFinite(amount) || amount <= 0) throw new HttpError(400, 'Enter an amount')
  const mode = modeStr(b.mode ?? '')
  const date = dateStr(b.date || today(), 'Payment date')
  const note = str(b.note, 500, 'Note')

  return withTx(async (conn) => {
    const [rows] = await conn.execute(`SELECT * FROM \`${r.table}\` WHERE id = ? FOR UPDATE`, [refId])
    const holder = rows[0]
    if (!holder) throw new HttpError(404, 'Not found')
    const currentBal = Math.round((Number(holder.total_amount) + Number(holder.previous_due) - Number(holder.discount) - Number(holder.paid)) * 100) / 100
    if (amount > currentBal) throw new HttpError(400, 'Amount is more than the balance')

    await conn.execute(`UPDATE \`${r.table}\` SET paid = paid + ? WHERE id = ?`, [amount, refId])
    await conn.execute(
      'INSERT INTO payments (kind, ref_id, term, name, amount, date, mode, received_by, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [r.kind, refId, holder.term, holder.name, amount, date, mode, user.username, note],
    )
    const [updated] = await conn.execute(`SELECT * FROM \`${r.table}\` WHERE id = ?`, [refId])
    const [hist] = await conn.execute('SELECT * FROM term_history WHERE kind = ? AND ref_id = ? ORDER BY term ASC, id ASC', [r.kind, refId])
    return r.map(updated[0], hist.map(mapHistory))
  })
}

for (const key of ['members', 'pt']) {
  const r = RESOURCES[key]
  adminRoutes.get(`/${key}/:id/payments`, async (req, res) => {
    const rows = await query('SELECT * FROM payments WHERE kind = ? AND ref_id = ? ORDER BY date DESC, id DESC', [r.kind, parseId(req.params.id)])
    res.json(rows.map(mapPayment))
  })
  adminRoutes.post(`/${key}/:id/payments`, async (req, res) => {
    res.status(201).json(await takePayment(r, parseId(req.params.id), req.body, req.user))
  })
  adminRoutes.post(`/${key}/:id/renew`, async (req, res) => {
    const refId = parseId(req.params.id)
    const b = req.body
    const joinDate = dateStr(b.joinDate, 'Start date')
    const endDate = dateStr(b.endDate, 'End date')
    const totalAmount = money(b.totalAmount, 'Plan price')
    const discount = money(b.discount || 0, 'Discount')
    const firstPayment = money(b.paidNow || 0, 'Paid now')
    const plan = reqStr(b.plan, 150, 'Plan')
    const paymentMode = modeStr(b.paymentMode || '')
    const balanceDueDate = dateStr(b.balanceDueDate || '', 'Balance due date')

    const updated = await withTx(async (conn) => {
      const [rows] = await conn.execute(`SELECT * FROM \`${r.table}\` WHERE id = ? FOR UPDATE`, [refId])
      const cur = rows[0]
      if (!cur) throw new HttpError(404, 'Not found')
      const prevBal = Math.max(0, Math.round((Number(cur.total_amount) + Number(cur.previous_due) - Number(cur.discount) - Number(cur.paid)) * 100) / 100)
      validateBilling({ joinDate, endDate, totalAmount, previousDue: prevBal, discount })
      const newBal = Math.max(0, Math.round((totalAmount + prevBal - discount) * 100) / 100)
      if (firstPayment > newBal) throw new HttpError(400, 'Amount paid is more than the total')

      await conn.execute(
        'INSERT INTO term_history (kind, ref_id, term, plan, join_date, end_date, total_amount, discount, paid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [r.kind, refId, cur.term, cur.plan, cur.join_date, cur.end_date, cur.total_amount, cur.discount, cur.paid],
      )
      const nextTerm = cur.term + 1
      if (key === 'pt') {
        const sessions = b.sessions !== undefined && b.sessions !== '' ? posInt(b.sessions, 0, 'Sessions') : cur.sessions
        await conn.execute(
          `UPDATE pt_clients SET previous_due = ?, plan = ?, join_date = ?, end_date = ?, total_amount = ?, discount = ?, paid = ?, term = ?, balance_due_date = ?, payment_mode = ?, sessions = ?, sessions_done = 0 WHERE id = ?`,
          [prevBal, plan, joinDate, endDate, totalAmount, discount, firstPayment, nextTerm, balanceDueDate, paymentMode, sessions, refId],
        )
      } else {
        await conn.execute(
          `UPDATE members SET previous_due = ?, plan = ?, join_date = ?, end_date = ?, total_amount = ?, discount = ?, paid = ?, term = ?, balance_due_date = ?, payment_mode = ? WHERE id = ?`,
          [prevBal, plan, joinDate, endDate, totalAmount, discount, firstPayment, nextTerm, balanceDueDate, paymentMode, refId],
        )
      }
      if (firstPayment > 0) {
        await conn.execute(
          'INSERT INTO payments (kind, ref_id, term, name, amount, date, mode, received_by, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [r.kind, refId, nextTerm, cur.name, firstPayment, today(), paymentMode, req.user.username, 'Renewal'],
        )
      }
      const [after] = await conn.execute(`SELECT * FROM \`${r.table}\` WHERE id = ?`, [refId])
      const [hist] = await conn.execute('SELECT * FROM term_history WHERE kind = ? AND ref_id = ? ORDER BY term ASC, id ASC', [r.kind, refId])
      return r.map(after[0], hist.map(mapHistory))
    })
    res.json(updated)
  })
}

/* Quick PT session increment/decrement */
adminRoutes.post('/pt/:id/session', async (req, res) => {
  const id = parseId(req.params.id)
  const delta = Number(req.body.delta ?? 1) === -1 ? -1 : 1
  const rows = await query('SELECT * FROM pt_clients WHERE id = ? LIMIT 1', [id])
  if (!rows[0]) throw new HttpError(404, 'Not found')
  const cur = rows[0]
  const nextDone = Math.max(0, cur.sessions > 0 ? Math.min(cur.sessions, cur.sessions_done + delta) : cur.sessions_done + delta)
  await query('UPDATE pt_clients SET sessions_done = ? WHERE id = ?', [nextDone, id])
  const [updated] = await query('SELECT * FROM pt_clients WHERE id = ? LIMIT 1', [id])
  res.json(mapPt(updated))
})

/* Delete payment (owner only, atomic rollback of paid amount) */
adminRoutes.delete('/payments/:id', requireOwner, async (req, res) => {
  const payId = parseId(req.params.id)
  await withTx(async (conn) => {
    const [pRows] = await conn.execute('SELECT * FROM payments WHERE id = ? FOR UPDATE', [payId])
    const p = pRows[0]
    if (!p) throw new HttpError(404, 'Not found')
    const table = p.kind === 'pt' ? 'pt_clients' : 'members'
    const [hRows] = await conn.execute(`SELECT * FROM \`${table}\` WHERE id = ? FOR UPDATE`, [p.ref_id])
    const holder = hRows[0]
    if (holder && holder.term !== p.term) throw new HttpError(400, 'This payment belongs to an earlier term and is locked')
    await conn.execute('DELETE FROM payments WHERE id = ?', [payId])
    if (holder) await conn.execute(`UPDATE \`${table}\` SET paid = GREATEST(0, paid - ?) WHERE id = ?`, [p.amount, holder.id])
  })
  res.json({ ok: true })
})

/* Website settings and staff logins */
adminRoutes.get('/settings', async (req, res) => {
  const rows = await query('SELECT * FROM settings WHERE id = ? LIMIT 1', ['site'])
  res.json(mapSettings(rows[0]))
})
adminRoutes.put('/settings', requireOwner, async (req, res) => {
  const b = req.body
  const fields = {
    name: str(b.name || 'Power Zone Gym', 120, 'Name'),
    phone: str(b.phone, 40, 'Phone'),
    whatsapp: str(b.whatsapp, 40, 'WhatsApp'),
    email: str(b.email, 160, 'Email'),
    address: str(b.address, 500, 'Address'),
    instagram: str(b.instagram, 500, 'Instagram'),
    facebook: str(b.facebook, 500, 'Facebook'),
    weekday_open: str(b.weekdayOpen || '06:00', 10, 'Weekday open'),
    weekday_close: str(b.weekdayClose || '23:00', 10, 'Weekday close'),
    sunday_open: str(b.sundayOpen || '08:00', 10, 'Sunday open'),
    sunday_close: str(b.sundayClose || '14:00', 10, 'Sunday close'),
  }
  await query(
    `INSERT INTO settings (id, name, phone, whatsapp, email, address, instagram, facebook, weekday_open, weekday_close, sunday_open, sunday_close)
     VALUES ('site', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name), phone = VALUES(phone), whatsapp = VALUES(whatsapp), email = VALUES(email),
       address = VALUES(address), instagram = VALUES(instagram), facebook = VALUES(facebook),
       weekday_open = VALUES(weekday_open), weekday_close = VALUES(weekday_close),
       sunday_open = VALUES(sunday_open), sunday_close = VALUES(sunday_close)`,
    Object.values(fields),
  )
  const rows = await query('SELECT * FROM settings WHERE id = ? LIMIT 1', ['site'])
  res.json(mapSettings(rows[0]))
})

adminRoutes.get('/users', requireOwner, async (req, res) => {
  const rows = await query('SELECT id, username, role, created_at FROM users ORDER BY username ASC')
  res.json(rows.map((u) => ({ id: u.id, username: u.username, role: u.role, createdAt: u.created_at })))
})
adminRoutes.post('/users', requireOwner, async (req, res) => {
  const username = str(req.body.username, 40, 'Username').toLowerCase()
  if (!USERNAME_RE.test(username)) throw new ValidationError('Username: 3 to 40 letters, numbers, dots or dashes')
  checkPassword(req.body.password)
  const role = req.body.role === 'owner' ? 'owner' : 'staff'
  const hashed = await hash(req.body.password)
  const result = await query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, hashed, role])
  res.status(201).json({ id: result.insertId, username, role })
})
adminRoutes.delete('/users/:id', requireOwner, async (req, res) => {
  const targetId = parseId(req.params.id)
  if (targetId === req.user.id) throw new HttpError(400, 'You cannot delete your own login')
  await query('DELETE FROM users WHERE id = ?', [targetId])
  res.json({ ok: true })
})

/* Photos. Member photos are private; website photos are public. */
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5e6, files: 1 } })
const kindOf = (b) => b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'jpg' : b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'png' : b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null
adminRoutes.post('/upload/:scope', upload.single('photo'), async (req, res) => {
  const scope = req.params.scope
  if (!['members', 'site'].includes(scope)) throw new HttpError(404, 'Not found')
  if (scope === 'site' && req.user.role !== 'owner') throw new HttpError(403, 'Only the owner can do this')
  const ext = req.file && kindOf(req.file.buffer)
  if (!ext) throw new HttpError(400, 'Choose a JPG, PNG or WebP photo')
  const file = `${Date.now()}-${randomBytes(5).toString('hex')}.${ext}`
  await fs.mkdir(path.join(config.uploads, scope), { recursive: true })
  await fs.writeFile(path.join(config.uploads, scope, file), req.file.buffer)
  res.status(201).json({ url: scope === 'members' ? `/api/admin/photos/${file}` : `/uploads/site/${file}` })
})
adminRoutes.get('/photos/:file', (req, res, next) => {
  if (!/^[\w-]+\.(jpe?g|png|webp)$/i.test(req.params.file)) throw new HttpError(404, 'Not found')
  res.sendFile(req.params.file, { root: path.join(config.uploads, 'members'), maxAge: '1d', cacheControl: true }, (e) => e && !res.headersSent && next(new HttpError(404, 'Not found')))
})

/* Generic CRUD Lists, CSV Export & Forms */
adminRoutes.param('resource', (req, res, next, key) => {
  if (!Object.hasOwn(RESOURCES, key)) throw new HttpError(404, 'Not found')
  req.r = RESOURCES[key]
  if (req.method !== 'GET' && (req.r.readOnly || (req.r.owner && req.user.role !== 'owner'))) {
    throw new HttpError(403, 'Only the owner can do this')
  }
  next()
})

const csvCell = (v) => {
  const s = String(v ?? '')
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

adminRoutes.get('/:resource/export', async (req, res) => {
  const r = req.r
  if (!r.exportCols) throw new HttpError(404, 'Export not available')
  const { whereSql, params } = buildWhere(r, req.query)
  const orderSql = buildOrder(r, req.query)
  const rows = await query(`SELECT * FROM \`${r.table}\` ${whereSql} ${orderSql} LIMIT 5000`, params)
  const items = rows.map((row) => r.map(row))
  const header = r.exportCols.map(([h]) => csvCell(h)).join(',')
  const body = items.map((item) => r.exportCols.map(([, k]) => csvCell(item[k])).join(',')).join('\r\n')
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="powerzone-${req.params.resource}-${today()}.csv"`)
  res.send(`\uFEFF${header}\r\n${body}`)
})

adminRoutes.get('/:resource', async (req, res) => {
  const r = req.r
  const page = Math.max(1, parseInt(req.query.page, 10) || 1)
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 25))
  const offset = (page - 1) * limit
  const { whereSql, params } = buildWhere(r, req.query)
  const orderSql = buildOrder(r, req.query)
  const [rows, [{ total }]] = await Promise.all([
    query(`SELECT * FROM \`${r.table}\` ${whereSql} ${orderSql} LIMIT ${limit} OFFSET ${offset}`, params),
    query(`SELECT COUNT(*) AS total FROM \`${r.table}\` ${whereSql}`, params),
  ])
  res.json({
    items: rows.map((row) => r.map(row)),
    total: Number(total),
    page,
    pages: Math.max(1, Math.ceil(Number(total) / limit)),
  })
})

adminRoutes.get('/:resource/:id', async (req, res) => {
  const { doc } = await findRow(req.r, req.params.id, true)
  res.json(doc)
})

adminRoutes.post('/:resource', async (req, res) => {
  const r = req.r
  const data = r.build(req.body, null)
  const paidNow = r.kind ? money(req.body.paidNow || 0, 'Paid now') : 0
  if (r.kind) {
    const due = Math.max(0, (data.total_amount || 0) - (data.discount || 0))
    if (paidNow > due) throw new HttpError(400, 'Amount paid is more than the total')
  }
  const cols = Object.keys(data)
  const vals = cols.map((k) => data[k])
  const placeholders = cols.map(() => '?').join(', ')

  const created = await withTx(async (conn) => {
    const [result] = await conn.execute(`INSERT INTO \`${r.table}\` (${cols.map((c) => `\`${c}\``).join(', ')}) VALUES (${placeholders})`, vals)
    const newId = result.insertId
    if (r.kind && paidNow > 0) {
      await conn.execute(`UPDATE \`${r.table}\` SET paid = ? WHERE id = ?`, [paidNow, newId])
      await conn.execute(
        'INSERT INTO payments (kind, ref_id, term, name, amount, date, mode, received_by, note) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?)',
        [r.kind, newId, data.name, paidNow, data.join_date || today(), data.payment_mode || '', req.user.username, 'Initial payment'],
      )
    }
    const [rows] = await conn.execute(`SELECT * FROM \`${r.table}\` WHERE id = ?`, [newId])
    return r.map(rows[0], [])
  })
  res.status(201).json(created)
})

adminRoutes.put('/:resource/:id', async (req, res) => {
  const r = req.r
  const id = parseId(req.params.id)
  const { raw } = await findRow(r, id)
  const data = r.build(req.body, raw)
  if (r.kind) {
    const afterDiscount = Number(data.total_amount) + Number(raw.previous_due) - Number(data.discount)
    if (afterDiscount < Number(raw.paid)) {
      throw new HttpError(400, 'Total after discount is less than what is already paid')
    }
  }
  const cols = Object.keys(data)
  const setSql = cols.map((c) => `\`${c}\` = ?`).join(', ')
  await query(`UPDATE \`${r.table}\` SET ${setSql} WHERE id = ?`, [...cols.map((k) => data[k]), id])
  const { doc } = await findRow(r, id, true)
  res.json(doc)
})

adminRoutes.delete('/:resource/:id', requireOwner, async (req, res) => {
  const r = req.r
  const id = parseId(req.params.id)
  await findRow(r, id)
  await withTx(async (conn) => {
    if (r.kind) await conn.execute('DELETE FROM term_history WHERE kind = ? AND ref_id = ?', [r.kind, id])
    await conn.execute(`DELETE FROM \`${r.table}\` WHERE id = ?`, [id])
  })
  res.json({ ok: true })
})
