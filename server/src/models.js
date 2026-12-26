export const MODES = ['UPI', 'Cash', 'Card', 'Bank transfer', '']
export const INQUIRY_STATUSES = ['New', 'Follow up', 'Trial booked', 'Joined', 'Not interested']
export const USERNAME_RE = /^[a-z0-9._-]{3,40}$/

export class ValidationError extends Error {
  constructor(message) {
    super(message)
    this.status = 400
    this.name = 'ValidationError'
  }
}

export const isDate = (v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)))

export function str(v, max = 500, label = '') {
  if (v == null) return ''
  const s = String(v).trim()
  if (s.length > max) throw new ValidationError(`${label || 'Field'} is too long`)
  return s
}

export function reqStr(v, max = 120, label = 'Name') {
  const s = str(v, max, label)
  if (!s) throw new ValidationError(`${label} is required`)
  return s
}

export function dateStr(v, label = 'date') {
  const s = str(v, 10, label)
  if (!isDate(s)) throw new ValidationError('Enter a valid date')
  return s
}

export function money(v, label = 'Amount') {
  if (v === '' || v == null) return 0
  const n = Number(v)
  if (!Number.isFinite(n) || n < 0) throw new ValidationError(`${label} cannot be negative`)
  return Math.round(n * 100) / 100
}

export function posInt(v, min = 0, label = 'Value') {
  if (v === '' || v == null) return min
  const n = Math.floor(Number(v))
  if (!Number.isFinite(n) || n < min) throw new ValidationError(`${label} must be at least ${min}`)
  return n
}

export function modeStr(v) {
  const s = str(v, 30, 'Payment mode')
  if (!MODES.includes(s)) throw new ValidationError('Choose a valid payment mode')
  return s
}

export function boolNum(v, fallback = 1) {
  if (v === undefined || v === null || v === '') return fallback
  return v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0
}

export function computeBalance(row) {
  return Math.max(0, Math.round(((Number(row.totalAmount) || 0) + (Number(row.previousDue) || 0) - (Number(row.discount) || 0) - (Number(row.paid) || 0)) * 100) / 100)
}

export function validateBilling({ joinDate, endDate, totalAmount, previousDue = 0, discount = 0 }) {
  if (joinDate && endDate && endDate < joinDate) throw new ValidationError('End date is before the start date')
  if (discount > totalAmount + previousDue) throw new ValidationError('Discount is more than the total')
}

/* Row -> API JSON mappers */
const billingFromRow = (r) => ({
  id: r.id,
  name: r.name,
  mobile: r.mobile,
  altMobile: r.alt_mobile,
  gender: r.gender,
  notes: r.notes,
  plan: r.plan,
  joinDate: r.join_date,
  endDate: r.end_date,
  totalAmount: Number(r.total_amount) || 0,
  discount: Number(r.discount) || 0,
  paid: Number(r.paid) || 0,
  previousDue: Number(r.previous_due) || 0,
  paymentMode: r.payment_mode,
  balanceDueDate: r.balance_due_date,
  representative: r.representative,
  term: r.term,
  legacyId: r.legacy_id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

export const mapMember = (r, history = []) => {
  const obj = {
    ...billingFromRow(r),
    dob: r.dob,
    address: r.address,
    photo: r.photo,
    trainer: r.trainer,
    referredBy: r.referred_by,
    lockerNo: r.locker_no,
    parkingNo: r.parking_no,
    history,
  }
  obj.balance = computeBalance(obj)
  return obj
}

export const mapPt = (r, history = []) => {
  const obj = {
    ...billingFromRow(r),
    memberId: r.member_id,
    trainer: r.trainer,
    sessions: r.sessions,
    sessionsDone: r.sessions_done,
    history,
  }
  obj.balance = computeBalance(obj)
  return obj
}

export const mapPayment = (r) => ({
  id: r.id,
  kind: r.kind,
  refId: r.ref_id,
  term: r.term,
  name: r.name,
  amount: Number(r.amount) || 0,
  date: r.date,
  mode: r.mode,
  receivedBy: r.received_by,
  note: r.note,
  legacyId: r.legacy_id,
  createdAt: r.created_at,
})

export const mapInquiry = (r) => ({
  id: r.id,
  name: r.name,
  mobile: r.mobile,
  altMobile: r.alt_mobile,
  email: r.email,
  gender: r.gender,
  address: r.address,
  interest: r.interest,
  message: r.message,
  source: r.source,
  status: r.status,
  followupDate: r.followup_date,
  trialDate: r.trial_date,
  attendedBy: r.attended_by,
  notes: r.notes,
  legacyId: r.legacy_id,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

export const mapParking = (r) => ({
  id: r.id,
  name: r.name,
  vehicleNumber: r.vehicle_number,
  legacyId: r.legacy_id,
  createdAt: r.created_at,
})

export const mapPlan = (r) => ({
  id: r.id,
  kind: r.kind,
  tier: r.tier,
  months: r.months,
  price: Number(r.price) || 0,
  sessions: r.sessions,
  includes: r.includes,
  active: Boolean(r.active),
  order: r.sort_order,
})

export const mapTrainer = (r) => ({
  id: r.id,
  name: r.name,
  role: r.role,
  bio: r.bio,
  photo: r.photo,
  active: Boolean(r.active),
  order: r.sort_order,
})

export const mapProduct = (r) => ({
  id: r.id,
  name: r.name,
  brand: r.brand,
  category: r.category,
  price: r.price == null ? null : Number(r.price),
  photo: r.photo,
  active: Boolean(r.active),
  order: r.sort_order,
})

export const mapReview = (r) => ({
  id: r.id,
  name: r.name,
  text: r.text,
  active: Boolean(r.active),
  order: r.sort_order,
})

export const mapSettings = (r) => (r ? {
  id: r.id,
  name: r.name,
  phone: r.phone,
  whatsapp: r.whatsapp,
  email: r.email,
  address: r.address,
  instagram: r.instagram,
  facebook: r.facebook,
  weekdayOpen: r.weekday_open,
  weekdayClose: r.weekday_close,
  sundayOpen: r.sunday_open,
  sundayClose: r.sunday_close,
} : null)

export const mapHistory = (r) => ({
  term: r.term,
  plan: r.plan,
  joinDate: r.join_date,
  endDate: r.end_date,
  totalAmount: Number(r.total_amount) || 0,
  discount: Number(r.discount) || 0,
  paid: Number(r.paid) || 0,
})

export const mapChatLog = (r) => ({
  id: r.id,
  sessionId: r.session_id,
  visitorName: r.visitor_name || '',
  visitorMobile: r.visitor_mobile || '',
  message: r.message,
  reply: r.reply,
  topic: r.topic,
  page: r.page,
  createdAt: r.created_at,
})
