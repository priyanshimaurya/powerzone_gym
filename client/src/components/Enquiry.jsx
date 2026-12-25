import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api, PREVIEW, todayIST } from '../lib.js'
import { useSite } from '../site.jsx'
import { waLink } from './Layout.jsx'

const CHOICES = ['Gym membership', 'High Rocks training', 'Personal training', 'Zumba, yoga or kick boxing', 'Supplements', 'Something else']

export default function Enquiry() {
  const { settings: s } = useSite()
  const preset = useLocation().state?.interest
  const [state, setState] = useState('idle')
  const [sentInfo, setSentInfo] = useState(null)
  const [error, setError] = useState('')

  async function send(e) {
    e.preventDefault()
    const body = Object.fromEntries(new FormData(e.currentTarget))
    setState('sending')
    setError('')
    try {
      if (!PREVIEW) await api('/enquiries', { body })
      setSentInfo(body)
      setState('sent')
    } catch (err) {
      setError(err.message)
      setState('idle')
    }
  }

  if (state === 'sent') {
    const waText = `Hi, I just sent an enquiry on the website. Name: ${sentInfo?.name || ''}, Interested in: ${sentInfo?.interest || ''}.`
    return (
      <div className="enquiry sent" role="status">
        <div className="sent-icon" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        </div>
        <h3>{PREVIEW ? 'Preview only: nothing was sent' : 'Trial enquiry received'}</h3>
        <p>
          {PREVIEW
            ? 'On the live website this enquiry goes straight to the admin panel.'
            : `Thanks${sentInfo?.name ? `, ${sentInfo.name}` : ''}! Our team will call ${sentInfo?.mobile || 'you'} shortly. Need help sooner? Call ${s.phone}.`}
        </p>
        <div className="sent-actions">
          <a className="btn dark" href={waLink(s, waText)} target="_blank" rel="noreferrer">Also chat on WhatsApp</a>
          <button type="button" className="mini-btn" onClick={() => { setState('idle'); setSentInfo(null) }}>Send another</button>
        </div>
      </div>
    )
  }

  return (
    <form className="enquiry" id="enquiry" onSubmit={send}>
      <div className="enquiry-head">
        <h3>Book a trial or ask a question</h3>
        <p>We reply fast — usually within a few hours.</p>
        {preset && <span className="preset-chip">Selected: <strong>{preset}</strong></span>}
      </div>
      <label>Your name<input name="name" required maxLength="120" autoComplete="name" placeholder="e.g. Rohan Patil" /></label>
      <label>Mobile number<input name="mobile" type="tel" inputMode="tel" required autoComplete="tel" placeholder="10-digit mobile" pattern="(\+?91|0)?[\s\-]*[6-9][0-9\s\-]{9,12}" title="10-digit mobile number" /></label>
      <label>I’m interested in
        <select name="interest" key={preset || 'default'} defaultValue={preset || CHOICES[0]}>
          {[...(preset && !CHOICES.includes(preset) ? [preset] : []), ...CHOICES].map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <label>Preferred visit day<input name="trialDate" type="date" min={todayIST()} /></label>
      <label className="wide">Message (optional)<textarea name="message" rows="3" maxLength="1000" placeholder="Any goals, injuries, or timing questions..." /></label>
      <label className="trap" aria-hidden="true">Website<input name="website" tabIndex="-1" autoComplete="off" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn btn-sheen wide-btn" disabled={state === 'sending'}>
        {state === 'sending' ? 'Sending enquiry…' : 'Send enquiry →'}
      </button>
    </form>
  )
}
