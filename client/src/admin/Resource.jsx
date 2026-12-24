import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, niceDate, rupees, todayIST } from '../lib.js'
import { useAdmin } from './Admin.jsx'
import { Dialog, Form } from './Fields.jsx'
import { MODES, RESOURCES, term } from './resources.js'

export const wa = (mobile, text) => {
  const m = String(mobile || '').replace(/\D/g, '').slice(-10)
  return m.length === 10 ? `https://wa.me/91${m}?text=${encodeURIComponent(text)}` : null
}
export const reminder = (r) => (r.balance > 0
  ? `Hi ${r.name}, this is Power Zone Gym. ${rupees(r.balance)} is pending on your ${r.plan} plan. Please pay at the front desk. Thank you.`
  : `Hi ${r.name}, this is Power Zone Gym. Your ${r.plan} plan ${r.endDate < todayIST() ? 'ended' : 'ends'} on ${niceDate(r.endDate)}. Visit the front desk to renew and keep training.`)

function Cell({ row, col, onSession }) {
  if (typeof col === 'function') return col(row)
  if (col === 'person') {
    const initial = (row.name || '?').slice(0, 1).toUpperCase()
    return (
      <span className="person">
        {row.photo
          ? <img src={row.photo} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true }} />
          : <span className="avatar-sm" aria-hidden="true">{initial}</span>}
        <span><strong>{row.name}</strong>{row.mobile && <small>{row.mobile}</small>}</span>
      </span>
    )
  }
  if (col === 'ends') {
    const t = todayIST(), soon = todayIST(7)
    const s = !row.endDate ? '' : row.endDate < t ? 'Expired' : row.endDate <= soon ? 'Ending soon' : 'Active'
    return (
      <span className="ends-cell">
        <span>{niceDate(row.endDate) || 'No date'}</span>
        {s && <small className={`pill ${s.split(' ')[0].toLowerCase()}`}>{s}</small>}
      </span>
    )
  }
  if (col === 'balance') {
    const dueTotal = Math.max(0, (row.totalAmount || 0) + (row.previousDue || 0) - (row.discount || 0))
    const pct = dueTotal > 0 ? Math.min(100, Math.round(((row.paid || 0) / dueTotal) * 100)) : 100
    return (
      <span className="bal-cell">
        {row.balance > 0 ? <strong className="due">{rupees(row.balance)}</strong> : <span className="pill active">Paid</span>}
        <span className="mini-prog" title={`${pct}% paid`}><i style={{ width: `${pct}%` }} className={row.balance > 0 ? 'part' : 'full'} /></span>
      </span>
    )
  }
  if (col === 'status') {
    const cls = (row.status || '').toLowerCase().replace(/\s+/g, '-')
    return <span className={`pill st-${cls}`}>{row.status}</span>
  }
  if (col === 'kind') return <span className={`pill ${row.kind === 'pt' ? 'pt' : 'gym'}`}>{row.kind === 'pt' ? 'PT' : 'Membership'}</span>
  if (col === 'amount') return <strong>{rupees(row.amount)}</strong>
  if (col === 'active') return <span className={`pill ${row.active ? 'active' : 'muted'}`}>{row.active ? 'Live' : 'Hidden'}</span>
  if (col === 'sessions') {
    const done = row.sessionsDone || 0
    const total = row.sessions || 0
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0
    return (
      <span className="sess-cell">
        <span><strong>{done}</strong> / {total || '—'}</span>
        <span className="mini-prog"><i style={{ width: `${pct}%` }} className="ptfill" /></span>
        <button type="button" className="sess-btn" onClick={() => onSession?.(row, 1)} disabled={total > 0 && done >= total} title="Mark 1 session done">+1</button>
      </span>
    )
  }
  return row[col] || ''
}

function Account({ name, r, row, done, isOwner }) {
  const [pays, setPays] = useState([])
  const [error, setError] = useState('')
  const [tab, setTab] = useState(row.balance > 0 ? 'pay' : 'renew')
  const loadPays = useCallback(() => api(`/admin/${name}/${row.id}/payments`).then(setPays).catch((e) => setError(e.message)), [name, row.id])
  useEffect(() => { loadPays() }, [loadPays])

  async function pay(e) {
    e.preventDefault(); setError('')
    try { await api(`/admin/${name}/${row.id}/payments`, { body: Object.fromEntries(new FormData(e.currentTarget)) }); done('Payment saved') } catch (x) { setError(x.message) }
  }
  async function undoPay(p) {
    if (!confirm(`Undo payment of ${rupees(p.amount)}? It will be added back to the balance.`)) return
    setError('')
    try { await api(`/admin/payments/${p.id}`, { method: 'DELETE' }); done('Payment undone') } catch (x) { setError(x.message) }
  }

  const net = Math.max(0, (row.totalAmount || 0) + (row.previousDue || 0) - (row.discount || 0))
  const pct = net > 0 ? Math.min(100, Math.round(((row.paid || 0) / net) * 100)) : 100
  const start = row.endDate >= todayIST() ? new Date(Date.parse(row.endDate) + 864e5).toISOString().slice(0, 10) : todayIST()
  const waHref = wa(row.mobile, reminder(row))

  return (
    <div className="account">
      <div className="acct-summary">
        <div className="acct-grid">
          <div><small>Plan</small><strong>{row.plan || '—'}</strong></div>
          <div><small>Period</small><strong>{niceDate(row.joinDate) || '—'} → {niceDate(row.endDate) || '—'}</strong></div>
          <div><small>Net total</small><strong>{rupees(net)}</strong></div>
          <div><small>Balance</small><strong className={row.balance > 0 ? 'due' : 'paid-txt'}>{rupees(row.balance)}</strong></div>
        </div>
        <div className="acct-bar-wrap">
          <div className="acct-bar"><i style={{ width: `${pct}%` }} /></div>
          <span>{rupees(row.paid)} paid ({pct}%){row.discount > 0 ? ` · ${rupees(row.discount)} discount` : ''}{row.previousDue > 0 ? ` · ${rupees(row.previousDue)} prev. due` : ''}</span>
        </div>
        {waHref && <a className="wa-inline" href={waHref} target="_blank" rel="noreferrer">Send WhatsApp {row.balance > 0 ? 'payment reminder' : 'renewal reminder'} →</a>}
      </div>

      <div className="tabs">
        {row.balance > 0 && <button type="button" aria-pressed={tab === 'pay'} onClick={() => setTab('pay')}>Collect payment</button>}
        <button type="button" aria-pressed={tab === 'renew'} onClick={() => setTab('renew')}>Renew</button>
        <button type="button" aria-pressed={tab === 'log'} onClick={() => setTab('log')}>Payment history ({pays.length})</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {tab === 'pay' && (
        <form className="form" onSubmit={pay}>
          <label>Amount (₹)<input name="amount" type="number" min="1" max={row.balance} defaultValue={row.balance} required /></label>
          <label>Paid by<select name="mode">{MODES.map((m) => <option key={m}>{m}</option>)}</select></label>
          <label>Date<input name="date" type="date" defaultValue={todayIST()} max={todayIST()} required /></label>
          <label>Note (optional)<input name="note" placeholder="e.g. Partial payment" /></label>
          <button className="primary">Save payment</button>
        </form>
      )}
      {tab === 'renew' && (
        <Form
          fields={term}
          isNew
          kind={r.kind}
          value={{ joinDate: start, paymentMode: 'UPI', previousDue: row.balance }}
          action="Renew plan"
          onSave={async (v) => { await api(`/admin/${name}/${row.id}/renew`, { body: v }); done('Plan renewed') }}
        />
      )}
      {tab === 'log' && (
        <ul className="log">
          {pays.map((p) => (
            <li key={p.id}>
              <span>{niceDate(p.date) || 'No date'}</span>
              <strong>{rupees(p.amount)}</strong>
              <span>{p.mode}{p.note ? ` · ${p.note}` : ''}{p.receivedBy ? ` (${p.receivedBy})` : ''}</span>
              {isOwner && p.term === row.term && <button type="button" className="btn-link-danger" onClick={() => undoPay(p)}>Undo</button>}
            </li>
          ))}
          {!pays.length && <li>No payments recorded yet.</li>}
        </ul>
      )}
    </div>
  )
}

export default function Resource({ name }) {
  const r = RESOURCES[name]
  const { user, say, reloadSite } = useAdmin()
  const [params, setParams] = useSearchParams()
  const filter = params.get('filter') || ''
  const q = params.get('q') || ''
  const page = Number(params.get('page')) || 1
  const sort = params.get('sort') || ''
  const dir = params.get('dir') || ''
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)
  const [statusMsg, setStatusMsg] = useState('')

  const put = (o) => {
    const n = new URLSearchParams(params)
    if (!('page' in o)) n.delete('page')
    for (const k in o) o[k] ? n.set(k, o[k]) : n.delete(k)
    setParams(n, { replace: true })
  }

  const load = useCallback(() => {
    const qs = new URLSearchParams({ q, filter, page, ...(sort && { sort, dir }) })
    return api(`/admin/${name}?${qs}`).then((d) => { setData(d); setError('') }).catch((e) => setError(e.message))
  }, [name, q, filter, page, sort, dir])

  useEffect(() => {
    const t = setTimeout(load, q ? 250 : 0)
    return () => clearTimeout(t)
  }, [load, q])

  // Check ?new=1 shortcut from dashboard quick actions
  useEffect(() => {
    if (params.get('new') === '1' && !r.readOnly) {
      setOpen({ edit: name === 'inquiries' ? { status: 'New' } : r.billed ? { joinDate: todayIST(), paymentMode: 'UPI' } : r.owner ? { active: true, kind: 'gym' } : {} })
      const n = new URLSearchParams(params)
      n.delete('new')
      setParams(n, { replace: true })
    }
  }, [params, setParams, name, r.readOnly, r.billed, r.owner])

  const done = (msg) => { setOpen(null); say(msg); load(); if (r.owner) reloadSite() }

  async function save(v) {
    await api(`/admin/${name}${v.id ? `/${v.id}` : ''}`, { method: v.id ? 'PUT' : 'POST', body: v })
    done('Saved successfully')
  }
  async function remove(row) {
    try { await api(`/admin/${name}/${row.id}`, { method: 'DELETE' }); done('Deleted') } catch (e) { setOpen(null); say(e.message, 'error') }
  }
  async function handleSession(row, delta) {
    try {
      await api(`/admin/pt/${row.id}/session`, { body: { delta } })
      say(`${row.name}: session logged`)
      load()
    } catch (e) { say(e.message, 'error') }
  }
  function toggleSort(colKey, label) {
    const nextDir = sort === colKey && dir === 'asc' ? 'desc' : 'asc'
    put({ sort: colKey, dir: nextDir })
    setStatusMsg(`Sorted by ${label}, ${nextDir === 'asc' ? 'ascending' : 'descending'}`)
  }

  const exportUrl = `/api/admin/${name}/export?${new URLSearchParams({ q, filter, ...(sort && { sort, dir }) })}`

  return (
    <>
      <header className="page">
        <div>
          <h1>{r.title}</h1>
          {r.note && <p className="page-sub">{r.note}</p>}
        </div>
        <div className="page-actions">
          {r.exportable && <a className="btn-outline" href={exportUrl} download>Export CSV</a>}
          {!r.readOnly && (
            <button
              type="button"
              className="primary"
              onClick={() => setOpen({ edit: name === 'inquiries' ? { status: 'New' } : r.billed ? { joinDate: todayIST(), paymentMode: 'UPI' } : r.owner ? { active: true, kind: 'gym' } : {} })}
            >
              + Add {r.one}
            </button>
          )}
        </div>
      </header>

      <div className="tools">
        <input type="search" aria-label={`Search ${r.title}`} placeholder="Search name, mobile, plan…" value={q} onChange={(e) => put({ q: e.target.value })} />
        {r.filters && (
          <div className="tabs">
            {[['', 'All'], ...Object.entries(r.filters)].map(([k, l]) => (
              <button type="button" key={k} aria-pressed={filter === k} onClick={() => put({ filter: k })}>{l}</button>
            ))}
          </div>
        )}
      </div>

      <span className="sr" role="status">{statusMsg}</span>
      {error && <p className="error" role="alert">{error}</p>}

      {data && (
        <>
          <div className="scroll" role="region" aria-label={`${r.title} table`} tabIndex="0">
            <table>
              <caption className="sr">{r.title}</caption>
              <thead>
                <tr>
                  {r.cols.map(([h, , sortKey]) => (
                    <th key={h} scope="col" aria-sort={sortKey && sort === sortKey ? (dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                      {sortKey ? (
                        <button type="button" className="sort-btn" aria-description="Sortable" onClick={() => toggleSort(sortKey, h)}>
                          {h}
                          <span className="sort-ind" aria-hidden="true">{sort === sortKey ? (dir === 'asc' ? '↑' : '↓') : '↕'}</span>
                        </button>
                      ) : h}
                    </th>
                  ))}
                  <th scope="col" className="acts-h"><span className="sr">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => {
                  const link = r.billed && wa(row.mobile, reminder(row))
                  return (
                    <tr key={row.id}>
                      {r.cols.map(([h, c]) => <td key={h}><Cell row={row} col={c} onSession={handleSession} /></td>)}
                      <td className="acts">
                        {r.billed && <button type="button" className={row.balance > 0 ? 'btn-accent' : ''} onClick={() => setOpen({ account: row })}>{row.balance > 0 ? 'Collect' : 'Renew'}</button>}
                        {link && (row.balance > 0 || row.endDate <= todayIST(7)) && <a className="wa-chip" href={link} target="_blank" rel="noreferrer">Remind</a>}
                        {!r.readOnly && <button type="button" onClick={() => setOpen({ edit: row })}>Edit</button>}
                        {user.role === 'owner' && <button type="button" className="btn-ghost-danger" onClick={() => setOpen({ del: row })}>Delete</button>}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {!data.items.length && (
            <p className="empty">
              {q || filter ? 'Nothing matches your current filters. Clear the search or pick All.' : `No ${r.title.toLowerCase()} yet.${r.readOnly ? '' : ` Add your first ${r.one}.`}`}
            </p>
          )}
          <div className="pager">
            <span><strong>{data.total}</strong> total</span>
            {data.pages > 1 && (
              <div className="pager-btns">
                <button type="button" disabled={page <= 1} onClick={() => put({ page: page - 1 })}>← Previous</button>
                <span>Page {page} of {data.pages}</span>
                <button type="button" disabled={page >= data.pages} onClick={() => put({ page: page + 1 })}>Next →</button>
              </div>
            )}
          </div>
        </>
      )}

      {open?.edit && (
        <Dialog title={open.edit.id ? `Edit ${open.edit.name || r.one}` : `Add ${r.one}`} onClose={() => setOpen(null)}>
          <Form fields={r.fields} value={open.edit} isNew={!open.edit.id} kind={r.kind} action={open.edit.id ? 'Save changes' : `Add ${r.one}`} onSave={save} />
        </Dialog>
      )}
      {open?.account && (
        <Dialog title={open.account.name} onClose={() => setOpen(null)}>
          <Account name={name} r={r} row={open.account} done={done} isOwner={user.role === 'owner'} />
        </Dialog>
      )}
      {open?.del && (
        <Dialog title={`Delete ${open.del.name || open.del.tier || r.one}?`} onClose={() => setOpen(null)}>
          <p>{name === 'payments' ? 'This amount will be added back to the member balance.' : 'This action cannot be undone.'}</p>
          <button type="button" className="danger" onClick={() => remove(open.del)}>Delete {r.one}</button>
        </Dialog>
      )}
    </>
  )
}
