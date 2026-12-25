import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import pages from '../../../shared/pages.json'
import { useReveal, useScrolled } from '../hooks.js'
import { asset, clock } from '../lib.js'
import { useSite } from '../site.jsx'
import ChatBot from './ChatBot.jsx'
import ScrollProgress from './ScrollProgress.jsx'

const NAV = [
  ['/training', 'Training'],
  ['/trainers', 'Trainers'],
  ['/about', 'About'],
  ['/membership', 'Membership'],
  ['/personal-training', 'PT'],
  ['/supplements', 'Supplements'],
  ['/contact', 'Contact'],
]
export const waLink = (s, text) => `https://wa.me/${s.whatsapp}?text=${encodeURIComponent(text)}`

export default function Layout() {
  const { settings: s } = useSite()
  const { pathname, hash } = useLocation()
  const [open, setOpen] = useState(false)
  const scrolled = useScrolled(24)
  useReveal()

  useEffect(() => {
    setOpen(false)
    document.title = (pages[pathname.replace(/\/$/, '') || '/'] || { title: 'Page not found | Power Zone Gym' }).title
    const target = hash && document.getElementById(hash.slice(1))
    if (target) target.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [pathname, hash])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <ScrollProgress />
      <a className="skip" href="#main">Skip to content</a>
      <header className={`top ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap">
          <Link to="/" className="logo" aria-label="Power Zone Gym, home">
            <img src={asset('/img/logo.png')} alt="Power Zone Gym" width="360" height="144" />
          </Link>
          <button
            type="button"
            className="menu"
            aria-expanded={open}
            aria-controls="nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            {open ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            )}
          </button>
          {open && <div className="nav-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
          <nav id="nav" className={open ? 'open' : ''} aria-label="Main">
            <div className="drawer-head">
              <img src={asset('/img/logo.png')} alt="Power Zone Gym" width="120" height="48" />
              <button type="button" className="drawer-x" onClick={() => setOpen(false)} aria-label="Close menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </div>
            {NAV.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
            <Link className="nav-cta" to="/contact#enquiry">Book a free trial</Link>
            <div className="drawer-foot">
              <a href={`tel:+${s.whatsapp}`}>Call {s.phone}</a>
              <a href={waLink(s, 'Hi, I want to know about joining Power Zone Gym.')} target="_blank" rel="noreferrer">WhatsApp</a>
            </div>
          </nav>
        </div>
      </header>
      <main id="main"><Outlet /></main>
      <footer className="pz-footer">
        <div className="ft-glow" aria-hidden="true" />
        <div className="wrap ft-inner">
          <div className="ft-cta">
            <div>
              <span className="section-kicker light">Power Zone Gym · Open 24/7</span>
              <h3>Ready to start your transformation?</h3>
              <p className="ft-cta-sub">Visit our newly renovated 3,000 sq. ft. fitness center in Orlem, Malad West.</p>
            </div>
            <div className="ft-cta-acts">
              <Link className="btn btn-sheen" to="/contact#enquiry">Book a free trial →</Link>
              <a className="ft-ghost" href={`tel:+${s.whatsapp}`}>Call {s.phone}</a>
            </div>
          </div>

          <div className="ft-grid">
            <div className="ft-brand">
              <Link to="/" aria-label="Power Zone Gym home">
                <img src={asset('/img/logo.png')} alt="Power Zone Gym" width="360" height="144" />
              </Link>
              <p className="ft-tag">Newly renovated 3,000 sq. ft. gym — strength, High Rocks, cardio, Zumba, yoga, and kick boxing with trainers on shift.</p>
              <a
                className="ft-addr"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Power Zone Gym, ${s.address}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>{s.address}</span>
              </a>
              <div className="ft-socials">
                <a className="ft-soc-wa" href={waLink(s, 'Hi, I want to know about joining Power Zone Gym.')} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.94 1.38-.5.08-1.14.11-1.84-.12-.42-.14-.97-.32-1.67-.62-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.78-.37h.56c.18 0 .42-.07.66.5.24.59.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.71.81 2 .95.3.15.49.22.56.35.07.12.07.72-.17 1.4z"/></svg>
                  <span>WhatsApp</span>
                </a>
                {s.instagram && (
                  <a href={s.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
                    <span>Instagram</span>
                  </a>
                )}
                {s.facebook && (
                  <a href={s.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1z"/></svg>
                    <span>Facebook</span>
                  </a>
                )}
              </div>
            </div>

            <div className="ft-links-pair">
              <div>
                <h4>Explore</h4>
                <ul className="ft-links">
                  {NAV.map(([to, label]) => (
                    <li key={to}><Link to={to}>{label === 'PT' ? 'Personal training' : label}</Link></li>
                  ))}
                </ul>
              </div>

              <div>
                <h4>Programs</h4>
                <ul className="ft-links">
                  <li><Link to="/training">High Rocks</Link></li>
                  <li><Link to="/training">Strength training</Link></li>
                  <li><Link to="/training">Cardio & HIIT</Link></li>
                  <li><Link to="/training">Zumba classes</Link></li>
                  <li><Link to="/training">CrossFit circuits</Link></li>
                  <li><Link to="/training">Yoga & mobility</Link></li>
                  <li><Link to="/training">Kick boxing</Link></li>
                </ul>
              </div>
            </div>

            <div className="ft-info-col">
              <h4>Hours & contact</h4>
              <div className="ft-hours-box">
                <div className="ft-247">
                  <span className="ft-live-dot" aria-hidden="true" />
                  <strong>Gym Open 24/7</strong>
                </div>
                <small className="ft-desk-lbl">Front desk hours</small>
                <div><span>Mon – Sat</span><strong>{clock(s.weekdayOpen)} – {clock(s.weekdayClose)}</strong></div>
                <div><span>Sunday</span><strong>{clock(s.sundayOpen)} – {clock(s.sundayClose)}</strong></div>
              </div>
              <ul className="ft-links ft-contact-links">
                <li>
                  <a href={`tel:+${s.whatsapp}`}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    <span>{s.phone}</span>
                  </a>
                </li>
                <li>
                  <a href={`mailto:${s.email}`}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                    <span>{s.email}</span>
                  </a>
                </li>
                <li><Link className="ft-admin-link" to="/admin">Staff admin portal →</Link></li>
              </ul>
            </div>
          </div>

          <div className="ft-bottom">
            <p>© {new Date().getFullYear()} Power Zone Gym · Orlem, Malad West, Mumbai.</p>
            <button
              type="button"
              className="ft-top-btn"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </footer>

      <ChatBot />

      <a
        className="wa-float wa-float-compact"
        href={waLink(s, 'Hi, I want to know about joining Power Zone Gym.')}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        title="WhatsApp us"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.94 1.38-.5.08-1.14.11-1.84-.12-.42-.14-.97-.32-1.67-.62-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.78-.37h.56c.18 0 .42-.07.66.5.24.59.83 2.02.9 2.17.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.13 1.01 2.09 1.32 2.39 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.39-.25.66-.15.27.1 1.71.81 2 .95.3.15.49.22.56.35.07.12.07.72-.17 1.4z" />
        </svg>
      </a>

      <div className="callbar">
        <a href={`tel:+${s.whatsapp}`}>Call</a>
        <a href={waLink(s, 'Hi, I want to know about joining Power Zone Gym.')} target="_blank" rel="noreferrer">WhatsApp</a>
        <Link to="/contact#enquiry">Book a trial</Link>
      </div>
    </>
  )
}
