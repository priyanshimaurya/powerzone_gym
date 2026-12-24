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
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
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
            onClick={() => setOpen(!open)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
          <nav id="nav" className={open ? 'open' : ''} aria-label="Main">
            {NAV.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
            <Link className="nav-cta" to="/contact#enquiry">Book trial</Link>
          </nav>
        </div>
      </header>
      <main id="main"><Outlet /></main>
      <footer className="pz-footer">
        <div className="wrap">
          <div className="ft-cta">
            <div>
              <span className="section-kicker light">Power Zone Gym · Orlem</span>
              <h3>Ready to start your transformation?</h3>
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
              <p className="ft-tag">Strength, High Ropes, cardio, Zumba, yoga, and kick boxing — with certified trainers on the floor every shift.</p>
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
                <a href={waLink(s, 'Hi, I want to know about joining Power Zone Gym.')} target="_blank" rel="noreferrer">WhatsApp</a>
                {s.instagram && <a href={s.instagram} target="_blank" rel="noreferrer">Instagram</a>}
                {s.facebook && <a href={s.facebook} target="_blank" rel="noreferrer">Facebook</a>}
              </div>
            </div>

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
                <li><Link to="/training">High Ropes</Link></li>
                <li><Link to="/training">Strength training</Link></li>
                <li><Link to="/training">Cardio & HIIT</Link></li>
                <li><Link to="/training">Zumba classes</Link></li>
                <li><Link to="/training">CrossFit circuits</Link></li>
                <li><Link to="/training">Yoga & mobility</Link></li>
                <li><Link to="/training">Kick boxing</Link></li>
              </ul>
            </div>

            <div className="ft-info-col">
              <h4>Opening hours</h4>
              <div className="ft-hours-box">
                <div><span>Mon – Sat</span><strong>{clock(s.weekdayOpen)} – {clock(s.weekdayClose)}</strong></div>
                <div><span>Sunday</span><strong>{clock(s.sundayOpen)} – {clock(s.sundayClose)}</strong></div>
              </div>
              <ul className="ft-links ft-contact-links">
                <li><a href={`tel:+${s.whatsapp}`}>{s.phone}</a></li>
                <li><a href={`mailto:${s.email}`}>{s.email}</a></li>
                <li><Link to="/admin">Staff admin portal →</Link></li>
              </ul>
            </div>
          </div>

          <div className="ft-bottom">
            <p>© {new Date().getFullYear()} Power Zone Gym, Orlem, Malad West. All rights reserved.</p>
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
