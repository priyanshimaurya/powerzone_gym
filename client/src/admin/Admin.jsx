import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import fallback from '../../../shared/site-content.json'
import { api, niceDate, rupees } from '../lib.js'
import './admin.css'
import { Dialog, Form } from './Fields.jsx'
import Resource, { reminder, wa } from './Resource.jsx'
import { RESOURCES, SETTINGS } from './resources.js'

const Ctx = createContext(null)
export const useAdmin = () => useContext(Ctx)

const ICONS = {
  dashboard: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>,
  members: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  pt: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6.5 6.5h11v11h-11z" opacity="0"/><path d="M2 12h4M18 12h4M6 8v8M18 8v8M9 10v4M15 10v4M6 12h12"/></svg>,
  inquiries: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  payments: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>,
  parking: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/></svg>,
  chats: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4c0-1.1.9-2 2-2h8a2 2 0 0 1 2 2z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/></svg>,
  plans: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>,
  trainers: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>,
  products: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18"/></svg>,
  reviews: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  settings: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
}

function Login({ onIn }) {
  const [error, setError] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  async function go(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try { onIn(await api('/login', { body: Object.fromEntries(new FormData(e.currentTarget)) })) }
    catch (x) { setError(x.message) }
    setBusy(false)
  }
  return (
    <main className="login-wrap">
      <section className="login-side">
        <img src="/img/logo.png" alt="Power Zone Gym" width="360" height="144" />
        <h1>Gym operations, in one place.</h1>
        <p>Manage memberships, PT sessions, collections, renewals, enquiries, and live website content powered by MySQL.</p>
        <div className="login-feats">
          <span>✓ Atomic payment ledger</span>
          <span>✓ WhatsApp renewal reminders</span>
          <span>✓ Live revenue analytics</span>
        </div>
      </section>
      <section className="login-panel">
        <form onSubmit={go} className="login-form">
          <img className="login-logo-sm" src="/img/logo-black.png" alt="Power Zone Gym" width="360" height="144" />
          <h2>Staff sign in</h2>
          <p className="login-sub">Enter your username and password to continue.</p>
          <label>Username<input name="username" autoComplete="username" autoCapitalize="none" placeholder="e.g. raj" required /></label>
          <label>Password
            <span className="pw-field">
              <input name="password" type={showPw ? 'text' : 'password'} autoComplete="current-password" required />
              <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'}>{showPw ? 'Hide' : 'Show'}</button>
            </span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <Link to="/" className="back-site">← Back to public website</Link>
        </form>
      </section>
    </main>
  )
}

function RevenueChart({ months }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(1000, ...months.map((m) => m.gym + m.pt))
  const total6m = months.reduce((a, m) => a + m.gym + m.pt, 0)
  const activeItem = hover !== null ? months[hover] : months.at(-1)
  return (
    <div className="rev-card">
      <div className="rev-head">
        <div>
          <h2>Revenue trend (6 months)</h2>
          <p className="rev-sub">Total collected: <strong>{rupees(total6m)}</strong></p>
        </div>
        {activeItem && (
          <div className="rev-readout" aria-live="polite">
            <small>{new Date(`${activeItem.month}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</small>
            <strong>{rupees(activeItem.gym + activeItem.pt)}</strong>
            <span>Gym {rupees(activeItem.gym)} · PT {rupees(activeItem.pt)}</span>
          </div>
        )}
      </div>
      <div className="rev-bars" role="img" aria-label="6-month revenue stacked bar chart">
        {months.map((m, i) => {
          const sum = m.gym + m.pt
          const gymH = (m.gym / max) * 100
          const ptH = (m.pt / max) * 100
          const label = new Date(`${m.month}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })
          return (
            <button
              type="button"
              key={m.month}
              className={`rev-col ${hover === i ? 'on' : ''}`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              aria-label={`${label}: ${rupees(sum)}`}
            >
              <span className="rev-val">{sum > 0 ? rupees(sum) : '₹0'}</span>
              <span className="rev-track">
                <i className="ptbar" style={{ height: `${ptH}%` }} />
                <i className="gymbar" style={{ height: `${gymH}%` }} />
              </span>
              <span className="rev-lbl">{label}</span>
            </button>
          )
        })}
      </div>
      <p className="key"><i className="gymbar" /> Membership <i className="ptbar" /> Personal training</p>
    </div>
  )
}

const People = ({ title, rows, empty, more, line }) => (
  <section className="dash-card">
    <div className="card-head">
      <h2>{title}</h2>
      <span className="count-pill">{rows.length}</span>
    </div>
    <ul className="people">
      {rows.slice(0, 6).map((r) => {
        const link = r.plan !== undefined && wa(r.mobile, reminder(r))
        return (
          <li key={r.id}>
            <span className="p-info"><strong>{r.name}</strong><small>{line(r)}</small></span>
            {link ? <a className="wa-chip" href={link} target="_blank" rel="noreferrer">Remind</a> : r.mobile && <a href={`tel:${r.mobile}`}>Call</a>}
          </li>
        )
      })}
    </ul>
    {rows.length ? <Link className="card-more" to={more}>View all →</Link> : <p className="muted-empty">{empty}</p>}
  </section>
)

function Dashboard() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/admin/dashboard').then(setD).catch((e) => setError(e.message)) }, [])
  if (error) return <p className="error">{error}</p>
  if (!d) return <p className="loading">Loading dashboard…</p>
  const now = d.months.at(-1)
  const totalMembers = Math.max(1, d.members)
  const b = d.breakdown || { active: 0, expiring: 0, expired: 0, noDate: 0 }
  const pipelineEntries = Object.entries(d.pipeline || {})

  return (
    <>
      <header className="page">
        <div>
          <h1>Today at the gym</h1>
          <p className="page-sub">Live overview of memberships, collections, and follow-ups.</p>
        </div>
        <div className="page-actions">
          <Link className="btn-outline" to="/admin/inquiries?new=1">+ Enquiry</Link>
          <Link className="btn-outline" to="/admin/pt?new=1">+ PT client</Link>
          <Link className="primary" to="/admin/members?new=1">+ Add member</Link>
        </div>
      </header>

      <div className="stats">
        <Link to="/admin/members?filter=active" className="kpi k-yellow">
          <span>Active members</span>
          <strong>{d.active}</strong>
          <small>of {d.members} total members</small>
        </Link>
        <Link to="/admin/pt?filter=active" className="kpi">
          <span>Active PT clients</span>
          <strong>{d.ptActive}</strong>
          <small>of {d.ptTotal || 0} PT records</small>
        </Link>
        <Link to="/admin/payments?filter=month" className="kpi k-green">
          <span>Collected this month</span>
          <strong>{rupees(now.gym + now.pt)}</strong>
          <small>Gym {rupees(now.gym)} · PT {rupees(now.pt)}</small>
        </Link>
        <Link to="/admin/members?filter=due" className="kpi k-red">
          <span>Balance due</span>
          <strong>{rupees(d.due.amount)}</strong>
          <small>{d.due.people} {d.due.people === 1 ? 'person' : 'people'} pending</small>
        </Link>
      </div>

      <div className="dash-analytics">
        <RevenueChart months={d.months} />
        <section className="dash-card">
          <h2>Membership health</h2>
          <div className="health-bar" aria-label="Membership status breakdown">
            <i className="h-active" style={{ width: `${(b.active / totalMembers) * 100}%` }} title={`Active: ${b.active}`} />
            <i className="h-expiring" style={{ width: `${(b.expiring / totalMembers) * 100}%` }} title={`Ending soon: ${b.expiring}`} />
            <i className="h-expired" style={{ width: `${(b.expired / totalMembers) * 100}%` }} title={`Expired: ${b.expired}`} />
          </div>
          <ul className="health-list">
            <li><i className="dot h-active" /><span>Active (7+ days left)</span><strong>{b.active}</strong></li>
            <li><i className="dot h-expiring" /><span>Ending in 7 days</span><strong>{b.expiring}</strong></li>
            <li><i className="dot h-expired" /><span>Expired</span><strong>{b.expired}</strong></li>
            {b.noDate > 0 && <li><i className="dot h-none" /><span>No end date</span><strong>{b.noDate}</strong></li>}
          </ul>

          <h2 className="mt-gap">Enquiry pipeline</h2>
          <div className="pipe-grid">
            {pipelineEntries.map(([label, cnt]) => (
              <div key={label} className="pipe-item">
                <span>{label}</span>
                <strong>{cnt}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="cols">
        <People title="Ending in 7 days" rows={d.expiring} empty="No memberships expire this week." more="/admin/members?filter=expiring" line={(r) => `${r.plan} · ${niceDate(r.endDate)}`} />
        <People title="Ended recently (30d)" rows={d.expired} empty="Nobody's plan ended in the last 30 days." more="/admin/members?filter=expired" line={(r) => `${r.plan} · ${niceDate(r.endDate)}`} />
        <People title="Enquiries to call" rows={d.followups} empty="All caught up — no follow-ups due today." more="/admin/inquiries" line={(r) => [r.interest, r.followupDate ? `follow up ${niceDate(r.followupDate)}` : 'from website'].filter(Boolean).join(' · ')} />
        <section className="dash-card">
          <div className="card-head">
            <h2>Recent payments</h2>
            <Link to="/admin/payments" className="mini-more">All →</Link>
          </div>
          <ul className="people">
            {(d.recentPayments || []).slice(0, 6).map((p) => (
              <li key={p.id}>
                <span className="p-info"><strong>{p.name}</strong><small>{niceDate(p.date)} · {p.kind === 'pt' ? 'PT' : 'Gym'}{p.mode ? ` · ${p.mode}` : ''}</small></span>
                <strong className="paid-txt">{rupees(p.amount)}</strong>
              </li>
            ))}
            {!d.recentPayments?.length && <li className="muted-empty">No payments recorded yet.</li>}
          </ul>
        </section>
      </div>
    </>
  )
}

function Settings() {
  const { say, user, reloadSite } = useAdmin()
  const [v, setV] = useState(null)
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')
  const [del, setDel] = useState(null)
  const owner = user.role === 'owner'
  const loadUsers = useCallback(() => owner && api('/admin/users').then(setUsers), [owner])
  useEffect(() => { api('/admin/settings').then((d) => setV(d || {})); loadUsers() }, [loadUsers])
  const send = (path, msg, after) => async (e) => {
    e.preventDefault(); const form = e.currentTarget; setError('')
    try { await api(path, { body: Object.fromEntries(new FormData(form)) }); form.reset(); say(msg); after?.() } catch (x) { setError(x.message) }
  }
  return (
    <>
      <header className="page"><div><h1>Settings</h1><p className="page-sub">Website contact details, password, and team access.</p></div></header>
      {error && <p className="error" role="alert">{error}</p>}
      {owner && v && (
        <section className="dash-card">
          <h2>Contact details and timings on the website</h2>
          <Form fields={SETTINGS} value={v} action="Save details" onSave={async (x) => { await api('/admin/settings', { method: 'PUT', body: x }); reloadSite(); say('Website details saved') }} />
        </section>
      )}
      <section className="dash-card">
        <h2>Change your password</h2>
        <form className="form" onSubmit={send('/admin/password', 'Password changed')}>
          <label>Current password<input name="current" type="password" autoComplete="current-password" required /></label>
          <label>New password (10+ characters)<input name="password" type="password" minLength="10" maxLength="72" autoComplete="new-password" required /></label>
          <button className="primary">Change password</button>
        </form>
      </section>
      {owner && (
        <section className="dash-card">
          <h2>Staff logins</h2>
          <p className="page-sub mb-gap">Staff can add and edit members, PT clients, payments and enquiries. Only owners can delete records or edit website content.</p>
          <ul className="log">
            {users.map((u) => (
              <li key={u.id}>
                <strong>{u.username}</strong>
                <span className={`pill ${u.role === 'owner' ? 'active' : 'muted'}`}>{u.role === 'owner' ? 'Owner' : 'Staff'}</span>
                {u.username !== user.username && <button type="button" className="btn-ghost-danger" onClick={() => setDel(u)}>Remove</button>}
              </li>
            ))}
          </ul>
          <form className="form" onSubmit={send('/admin/users', 'Login added', loadUsers)}>
            <label>Username<input name="username" autoCapitalize="none" autoComplete="off" required /></label>
            <label>Password (10+ characters)<input name="password" type="password" minLength="10" maxLength="72" autoComplete="new-password" required /></label>
            <label>Access<select name="role"><option value="staff">Staff</option><option value="owner">Owner</option></select></label>
            <button className="primary">Add login</button>
          </form>
        </section>
      )}
      {del && (
        <Dialog title={`Remove ${del.username}?`} onClose={() => setDel(null)}>
          <p>They will be signed out and will not be able to sign in again.</p>
          <button type="button" className="danger" onClick={async () => { try { await api(`/admin/users/${del.id}`, { method: 'DELETE' }); say('Login removed'); loadUsers() } catch (e) { setError(e.message) } setDel(null) }}>Remove login</button>
        </Dialog>
      )}
    </>
  )
}

export default function Admin() {
  const [user, setUser] = useState(undefined)
  const [site, setSite] = useState(fallback)
  const [toast, setToast] = useState(null)
  const [navOpen, setNavOpen] = useState(false)
  const { pathname } = useLocation()

  const say = useCallback((msg, tone = 'ok') => setToast({ msg, tone }), [])
  const reloadSite = useCallback(() => { fetch('/api/site', { cache: 'reload' }).then((r) => r.json()).then((d) => d.plans && setSite(d)).catch(() => {}) }, [])

  useEffect(() => { setNavOpen(false) }, [pathname])
  useEffect(() => { document.title = 'Admin | Power Zone Gym'; api('/admin/me').then(setUser).catch(() => setUser(null)) }, [])
  useEffect(() => { if (user) reloadSite() }, [user, reloadSite])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t) }, [toast])

  if (user === undefined) return null
  if (!user) return <Login onIn={setUser} />
  const names = Object.keys(RESOURCES).filter((k) => !RESOURCES[k].owner || user.role === 'owner')
  const nav = (list) => list.map((k) => <NavLink key={k} to={`/admin/${k}`}>{ICONS[k]}<span>{RESOURCES[k].title}</span></NavLink>)

  return (
    <Ctx.Provider value={{ user, site, say, reloadSite }}>
      <div className="admin">
        <header className="mob-bar">
          <button type="button" className="mob-menu" onClick={() => setNavOpen(!navOpen)} aria-label="Toggle navigation" aria-expanded={navOpen}>☰</button>
          <img src="/img/logo.png" alt="Power Zone Gym" width="120" height="48" />
          <span className="role-chip">{user.role}</span>
        </header>

        <nav className={navOpen ? 'open' : ''} aria-label="Admin">
          <img src="/img/logo.png" alt="Power Zone Gym" width="360" height="144" />
          <NavLink to="/admin" end>{ICONS.dashboard}<span>Dashboard</span></NavLink>
          {nav(names.filter((k) => !RESOURCES[k].owner))}
          {user.role === 'owner' && <><p>Website</p>{nav(names.filter((k) => RESOURCES[k].owner))}</>}
          <div className="nav-foot">
            <div className="user-row">
              <span className="avatar-sm">{user.username.slice(0, 1).toUpperCase()}</span>
              <div><strong>{user.username}</strong><small>{user.role}</small></div>
            </div>
            <NavLink to="/admin/settings">{ICONS.settings}<span>Settings</span></NavLink>
            <a href="/">View website ↗</a>
            <button type="button" onClick={() => api('/logout', { method: 'POST' }).finally(() => setUser(null))}>Sign out</button>
          </div>
        </nav>
        {navOpen && <div className="nav-scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />}

        <main>
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="settings" element={<Settings />} />
            {names.map((k) => <Route key={k} path={k} element={<Resource key={k} name={k} />} />)}
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
        {toast && <p className={`toast ${toast.tone}`} role="status">{toast.msg}</p>}
      </div>
    </Ctx.Provider>
  )
}
