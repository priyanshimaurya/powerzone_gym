// Needs a running MySQL server with credentials in server/.env (or DB_* env vars).
// Uses a separate powerzone_test database that it empties.
// DB_PASSWORD=yourpass npm test
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-1234'
process.env.TRUST_PROXY = '0'
process.env.DB_NAME = process.env.TEST_DB_NAME || 'powerzone_test'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
process.env.UPLOAD_DIR = path.join(os.tmpdir(), `pz-test-${process.pid}`)

const { config } = await import('../src/config.js')
const { createApp } = await import('../src/app.js')
const { hash } = await import('../src/auth.js')
const { closeDB, connectDB, query } = await import('../src/db.js')
const { readTable } = await import('../src/scripts/sql-dump.js')

let server, base
const jar = {}
const call = async (who, method, url, body) => {
  const res = await fetch(base + url, {
    method,
    redirect: 'manual',
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(jar[who] && { Cookie: jar[who] }) },
    body: body && JSON.stringify(body),
  })
  const c = res.headers.get('set-cookie')
  if (c && who) jar[who] = c.split(';')[0]
  return { status: res.status, body: await res.json().catch(() => null), headers: res.headers }
}

const hasMysqlCreds = Boolean(config.db.password || config.db.url || process.env.TEST_MYSQL === '1')

if (hasMysqlCreds) {
  before(async () => {
    await connectDB()
    for (const tbl of ['chat_logs', 'payments', 'term_history', 'pt_clients', 'members', 'inquiries', 'parking', 'plans', 'trainers', 'products', 'reviews', 'settings', 'users']) {
      await query(`DELETE FROM \`${tbl}\``)
    }
    await query('INSERT INTO users (username, role, password) VALUES (?, ?, ?), (?, ?, ?)', [
      'boss', 'owner', await hash('owner-pass-1'),
      'desk', 'staff', await hash('staff-pass-1'),
    ])
    server = createApp().listen(0)
    base = `http://127.0.0.1:${server.address().port}/api`
    await call('boss', 'POST', '/login', { username: 'boss', password: 'owner-pass-1' })
    await call('desk', 'POST', '/login', { username: 'desk', password: 'staff-pass-1' })
  })
  after(async () => {
    server.close()
    await closeDB()
  })

  const member = (x) => ({ name: 'Test One', mobile: '9876543210', plan: '1 Month Gold', joinDate: '2026-12-01', endDate: '2026-12-31', totalAmount: 4000, discount: 500, paymentMode: 'UPI', ...x })

  test('member data is closed to visitors, and logins resist injection', async () => {
    for (const u of ['/admin/members', '/admin/dashboard', '/admin/photos/a.jpg', '/admin/users']) assert.equal((await call(null, 'GET', u)).status, 401)
    assert.equal((await call(null, 'POST', '/login', { username: "' OR '1'='1", password: "' OR '1'='1" })).status, 401)
    const users = await call('boss', 'GET', '/admin/users')
    assert.ok(!JSON.stringify(users.body).includes('$2'))
  })
  test('staff can work but cannot delete or change the website', async () => {
    const m = await call('desk', 'POST', '/admin/members', member())
    assert.equal(m.status, 201)
    assert.equal((await call('desk', 'DELETE', `/admin/members/${m.body.id}`)).status, 403)
    for (const u of ['/admin/plans', '/admin/users']) assert.equal((await call('desk', 'POST', u, { tier: 'x' })).status, 403)
    assert.equal((await call('desk', 'PUT', '/admin/settings', { phone: '1' })).status, 403)
    assert.equal((await call('desk', 'PUT', `/admin/members/${m.body.id}`, { paid: 4000 })).body.paid, 0)
  })
  test('payments, over-payment, renewal and undo keep the balance right', async () => {
    const m = (await call('desk', 'POST', '/admin/members', member({ paidNow: 1000 }))).body
    assert.equal(m.balance, 2500)
    const pay = (amount) => call('desk', 'POST', `/admin/members/${m.id}/payments`, { amount, mode: 'Cash' })
    assert.equal((await pay(2501)).status, 400)
    assert.equal((await pay(-5)).status, 400)
    const both = await Promise.all([pay(2000), pay(2000)])
    assert.deepEqual(both.map((x) => x.status).sort(), [201, 400])
    const r = await call('desk', 'POST', `/admin/members/${m.id}/renew`, { plan: '1 Month Gold', joinDate: '2027-01-01', endDate: '2027-01-31', totalAmount: 4000, paidNow: 3000, paymentMode: 'UPI' })
    assert.equal(r.status, 200)
    assert.equal(r.body.balance, 1500)
    assert.equal(r.body.previousDue, 500)
    assert.equal(r.body.history.length, 1)
    const log = (await call('boss', 'GET', `/admin/members/${m.id}/payments`)).body
    assert.equal(log.length, 3)
    assert.equal((await call('boss', 'DELETE', `/admin/payments/${log.find((p) => p.term === 1).id}`)).status, 400)
    assert.equal((await call('boss', 'DELETE', `/admin/payments/${log.find((p) => p.term === 2).id}`)).status, 200)
    assert.equal((await call('boss', 'GET', `/admin/members/${m.id}`)).body.balance, 4500)
  })
  test('bad dates and odd searches are refused or harmless', async () => {
    assert.equal((await call('desk', 'POST', '/admin/members', member({ endDate: '2026-11-01' }))).status, 400)
    assert.equal((await call('desk', 'GET', '/admin/members?q=%25_\\&filter=__proto__&page=-3')).status, 200)
    assert.equal((await call('desk', 'GET', '/admin/constructor')).status, 404)
  })
  test('website enquiry reaches the admin panel; bots and bad numbers do not', async () => {
    assert.equal((await call(null, 'POST', '/enquiries', { name: 'Asha', mobile: '+91 98765 43210', interest: 'Zumba', status: 'Joined' })).status, 201)
    assert.equal((await call(null, 'POST', '/enquiries', { name: 'Asha', mobile: '123' })).status, 400)
    await call(null, 'POST', '/enquiries', { name: 'Bot', mobile: '9876543210', website: 'x' })
    const l = (await call('desk', 'GET', '/admin/inquiries')).body.items
    assert.equal(l.length, 1)
    assert.equal(l[0].mobile, '9876543210')
    assert.equal(l[0].status, 'New')
  })
  test('uploads accept real photos only', async () => {
    const up = async (bytes) => { const f = new FormData(); f.append('photo', new Blob([bytes]), 'a.png'); return fetch(`${base}/admin/upload/members`, { method: 'POST', headers: { Cookie: jar.desk }, body: f }) }
    assert.equal((await up('<script>')).status, 400)
    const ok = await up(Buffer.from('89504e470d0a1a0a00', 'hex'))
    assert.equal(ok.status, 201)
    const { url } = await ok.json()
    const p = url.replace('/api', '')
    assert.equal((await call(null, 'GET', p)).status, 401)
    assert.equal((await fetch(base + p, { headers: { Cookie: jar.desk } })).status, 200)
  })
  test('changing a password signs out other devices', async () => {
    const old = jar.desk
    assert.equal((await call('desk', 'POST', '/admin/password', { current: 'staff-pass-1', password: 'staff-pass-22' })).status, 200)
    assert.equal((await fetch(`${base}/admin/me`, { headers: { Cookie: old } })).status, 401)
    assert.equal((await call('desk', 'GET', '/admin/me')).status, 200)
  })
}

test('SQL backup reader handles quotes, NULL and brackets', () => {
  const sql = "CREATE TABLE `t` (\n  `id` int,\n  `n` text,\n  PRIMARY KEY (`id`)\n) ENGINE=InnoDB;\nINSERT INTO `t` VALUES\n(1,'O\\'Neil (A); it''s'),\n(2,NULL);\nINSERT INTO `t` VALUES (3,'');"
  assert.deepEqual(readTable(sql, 't'), [{ id: '1', n: "O'Neil (A); it's" }, { id: '2', n: null }, { id: '3', n: '' }])
})
