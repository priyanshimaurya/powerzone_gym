import { niceDate, rupees } from '../lib.js'

export const MODES = ['UPI', 'Cash', 'Card', 'Bank transfer']
const GENDER = ['Male', 'Female', 'Other']
const f = (key, label, type = 'text', extra = {}) => ({ key, label, type, ...extra })
const req = { required: true }
const people = [f('name', 'Name', 'text', req), f('mobile', 'Mobile', 'tel', req), f('altMobile', 'Other mobile', 'tel'), f('gender', 'Gender', 'select', { options: GENDER })]
export const term = [
  f('plan', 'Plan', 'plan', req), f('joinDate', 'Start date', 'date', req), f('endDate', 'End date', 'date', req),
  f('totalAmount', 'Plan price (₹)', 'number', req), f('discount', 'Discount (₹)', 'number'),
  f('paidNow', 'Paid now (₹)', 'number', { newOnly: true }), f('paymentMode', 'Paid by', 'select', { options: MODES }), f('balanceDueDate', 'Balance due on', 'date'),
]
const shown = [f('order', 'Position', 'number'), f('active', 'Show on website', 'check')]
const site = 'Changes here update the public website immediately.'

export const RESOURCES = {
  members: {
    title: 'Members', one: 'member', billed: true, kind: 'gym', exportable: true,
    filters: { active: 'Active', expiring: 'Ending in 7 days', expired: 'Expired', due: 'Balance due' },
    cols: [['Member', 'person', 'name'], ['Plan', 'plan', 'plan'], ['Ends', 'ends', 'endDate'], ['Balance', 'balance', 'balance']],
    fields: [...people, f('photo', 'Photo', 'photo', { scope: 'members' }), ...term, f('trainer', 'Trainer', 'trainer'), f('dob', 'Date of birth', 'date'), f('address', 'Address'), f('referredBy', 'Referred by'), f('lockerNo', 'Locker number'), f('parkingNo', 'Parking number'), f('notes', 'Notes', 'area')],
  },
  pt: {
    title: 'PT clients', one: 'PT client', billed: true, kind: 'pt', exportable: true,
    filters: { active: 'Active', expiring: 'Ending in 7 days', expired: 'Expired', due: 'Balance due' },
    cols: [['Client', 'person', 'name'], ['Package', 'plan', 'plan'], ['Trainer', 'trainer', 'trainer'], ['Sessions', 'sessions', 'sessions'], ['Ends', 'ends', 'endDate'], ['Balance', 'balance', 'balance']],
    fields: [...people, ...term, f('trainer', 'Trainer', 'trainer'), f('sessions', 'Sessions in package', 'number'), f('sessionsDone', 'Sessions done', 'number'), f('notes', 'Notes', 'area')],
  },
  inquiries: {
    title: 'Enquiries', one: 'enquiry', exportable: true,
    filters: { followup: 'Follow up today', new: 'New', trial: 'Trial booked', website: 'From website' },
    cols: [['Name', 'person', 'name'], ['Interested in', 'interest', 'interest'], ['Status', 'status', 'status'], ['Follow up', (r) => niceDate(r.followupDate) || '—', 'followupDate'], ['Source', 'source', 'source']],
    fields: [...people, f('email', 'Email', 'email'), f('interest', 'Interested in'), f('source', 'Source', 'select', { options: ['Walk-in', 'Call', 'WhatsApp', 'Google', 'Instagram', 'Website', 'Referral', 'Banner', 'Just Dial'] }), f('status', 'Status', 'select', { options: ['New', 'Follow up', 'Trial booked', 'Joined', 'Not interested'], blank: false }), f('followupDate', 'Follow up on', 'date'), f('trialDate', 'Trial on', 'date'), f('attendedBy', 'Attended by'), f('address', 'Address'), f('message', 'Their message', 'area'), f('notes', 'Notes', 'area')],
  },
  payments: {
    title: 'Payments', one: 'payment', readOnly: true, exportable: true,
    filters: { month: 'This month', gym: 'Membership', pt: 'Personal training' },
    cols: [['Date', (r) => niceDate(r.date), 'date'], ['Name', 'name', 'name'], ['For', 'kind'], ['Amount', 'amount', 'amount'], ['Paid by', 'mode', 'mode'], ['Received by', 'receivedBy', 'receivedBy']],
  },
  parking: {
    title: 'Parking', one: 'vehicle', exportable: true,
    cols: [['Name', 'name', 'name'], ['Vehicle number', 'vehicleNumber', 'vehicleNumber']],
    fields: [f('name', 'Name', 'text', req), f('vehicleNumber', 'Vehicle number', 'text', req)],
  },
  chats: {
    title: 'Chat logs', one: 'chat log', readOnly: true, exportable: true,
    note: 'Questions visitors asked inside the Ask AI chatbot on your website.',
    cols: [
      ['Time', (r) => (r.createdAt ? new Date(r.createdAt.replace(' ', 'T') + (r.createdAt.endsWith('Z') ? '' : 'Z')).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''), 'createdAt'],
      ['Topic', 'topic', 'topic'],
      ['Question', 'message'],
      ['Page', 'page', 'page'],
    ],
  },
  plans: {
    title: 'Plans and prices', one: 'plan', owner: true, note: site,
    cols: [['Type', (r) => (r.kind === 'pt' ? 'Personal training' : 'Membership'), 'kind'], ['Name', 'tier', 'tier'], ['Months', 'months', 'months'], ['Price', (r) => rupees(r.price), 'price'], ['On website', 'active']],
    fields: [f('kind', 'Type', 'select', { options: [['gym', 'Membership'], ['pt', 'Personal training']], blank: false }), f('tier', 'Name', 'text', req), f('months', 'Months', 'number', req), f('price', 'Price (₹)', 'number', req), f('sessions', 'Sessions (personal training)', 'number'), f('includes', 'What is included'), ...shown],
  },
  trainers: {
    title: 'Trainers', one: 'trainer', owner: true, note: site,
    cols: [['Name', 'person', 'name'], ['Role', 'role', 'role'], ['On website', 'active']],
    fields: [f('name', 'Name', 'text', req), f('role', 'Role'), f('bio', 'One line about them'), f('photo', 'Photo', 'photo', { scope: 'site' }), ...shown],
  },
  products: {
    title: 'Supplements', one: 'product', owner: true, note: site,
    cols: [['Product', 'person', 'name'], ['Brand', 'brand', 'brand'], ['Type', 'category', 'category'], ['Price', (r) => (r.price ? rupees(r.price) : 'Ask price'), 'price'], ['On website', 'active']],
    fields: [f('name', 'Product', 'text', req), f('brand', 'Brand'), f('category', 'Type'), f('price', 'Price (₹), leave empty for "Ask the price"', 'number'), f('photo', 'Photo', 'photo', { scope: 'site' }), ...shown],
  },
  reviews: {
    title: 'Reviews', one: 'review', owner: true, note: `${site} Add only real reviews, with permission.`,
    cols: [['Name', 'name', 'name'], ['Review', 'text'], ['On website', 'active']],
    fields: [f('name', 'Name', 'text', req), f('text', 'Review', 'area', req), ...shown],
  },
}

export const SETTINGS = [
  f('phone', 'Phone, as shown'),
  f('whatsapp', 'WhatsApp & call number (with 91, no spaces)'),
  f('email', 'Email', 'email'),
  f('address', 'Address', 'area'),
  f('instagram', 'Instagram link', 'url'),
  f('facebook', 'Facebook link', 'url'),
  f('weekdayOpen', 'Monday to Saturday opens', 'time'),
  f('weekdayClose', 'Monday to Saturday closes', 'time'),
  f('sundayOpen', 'Sunday opens', 'time'),
  f('sundayClose', 'Sunday closes', 'time'),
]
