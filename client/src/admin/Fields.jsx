import { useEffect, useId, useRef, useState } from 'react'
import { api, rupees } from '../lib.js'
import { useAdmin } from './Admin.jsx'

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const onClick = (event) => {
        if (event.target !== dialog) return
        const rect = dialog.getBoundingClientRect()
        const inside = (
          rect.top <= event.clientY && event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX && event.clientX <= rect.left + rect.width
        )
        if (!inside) dialog.close()
      }
      dialog.addEventListener('click', onClick)
      return () => dialog.removeEventListener('click', onClick)
    }
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} {...({ closedby: 'any' })}>
      <header>
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="dlg-close" onClick={() => ref.current?.close()} aria-label="Close dialog">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </header>
      {children}
    </dialog>
  )
}

const addMonths = (date, n) => {
  const [y, m, d] = date.split('-').map(Number)
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last)) - (d <= last ? 864e5 : 0)).toISOString().slice(0, 10)
}

export function Form({ fields, value, kind, isNew, action, onSave }) {
  const { site } = useAdmin()
  const [v, setV] = useState(value)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const plans = site.plans.filter((p) => p.kind === kind)
  const label = (p) => `${p.months} Month ${p.tier}`
  const set = (k, x) => setV((o) => {
    const n = { ...o, [k]: x }
    if (k === 'plan' || k === 'joinDate') {
      const p = plans.find((q) => label(q) === n.plan)
      if (p) {
        if (k === 'plan') { n.totalAmount = p.price; if (p.sessions) n.sessions = p.sessions }
        if (n.joinDate) n.endDate = addMonths(n.joinDate, p.months)
      }
    }
    return n
  })
  async function pick(e, scope, key) {
    const file = e.target.files[0]
    if (!file) return
    const form = new FormData()
    form.append('photo', file)
    setBusy(true); setError('')
    try { set(key, (await api(`/admin/upload/${scope}`, { method: 'POST', form })).url) } catch (x) { setError(x.message) }
    setBusy(false)
  }
  async function save(e) {
    e.preventDefault()
    setBusy(true); setError('')
    try { await onSave(v) } catch (x) { setError(x.message) }
    setBusy(false)
  }
  const total = Number(v.totalAmount || 0) + Number(v.previousDue || 0) - Number(v.discount || 0) - Number(isNew ? v.paidNow || 0 : v.paid || 0)
  return (
    <form className="form" onSubmit={save}>
      {fields.filter((f) => isNew || !f.newOnly).map((f) => {
        const p = { id: `f-${f.key}`, required: f.required, value: v[f.key] ?? '', onChange: (e) => set(f.key, e.target.value) }
        let input
        if (f.type === 'select') input = <select {...p}>{f.blank !== false && <option value="" />}{[...new Set([...(v[f.key] && !f.options.some((o) => (Array.isArray(o) ? o[0] : o) === v[f.key]) ? [v[f.key]] : []), ...f.options])].map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}</select>
        else if (f.type === 'plan') input = <><input {...p} list="plans" autoComplete="off" /><datalist id="plans">{plans.map((x) => <option key={label(x)} value={label(x)}>{rupees(x.price)}</option>)}</datalist></>
        else if (f.type === 'trainer') input = <><input {...p} list="trainers" autoComplete="off" /><datalist id="trainers">{site.trainers.map((x) => <option key={x.name} value={x.name} />)}</datalist></>
        else if (f.type === 'area') input = <textarea {...p} rows="3" />
        else if (f.type === 'check') return <label key={f.key} className="check"><input type="checkbox" checked={v[f.key] ?? true} onChange={(e) => set(f.key, e.target.checked)} />{f.label}</label>
        else if (f.type === 'photo') input = <span className="photo">{v[f.key] && <img src={v[f.key]} alt="" />}<input type="file" id={p.id} accept="image/jpeg,image/png,image/webp" onChange={(e) => pick(e, f.scope, f.key)} /></span>
        else input = <input {...p} type={f.type} min={f.type === 'number' ? 0 : undefined} step={f.type === 'number' ? 'any' : undefined} />
        return <label key={f.key} htmlFor={p.id} className={f.type === 'area' ? 'wide' : ''}>{f.label}{input}</label>
      })}
      {kind && <p className="wide total-preview">Balance after saving: <strong>{rupees(Math.max(0, total))}</strong></p>}
      {error && <p className="wide error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Please wait…' : action}</button>
    </form>
  )
}
