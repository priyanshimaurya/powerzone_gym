import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, asset, niceDate } from '../lib.js'

const STATUSES = ['New', 'Follow up', 'Trial booked', 'Joined', 'Not interested']

function formatTime(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const now = new Date()
  const sameDay =
    d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) ===
    now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  if (sameDay) {
    return d.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  })
}

function formatClock(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDateLabel(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const dayKey = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const yestKey = new Date(Date.now() - 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  if (dayKey === todayKey) return 'Today'
  if (dayKey === yestKey) return 'Yesterday'
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function initialsOf(label) {
  const clean = String(label || '').trim()
  if (!clean) return '?'
  const parts = clean.split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return clean.slice(0, 2).toUpperCase()
}

function waDirect(mobile, name, interest) {
  const digits = String(mobile || '').replace(/\D/g, '')
  const phone = digits.length === 10 ? `91${digits}` : digits
  const text = `Hi${name ? ` ${name}` : ''}, this is Power Zone Gym. Thanks for your enquiry${interest ? ` about ${interest}` : ''}! How can we help you?`
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
}

const DoubleCheck = () => (
  <svg width="15" height="11" viewBox="0 0 16 11" fill="none" aria-hidden="true" className="wa-ticks">
    <path d="M1 5.5 4.2 8.7 10.2 1.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5.4 5.5 8.6 8.7 14.6 1.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const SEEN_CHATS_KEY = 'pz_admin_seen_chats'
function loadSeenChats() {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_CHATS_KEY) || '{}')
    return raw && typeof raw === 'object' ? raw : {}
  } catch {
    return {}
  }
}

export default function Admin() {
  const [authState, setAuthState] = useState('checking') // checking | guest | authed
  const [user, setUser] = useState(null)
  const [loginError, setLoginError] = useState('')
  const [signingIn, setSigningIn] = useState(false)

  const [tab, setTab] = useState('chats') // chats | enquiries
  const [inquiries, setInquiries] = useState([])
  const [chatLogs, setChatLogs] = useState([])
  const [loadingData, setLoadingData] = useState(false)
  const [dataError, setDataError] = useState('')
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState(null)
  const [seenChats, setSeenChats] = useState(() => loadSeenChats())

  const [selectedChatKey, setSelectedChatKey] = useState(null)
  const [selectedInqId, setSelectedInqId] = useState(null)
  const [mobileShowDetail, setMobileShowDetail] = useState(false)
  const threadEndRef = useRef(null)

  useEffect(() => {
    document.title = 'Owner Inbox | Power Zone Gym'
  }, [])

  const loadInbox = useCallback(async () => {
    setLoadingData(true)
    setDataError('')
    try {
      const data = await api('/owner/inbox')
      setInquiries(data.inquiries || [])
      setChatLogs(data.chatLogs || [])
    } catch (err) {
      if (err.status === 401) {
        setAuthState('guest')
        setUser(null)
      } else {
        setDataError(err.message)
      }
    } finally {
      setLoadingData(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    api('/owner/me')
      .then((u) => {
        if (!active) return
        setUser(u)
        setAuthState('authed')
        loadInbox()
      })
      .catch(() => {
        if (!active) return
        setAuthState('guest')
      })
    return () => { active = false }
  }, [loadInbox])

  useEffect(() => {
    if (authState !== 'authed') return
    const id = setInterval(loadInbox, 30000)
    return () => clearInterval(id)
  }, [authState, loadInbox])

  async function handleLogin(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    setSigningIn(true)
    setLoginError('')
    try {
      const u = await api('/owner/login', { body })
      setUser(u)
      setAuthState('authed')
      loadInbox()
    } catch (err) {
      setLoginError(err.message)
    } finally {
      setSigningIn(false)
    }
  }

  async function handleLogout() {
    await api('/owner/logout', { method: 'POST' }).catch(() => {})
    setUser(null)
    setInquiries([])
    setChatLogs([])
    setSelectedChatKey(null)
    setSelectedInqId(null)
    setMobileShowDetail(false)
    setAuthState('guest')
  }

  async function handleStatusChange(id, status) {
    setUpdatingId(id)
    try {
      const updated = await api(`/owner/inquiries/${id}`, { method: 'PATCH', body: { status } })
      setInquiries((prev) => prev.map((item) => (item.id === id ? updated : item)))
    } catch (err) {
      setDataError(err.message)
    } finally {
      setUpdatingId(null)
    }
  }

  const sessions = useMemo(() => {
    const map = new Map()
    for (const row of chatLogs) {
      const key = row.sessionId || `single-${row.id}`
      if (!map.has(key)) {
        map.set(key, {
          key,
          visitorName: '',
          visitorMobile: '',
          latestAt: row.createdAt,
          page: row.page || '/',
          messages: [],
        })
      }
      const s = map.get(key)
      if (row.visitorName) s.visitorName = row.visitorName
      if (row.visitorMobile) s.visitorMobile = row.visitorMobile
      s.messages.push(row)
      if (new Date(row.createdAt) > new Date(s.latestAt)) {
        s.latestAt = row.createdAt
        if (row.page) s.page = row.page
      }
    }
    return [...map.values()]
      .map((s) => {
        const ordered = [...s.messages].sort((a, b) => a.id - b.id)
        const lastMsg = ordered[ordered.length - 1]
        const lastId = lastMsg?.id || 0
        const seenId = Number(seenChats[s.key] || 0)
        const unreadCount = ordered.filter((m) => m.id > seenId).length
        return {
          ...s,
          messages: ordered,
          lastId,
          unreadCount,
          preview: lastMsg?.message || '',
        }
      })
      .sort((a, b) => new Date(b.latestAt) - new Date(a.latestAt))
  }, [chatLogs, seenChats])

  const markChatSeen = useCallback((key, lastId) => {
    if (!key || !lastId) return
    setSeenChats((prev) => {
      if ((prev[key] || 0) >= lastId) return prev
      const next = { ...prev, [key]: lastId }
      try { localStorage.setItem(SEEN_CHATS_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }, [])

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return sessions
    return sessions.filter((s) =>
      `${s.visitorName} ${s.visitorMobile}`.toLowerCase().includes(q) ||
      s.messages.some((m) => `${m.message} ${m.reply} ${m.topic} ${m.page}`.toLowerCase().includes(q)),
    )
  }, [sessions, search])

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return inquiries
    return inquiries.filter((item) =>
      `${item.name} ${item.mobile} ${item.interest} ${item.message} ${item.source}`.toLowerCase().includes(q),
    )
  }, [inquiries, search])

  const unreadChatCount = useMemo(
    () => sessions.filter((s) => s.unreadCount > 0).length,
    [sessions],
  )

  // Auto-select first conversation/enquiry when data loads so desktop split view is immediately filled
  useEffect(() => {
    if (tab === 'chats' && filteredSessions.length > 0 && !filteredSessions.some((s) => s.key === selectedChatKey)) {
      setSelectedChatKey(filteredSessions[0].key)
    }
    if (tab === 'enquiries' && filteredInquiries.length > 0 && !filteredInquiries.some((i) => i.id === selectedInqId)) {
      setSelectedInqId(filteredInquiries[0].id)
    }
  }, [tab, filteredSessions, filteredInquiries, selectedChatKey, selectedInqId])

  const activeSession = filteredSessions.find((s) => s.key === selectedChatKey) || null
  const activeInquiry = filteredInquiries.find((i) => i.id === selectedInqId) || null
  const newCount = useMemo(() => inquiries.filter((i) => i.status === 'New').length, [inquiries])

  useEffect(() => {
    if (threadEndRef.current && (mobileShowDetail || window.innerWidth > 768)) {
      threadEndRef.current.scrollIntoView({ block: 'end' })
    }
  }, [selectedChatKey, activeSession?.messages.length, mobileShowDetail])

  // Auto-mark the currently viewed chat as read on desktop (or when opened on mobile)
  useEffect(() => {
    if (authState !== 'authed' || tab !== 'chats' || !activeSession) return
    const isVisible = mobileShowDetail || (typeof window !== 'undefined' && window.innerWidth > 768)
    if (isVisible && activeSession.unreadCount > 0) {
      markChatSeen(activeSession.key, activeSession.lastId)
    }
  }, [authState, tab, activeSession, mobileShowDetail, markChatSeen])

  if (authState === 'checking') {
    return (
      <div className="wa-adm-page">
        <div className="wa-adm-center">
          <p className="wa-adm-muted">Checking sign-in…</p>
        </div>
      </div>
    )
  }

  if (authState === 'guest') {
    return (
      <div className="wa-adm-page">
        <div className="wa-adm-center">
          <form className="wa-adm-login" onSubmit={handleLogin}>
            <div className="wa-adm-login-brand">
              <img src={asset('/img/logo.png')} alt="Power Zone Gym" width="136" height="54" />
              <span className="wa-adm-login-pill">Owner Inbox</span>
            </div>
            <h1>Sign in</h1>
            <p className="wa-adm-muted">View all Ask AI website chats and trial enquiries in a clean WhatsApp-style inbox.</p>
            <label>
              Username
              <input name="username" required autoComplete="username" placeholder="raj" autoFocus />
            </label>
            <label>
              Password
              <input name="password" type="password" required autoComplete="current-password" placeholder="Enter password" />
            </label>
            {loginError && <p className="wa-adm-error" role="alert">{loginError}</p>}
            <button className="wa-adm-login-btn" disabled={signingIn}>
              {signingIn ? 'Signing in…' : 'Open Inbox →'}
            </button>
            <Link to="/" className="wa-adm-back">← Back to website</Link>
          </form>
        </div>
      </div>
    )
  }

  const openChat = (session) => {
    setSelectedChatKey(session.key)
    setMobileShowDetail(true)
    markChatSeen(session.key, session.lastId)
  }

  const openInquiry = (id) => {
    setSelectedInqId(id)
    setMobileShowDetail(true)
  }

  // Group active chat messages by date divider for WhatsApp feel
  const datedMessages = []
  if (activeSession) {
    let lastLabel = ''
    for (const m of activeSession.messages) {
      const label = formatDateLabel(m.createdAt)
      if (label && label !== lastLabel) {
        datedMessages.push({ type: 'date', key: `d-${m.id}`, label })
        lastLabel = label
      }
      datedMessages.push({ type: 'msg', key: `m-${m.id}`, data: m })
    }
  }

  return (
    <div className="wa-adm-page">
      <div className={`wa-shell ${mobileShowDetail ? 'show-detail' : ''}`}>
        {/* LEFT SIDEBAR: conversation list */}
        <aside className="wa-side" aria-label="Conversations">
          <header className="wa-side-head">
            <div className="wa-owner-id">
              <span className="wa-avatar brand" aria-hidden="true">PZ</span>
              <div>
                <strong>Power Zone Inbox</strong>
                <small>{user?.username} · Live</small>
              </div>
            </div>
            <div className="wa-icon-acts">
              <button
                type="button"
                className={`wa-icon-btn ${loadingData ? 'spinning' : ''}`}
                onClick={loadInbox}
                disabled={loadingData}
                aria-label="Refresh inbox"
                title="Refresh"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                  <path d="M21 3v6h-6" />
                </svg>
              </button>
              <button
                type="button"
                className="wa-icon-btn"
                onClick={handleLogout}
                aria-label="Sign out"
                title="Sign out"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" x2="9" y1="12" y2="12" />
                </svg>
              </button>
            </div>
          </header>

          <div className="wa-search-box">
            <div className="wa-search-in">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                placeholder={tab === 'chats' ? 'Search chats…' : 'Search name or phone…'}
                aria-label="Search inbox"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="wa-chip-tabs" role="tablist" aria-label="Inbox sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'chats'}
              onClick={() => { setTab('chats'); setMobileShowDetail(false) }}
            >
              Chats
              {unreadChatCount > 0 && <span className="wa-tab-badge">{unreadChatCount}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'enquiries'}
              onClick={() => { setTab('enquiries'); setMobileShowDetail(false) }}
            >
              Enquiries
              {newCount > 0 ? (
                <span className="wa-tab-badge">{newCount}</span>
              ) : (
                <span className="wa-tab-num">{inquiries.length}</span>
              )}
            </button>
          </div>

          {dataError && <p className="wa-adm-error wa-side-err" role="alert">{dataError}</p>}

          <div className="wa-list">
            {tab === 'chats' ? (
              filteredSessions.length ? (
                filteredSessions.map((session) => {
                  const isActive = session.key === selectedChatKey
                  const shortId = session.key.slice(-6)
                  const displayName = session.visitorName || `Visitor #${shortId}`
                  return (
                    <button
                      type="button"
                      key={session.key}
                      className={`wa-row ${isActive ? 'active' : ''}`}
                      onClick={() => openChat(session)}
                    >
                      <span className={`wa-avatar ${session.visitorName ? 'lead' : 'visitor'}`} aria-hidden="true">
                        {session.visitorName ? initialsOf(session.visitorName) : shortId.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="wa-row-body">
                        <span className="wa-row-top">
                          <strong>{displayName}</strong>
                          <small>{formatTime(session.latestAt)}</small>
                        </span>
                        <span className="wa-row-bot">
                          <span className="wa-row-preview">
                            {session.visitorMobile ? `${session.visitorMobile} · ` : ''}
                            {session.preview}
                          </span>
                          {session.unreadCount > 0 && (
                            <span className="wa-unread">{session.unreadCount}</span>
                          )}
                        </span>
                      </span>
                    </button>
                  )
                })
              ) : (
                <p className="wa-list-empty">
                  {search ? 'No chats match your search.' : 'No website chats yet.'}
                </p>
              )
            ) : filteredInquiries.length ? (
              filteredInquiries.map((item) => {
                const isActive = item.id === selectedInqId
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`wa-row ${isActive ? 'active' : ''}`}
                    onClick={() => openInquiry(item.id)}
                  >
                    <span className="wa-avatar lead" aria-hidden="true">
                      {initialsOf(item.name)}
                    </span>
                    <span className="wa-row-body">
                      <span className="wa-row-top">
                        <strong>{item.name}</strong>
                        <small>{formatTime(item.createdAt)}</small>
                      </span>
                      <span className="wa-row-bot">
                        <span className="wa-row-preview">
                          {item.interest || item.message || item.mobile}
                        </span>
                        <span className={`wa-lead-tag st-${item.status.toLowerCase().replace(/\s+/g, '-')}`}>
                          {item.status}
                        </span>
                      </span>
                    </span>
                  </button>
                )
              })
            ) : (
              <p className="wa-list-empty">
                {search ? 'No enquiries match.' : 'No enquiries yet.'}
              </p>
            )}
          </div>
        </aside>

        {/* RIGHT PANE: active conversation / enquiry */}
        <main className="wa-pane">
          {tab === 'chats' ? (
            activeSession ? (
              <>
                <header className="wa-pane-head">
                  <button
                    type="button"
                    className="wa-back-btn"
                    onClick={() => setMobileShowDetail(false)}
                    aria-label="Back to chat list"
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                  </button>
                  <span className={`wa-avatar ${activeSession.visitorName ? 'lead' : 'visitor'}`} aria-hidden="true">
                    {activeSession.visitorName ? initialsOf(activeSession.visitorName) : activeSession.key.slice(-6).slice(0, 2).toUpperCase()}
                  </span>
                  <div className="wa-pane-title">
                    <strong>{activeSession.visitorName || `Visitor #${activeSession.key.slice(-6)}`}</strong>
                    <small>
                      {activeSession.visitorMobile ? `${activeSession.visitorMobile} · ` : ''}
                      Ask AI Chat · Page: {activeSession.page}
                    </small>
                  </div>
                  {activeSession.visitorMobile ? (
                    <div className="wa-head-contact-acts">
                      <a
                        className="wa-head-btn call"
                        href={`tel:+91${String(activeSession.visitorMobile).replace(/\D/g, '').slice(-10)}`}
                        aria-label={`Call ${activeSession.visitorName || activeSession.visitorMobile}`}
                      >
                        Call
                      </a>
                      <a
                        className="wa-head-btn wa"
                        href={waDirect(activeSession.visitorMobile, activeSession.visitorName, '')}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WhatsApp
                      </a>
                    </div>
                  ) : (
                    <span className="wa-pane-count">
                      {activeSession.messages.length} msg{activeSession.messages.length === 1 ? '' : 's'}
                    </span>
                  )}
                </header>

                <div className="wa-wall">
                  <div className="wa-wall-inner">
                    <div className="wa-sys-pill">
                      Ask AI conversation saved automatically from your website
                    </div>

                    {datedMessages.map((entry) => {
                      if (entry.type === 'date') {
                        return <div key={entry.key} className="wa-date-pill">{entry.label}</div>
                      }
                      const m = entry.data
                      return (
                        <div key={entry.key} className="wa-pair">
                          <div className="wa-msg in">
                            {m.topic && <span className="wa-topic">{m.topic}</span>}
                            <p>{m.message}</p>
                            <span className="wa-msg-meta">{formatClock(m.createdAt)}</span>
                          </div>

                          {m.reply && (
                            <div className="wa-msg out">
                              <span className="wa-sender-lbl">Power Zone AI</span>
                              <p>{m.reply}</p>
                              <span className="wa-msg-meta">
                                {formatClock(m.createdAt)}
                                <DoubleCheck />
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                    <div ref={threadEndRef} />
                  </div>
                </div>
              </>
            ) : (
              <div className="wa-empty-pane">
                <span className="wa-avatar brand lg" aria-hidden="true">PZ</span>
                <h2>Power Zone Inbox</h2>
                <p>Select a visitor chat from the left to read the full conversation.</p>
              </div>
            )
          ) : activeInquiry ? (
            <>
              <header className="wa-pane-head">
                <button
                  type="button"
                  className="wa-back-btn"
                  onClick={() => setMobileShowDetail(false)}
                  aria-label="Back to enquiries"
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>
                <span className="wa-avatar lead" aria-hidden="true">
                  {initialsOf(activeInquiry.name)}
                </span>
                <div className="wa-pane-title">
                  <strong>{activeInquiry.name}</strong>
                  <small>{activeInquiry.mobile}{activeInquiry.source ? ` · ${activeInquiry.source}` : ''}</small>
                </div>
                <select
                  className={`wa-status-sel st-${activeInquiry.status.toLowerCase().replace(/\s+/g, '-')}`}
                  aria-label={`Status for ${activeInquiry.name}`}
                  value={activeInquiry.status}
                  disabled={updatingId === activeInquiry.id}
                  onChange={(e) => handleStatusChange(activeInquiry.id, e.target.value)}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </header>

              <div className="wa-wall">
                <div className="wa-wall-inner">
                  <div className="wa-date-pill">{formatDateLabel(activeInquiry.createdAt)}</div>

                  <div className="wa-msg in wa-lead-bubble">
                    <span className="wa-topic">New Enquiry</span>
                    <dl className="wa-lead-dl">
                      <div>
                        <dt>Name</dt>
                        <dd>{activeInquiry.name}</dd>
                      </div>
                      <div>
                        <dt>Mobile</dt>
                        <dd>{activeInquiry.mobile}</dd>
                      </div>
                      {activeInquiry.interest && (
                        <div>
                          <dt>Interested in</dt>
                          <dd>{activeInquiry.interest}</dd>
                        </div>
                      )}
                      {activeInquiry.trialDate && (
                        <div>
                          <dt>Trial date</dt>
                          <dd>{niceDate(activeInquiry.trialDate)}</dd>
                        </div>
                      )}
                      {activeInquiry.message && (
                        <div>
                          <dt>Message</dt>
                          <dd>{activeInquiry.message}</dd>
                        </div>
                      )}
                    </dl>
                    <span className="wa-msg-meta">{formatClock(activeInquiry.createdAt)}</span>
                  </div>

                  {activeInquiry.mobile && (
                    <div className="wa-lead-actions">
                      <a
                        className="wa-action-btn call"
                        href={`tel:+91${String(activeInquiry.mobile).replace(/\D/g, '').slice(-10)}`}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                        Call {activeInquiry.mobile}
                      </a>
                      <a
                        className="wa-action-btn chat"
                        href={waDirect(activeInquiry.mobile, activeInquiry.name, activeInquiry.interest)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.94 1.38-.5.08-1.14.11-1.84-.12-.42-.14-.97-.32-1.67-.62-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.78-.37h.56c.18 0 .42-.07.66.5.24.59.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.71.81 2 .95.3.15.49.22.56.35.07.12.07.72-.17 1.4z" />
                        </svg>
                        Reply on WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="wa-empty-pane">
              <span className="wa-avatar brand lg" aria-hidden="true">PZ</span>
              <h2>Gym Enquiries</h2>
              <p>Select an enquiry from the left to view details, call, or reply on WhatsApp.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
