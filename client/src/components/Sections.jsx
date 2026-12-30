import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTiltHandlers } from '../hooks.js'
import { asset, clock, openStatus, PREVIEW, rupees } from '../lib.js'
import { useSite } from '../site.jsx'
import Enquiry from './Enquiry.jsx'
import { waLink } from './Layout.jsx'
import Modal from './Modal.jsx'

export const TRAINING = [
  {
    id: 'hyrox',
    img: '/img/training/hyrox.jpg',
    title: 'HYROX',
    cat: 'Strength',
    badge: 'New · HYROX',
    featured: true,
    level: 'All levels',
    intensity: 5,
    kcal: '550–800 kcal/hr',
    line: 'Sled push, SkiErg, wall balls & race-ready functional conditioning.',
    detail: 'Train like a hybrid athlete in our HYROX zone — combining sled push/pull, SkiErg, rowing, wall balls, kettlebell carries, and high-output endurance intervals under trainer supervision.',
    highlights: ['Sled push, SkiErg & wall balls', 'Hybrid strength & endurance', 'High-calorie metabolic burn', 'Trainer-guided safe progressions'],
  },
  {
    id: 'strength',
    img: '/img/training/strength.webp',
    title: 'Strength training',
    cat: 'Strength',
    level: 'All levels',
    intensity: 4,
    kcal: '350–500 kcal/hr',
    line: 'Barbell work to get stronger, with a trainer to check your form.',
    detail: 'Structured progressive overload using squat racks, benches, Olympic barbells, dumbbells, and cable stacks. Coaches are on the floor to spot lifts and correct posture.',
    highlights: ['Olympic barbells & power racks', 'Cable stations & machines', 'Form checks from floor trainers', 'Fat loss & muscle building'],
  },
  {
    id: 'cardio',
    img: '/img/training/cardio.webp',
    title: 'Cardio',
    cat: 'Cardio',
    level: 'Beginner friendly',
    intensity: 3,
    kcal: '400–650 kcal/hr',
    line: 'Cycling and cardio sessions to build stamina.',
    detail: 'Heart-pumping conditioning sessions combining spin bikes, treadmills, ellipticals, and interval drills to boost endurance and burn calories consistently.',
    highlights: ['Endurance & stamina focus', 'HIIT & steady-state options', 'Heart-rate friendly pacing', 'Great warm-up or standalone'],
  },
  {
    id: 'zumba',
    img: '/img/training/zumba.webp',
    title: 'Zumba',
    cat: 'Classes',
    level: 'All levels',
    intensity: 3,
    kcal: '450–600 kcal/hr',
    line: 'Group dance workouts set to music.',
    detail: 'High-energy group fitness classes that make burning calories feel like a celebration. No dance experience needed — just follow the beat.',
    highlights: ['Fun group atmosphere', 'Full-body rhythm cardio', 'No experience required', 'Great stress buster'],
  },
  {
    id: 'crossfit',
    img: '/img/training/crossfit.jpg',
    title: 'CrossFit',
    cat: 'Strength',
    level: 'Intermediate',
    intensity: 5,
    kcal: '550–750 kcal/hr',
    line: 'Ropes, weights and short, hard circuits.',
    detail: 'Functional conditioning combining battle ropes, kettlebells, plyometrics, and timed metabolic circuits designed to test strength, speed, and grit.',
    highlights: ['Battle ropes & functional rigs', 'Short intense circuits', 'Scalable weights per person', 'Builds athletic power'],
  },
  {
    id: 'yoga',
    img: '/img/training/yoga.webp',
    title: 'Yoga',
    cat: 'Recovery',
    level: 'All levels',
    intensity: 2,
    kcal: '200–350 kcal/hr',
    line: 'Breathing, balance and flexibility.',
    detail: 'Guided sessions focusing on mobility, deep stretching, core stability, and breathwork to reduce stiffness and accelerate workout recovery.',
    highlights: ['Mobility & joint health', 'Breathwork & posture', 'Stress relief & recovery', 'Ideal alongside heavy lifting'],
  },
]

const CATS = ['All', 'Strength', 'Cardio', 'Classes', 'Recovery']

const HIGHLIGHTS_HERO = [
  {
    key: '247',
    mark: '24/7',
    eyebrow: 'Always open · 365 days',
    title: 'Open 24/7',
    desc: 'Early morning, afternoon, or midnight — train whenever it fits your day.',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  },
  {
    key: 'parking',
    mark: 'FREE P',
    eyebrow: 'Two- & four-wheeler',
    title: 'Free Parking',
    desc: 'Dedicated, hassle-free parking right outside the gym in Orlem.',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/></svg>,
  },
]

const HIGHLIGHTS_MORE = [
  {
    key: 'space',
    title: '3,000 Sq. Ft.',
    sub: 'Newly renovated floor',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg>,
  },
  {
    key: 'steam',
    title: 'Steam & Shower',
    sub: 'Post-workout recovery',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>,
  },
  {
    key: 'lockers',
    title: 'Secure Lockers',
    sub: 'Safe bag & gear storage',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  },
  {
    key: 'cctv',
    title: 'CCTV & Safe Floor',
    sub: 'Women-friendly 24/7',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>,
  },
]

export function GymHighlights() {
  return (
    <section className="hl-band reveal" aria-labelledby="hl-heading">
      <div className="wrap">
        <div className="hl-head">
          <div>
            <span className="section-kicker dark">Built for comfort</span>
            <h2 id="hl-heading">Always open. Easy parking. Zero hassle.</h2>
          </div>
          <p className="hl-sub">Every membership includes full <strong>24/7 floor access</strong>, <strong>free parking</strong>, recovery, and safety — inside our newly renovated Orlem gym.</p>
        </div>

        <div className="hl-hero-row">
          {HIGHLIGHTS_HERO.map((item) => (
            <article key={item.key} className="hl-spot">
              <span className="hl-watermark" aria-hidden="true">{item.mark}</span>
              <span className="hl-spot-icon">{item.icon}</span>
              <div className="hl-spot-body">
                <small>
                  {item.key === '247' && <i className="hl-live-dot" aria-hidden="true" />}
                  {item.eyebrow}
                </small>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="hl-mini-grid">
          {HIGHLIGHTS_MORE.map((item) => (
            <div key={item.key} className="hl-mini">
              <span className="hl-mini-icon">{item.icon}</span>
              <div>
                <strong>{item.title}</strong>
                <span>{item.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function AboutBand() {
  const PILLARS = [
    ['Personal attention', 'Floor trainers watch your form and guide every shift.'],
    ['Clean, well-kept floor', 'Modern equipment, lockers, steam & CCTV security.'],
    ['Honest pricing', 'Plans built for Orlem regulars — no hidden fees.'],
  ]
  return (
    <section className="about-band reveal" aria-labelledby="about-home-heading">
      <div className="wrap about-band-grid">
        <div className="about-band-media">
          <img
            src={asset('/img/owner.webp')}
            alt="Raj, founder of Power Zone Gym in Orlem"
            loading="lazy"
            width="1291"
            height="864"
          />
          <div className="about-band-badge">
            <strong>5+ Years</strong>
            <span>Serving Orlem, Malad West</span>
          </div>
        </div>

        <div className="about-band-copy">
          <span className="section-kicker dark">About us</span>
          <h2 id="about-home-heading">Built for real people.<br />Run by Raj.</h2>
          <p className="about-band-lead">
            Newly renovated and spanning <strong>3,000 sq. ft.</strong>, Power Zone Gym is Orlem’s neighbourhood fitness center — <strong>open 24/7</strong> so early birds and night lifters alike get modern equipment, knowledgeable coaches, and prices you can stick with.
          </p>

          <ul className="about-band-pillars">
            {PILLARS.map(([title, desc]) => (
              <li key={title}>
                <span className="ab-dot" aria-hidden="true">✓</span>
                <div>
                  <strong>{title}</strong>
                  <small>{desc}</small>
                </div>
              </li>
            ))}
          </ul>

          <div className="about-band-acts">
            <Link className="btn dark btn-sheen" to="/about">Read our story →</Link>
            <Link className="about-band-link" to="/contact#enquiry">Book a free trial</Link>
          </div>
        </div>
      </div>
    </section>
  )
}

export function TrainingGrid({ children }) {
  const [cat, setCat] = useState('All')
  const [active, setActive] = useState(null)
  const tilt = useTiltHandlers(6)
  const items = cat === 'All' ? TRAINING : TRAINING.filter((t) => t.cat === cat)

  return (
    <section className="wrap training reveal">
      <div className="section-bar">
        <div>
          <span className="section-kicker dark">Programs</span>
          {children}
        </div>
        <div className="chips" role="group" aria-label="Filter training programs">
          {CATS.map((c) => (
            <button type="button" key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      </div>

      <div className="shots">
        {items.map((t) => (
          <article key={t.id} className={`prog-card tilt-card ${t.featured ? 'is-new' : ''}`} {...tilt}>
            <button type="button" className="prog-trigger" onClick={() => setActive(t)} aria-label={`Learn more about ${t.title}`}>
              <div className="prog-img">
                <img src={asset(t.img || `/img/training/${t.id}.webp`)} alt="" loading="lazy" width="1000" height="660" />
                <span className="prog-cat">{t.badge || t.cat}</span>
                <span className="prog-kcal">{t.kcal}</span>
              </div>
              <div className="prog-body">
                <div className="prog-title-row">
                  <h3>{t.title}</h3>
                  <span className="intensity" aria-label={`Intensity ${t.intensity} out of 5`}>
                    {Array.from({ length: 5 }, (_, i) => <i key={i} className={i < t.intensity ? 'on' : ''} />)}
                  </span>
                </div>
                <p>{t.line}</p>
                <span className="prog-more">View details →</span>
              </div>
            </button>
          </article>
        ))}
      </div>

      {active && (
        <Modal title={active.title} onClose={() => setActive(null)} className="prog-modal">
          <img src={asset(active.img || `/img/training/${active.id}.webp`)} alt="" className="modal-hero-img" width="1000" height="660" />
          <div className="modal-badges">
            <span className="pill-badge dark">{active.cat}</span>
            <span className="pill-badge warn">{active.level}</span>
            <span className="pill-badge good">{active.kcal}</span>
          </div>
          <p className="modal-copy">{active.detail}</p>
          <ul className="check-list">
            {active.highlights.map((h) => (
              <li key={h}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                <span>{h}</span>
              </li>
            ))}
          </ul>
          <div className="modal-actions">
            <Link className="btn dark" to="/contact#enquiry" state={{ interest: active.title }} onClick={() => setActive(null)}>
              Book a trial for {active.title}
            </Link>
            <Link className="mini-link dark" to="/membership" onClick={() => setActive(null)}>See membership prices</Link>
          </div>
        </Modal>
      )}
    </section>
  )
}

export function TrainerRow({ children }) {
  const { trainers } = useSite()
  const tilt = useTiltHandlers(5)
  return (
    <section className="crew reveal">
      <div className="wrap crew-head">
        <span className="section-kicker light">Coaching team</span>
        {children}
      </div>
      <div className="wrap">
        <ul className="crew-grid">
          {trainers.map((t) => (
            <li key={t.name} className="trainer-card tilt-card" {...tilt}>
              <div className="trainer-img">
                <img src={asset(t.photo)} alt={`${t.name}, ${t.role}`} loading="lazy" width="744" height="864" />
                <span className="trainer-role-badge">{t.role}</span>
              </div>
              <div className="trainer-info">
                <h3>{t.name}</h3>
                <p>{t.bio || `${t.role} on the Power Zone floor — available for form checks, splits and guided sessions.`}</p>
                <Link className="trainer-cta" to="/contact#enquiry" state={{ interest: `Training with ${t.name}` }}>
                  Train with {t.name} →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function PtTable({ children }) {
  const pt = useSite().plans.filter((p) => p.kind === 'pt')
  return (
    <section className="wrap pt reveal">
      <div className="section-bar">
        <div>
          <span className="section-kicker dark">Personal training</span>
          {children}
        </div>
        <p className="section-sub">Dedicated coach, structured progression, and an Indian diet plan tailored to you.</p>
      </div>
      <div className="pt-grid">
        {pt.map((p, i) => {
          const featured = i === 0
          const features = (p.includes || '').split(',').map((s) => s.trim()).filter(Boolean)
          return (
            <article key={p.tier + p.months} className={`pt-card ${featured ? 'featured' : ''}`}>
              <div className="pt-card-head">
                <h3>{p.tier}</h3>
                {featured && <span className="pill-badge good">Top tier</span>}
              </div>
              <p className="price">{rupees(p.price)}</p>
              <p className="pt-meta">
                {p.sessions} sessions · {p.months === 1 ? '1 month' : `${p.months} months`}
                <br /><strong>{rupees(Math.round(p.price / p.sessions))}</strong> per session
              </p>
              <ul className="check-list">
                {features.map((f) => (
                  <li key={f}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link className={`btn ${featured ? '' : 'dark'}`} to="/contact#enquiry" state={{ interest: `${p.tier} personal training` }}>
                Enquire about {p.tier}
              </Link>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export function Reviews() {
  const { reviews, settings: s } = useSite()
  if (!reviews.length) return null
  const q = encodeURIComponent(`Power Zone Gym, ${s.address}`)

  return (
    <section className="reviews-v2 reveal" aria-labelledby="reviews-heading">
      <div className="wrap">
        <div className="rev2-head">
          <div>
            <span className="section-kicker dark">Member voices</span>
            <h2 id="reviews-heading">What members say</h2>
          </div>
          <a
            className="rev2-glink"
            href={`https://www.google.com/maps/search/?api=1&query=${q}`}
            target="_blank"
            rel="noreferrer"
          >
            <span className="stars" aria-hidden="true">★★★★★</span>
            <span><strong>4.8</strong> on Google · Write a review →</span>
          </a>
        </div>

        <div className="rev2-grid">
          <div className="rev2-score">
            <div className="rev2-score-top">
              <span className="rev2-num">4.8</span>
              <div>
                <div className="rev2-stars" aria-label="4.8 out of 5 stars">★★★★★</div>
                <small>Trusted by Orlem members</small>
              </div>
            </div>
            <ul className="rev2-pillars">
              <li><span>Friendly floor trainers</span><strong>4.9</strong></li>
              <li><span>Women-friendly gym</span><strong>4.9</strong></li>
              <li><span>Clean floor & equipment</span><strong>4.7</strong></li>
              <li><span>Value for money</span><strong>4.8</strong></li>
            </ul>
            <div className="rev2-score-foot">
              <Link className="btn btn-sheen" to="/contact#enquiry">Book a free trial</Link>
            </div>
          </div>

          {reviews.map((r) => (
            <blockquote key={r.name} className="rev2-card">
              <div className="rev2-card-top">
                <div className="rev2-stars-sm" aria-label="5 out of 5 stars">★★★★★</div>
                <span className="rev2-badge">Verified</span>
              </div>
              <p className="rev2-quote">“{r.text}”</p>
              <footer className="rev2-foot">
                <span className="rev2-av" aria-hidden="true">{r.name.slice(0, 1).toUpperCase()}</span>
                <div>
                  <cite>{r.name}</cite>
                  <small>Member · Orlem, Malad West</small>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  )
}

const FAQS = [
  {
    q: 'Can I try the gym before joining?',
    a: 'Yes! Book a trial visit using the form below or walk in during open hours. Our floor trainers will give you a full tour, discuss your goals, and help you pick the right plan.',
    cat: 'Membership',
    cta: ['Book a free trial', '/contact#enquiry'],
  },
  {
    q: 'Is HYROX training included?',
    a: 'Yes — our HYROX zone (sled push, SkiErg, rowing, wall balls & endurance intervals) is available with trainer-guided progressions to build stamina and strength.',
    cat: 'Training',
    cta: ['Explore training programs', '/training'],
  },
  {
    q: 'Is there a dedicated women’s trainer?',
    a: 'Yes. Safrine is our dedicated women’s trainer and works with members on strength, toning, fat loss, and safe lifting form in a comfortable, supportive environment.',
    cat: 'Training',
    cta: ['Meet our trainers', '/trainers'],
  },
  {
    q: 'What are the gym timings?',
    a: 'Power Zone Gym is open 24/7 (365 days a year), so you can train anytime day or night. Our staffed front desk & trainer enquiry hours are Monday to Saturday from 6:00 AM to 11:00 PM, and Sunday from 8:00 AM to 2:00 PM.',
    cat: 'Facilities',
  },
  {
    q: 'Are lockers, steam, and parking included?',
    a: 'Yes. Secure lockers, steam & shower rooms, CCTV monitoring, and free two- and four-wheeler parking are all available at the gym.',
    cat: 'Facilities',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'We accept UPI, Cash, Card, and Bank transfer at the front desk. Ask us about joining discounts if you sign up with a friend or go for a longer plan.',
    cat: 'Membership',
    cta: ['See membership prices', '/membership'],
  },
  {
    q: 'Can complete beginners join?',
    a: 'Absolutely. Every new member gets floor trainer guidance to learn proper machine setup, dumbbell form, and safe pacing — no prior gym experience needed.',
    cat: 'Training',
    cta: ['View personal training', '/personal-training'],
  },
]
const FAQ_CATS = ['All', 'Membership', 'Training', 'Facilities']

export function FaqSection() {
  const { settings: s } = useSite()
  const [cat, setCat] = useState('All')
  const [search, setSearch] = useState('')
  const [openSet, setOpenSet] = useState(() => new Set([FAQS[0].q]))

  const filtered = FAQS.filter((item) => {
    if (cat !== 'All' && item.cat !== cat) return false
    const q = search.trim().toLowerCase()
    if (q && !`${item.q} ${item.a} ${item.cat}`.toLowerCase().includes(q)) return false
    return true
  })

  const allExpanded = filtered.length > 0 && filtered.every((f) => openSet.has(f.q))
  const toggleAll = () => {
    if (allExpanded) {
      setOpenSet((prev) => {
        const next = new Set(prev)
        filtered.forEach((f) => next.delete(f.q))
        return next
      })
    } else {
      setOpenSet((prev) => {
        const next = new Set(prev)
        filtered.forEach((f) => next.add(f.q))
        return next
      })
    }
  }
  const onItemToggle = (question, isOpen) => {
    setOpenSet((prev) => {
      if (prev.has(question) === isOpen) return prev
      const next = new Set(prev)
      if (isOpen) next.add(question)
      else next.delete(question)
      return next
    })
  }

  return (
    <section className="faq-band reveal" aria-labelledby="faq-heading">
      <div className="wrap faq-layout">
        <div className="faq-aside">
          <span className="section-kicker dark">Good to know</span>
          <h2 id="faq-heading">Frequently asked questions</h2>
          <p className="faq-intro">Quick answers about trials, HYROX, timings, women’s coaching, and facilities at our Orlem gym.</p>

          <label className="faq-search">
            <span className="sr-only">Search frequently asked questions</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              placeholder="Search questions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>

          <div className="faq-cats" role="group" aria-label="Filter questions by topic">
            {FAQ_CATS.map((c) => (
              <button type="button" key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>
            ))}
          </div>

          <div className="faq-help-card">
            <div className="faq-help-top">
              <span className="pulse" aria-hidden="true" />
              <span>{openStatus(s)}</span>
            </div>
            <h3>Still have a question?</h3>
            <p>Talk directly to our front desk or message us on WhatsApp for quick help.</p>
            <div className="faq-help-btns">
              <a className="btn btn-sheen" href={waLink(s, 'Hi, I have a quick question about Power Zone Gym.')} target="_blank" rel="noreferrer">
                WhatsApp us
              </a>
              <a className="faq-call" href={`tel:+${s.whatsapp}`}>Call {s.phone}</a>
            </div>
          </div>
        </div>

        <div className="faq-main">
          <div className="faq-toolbar">
            <span><strong>{filtered.length}</strong> question{filtered.length === 1 ? '' : 's'}{cat !== 'All' ? ` in ${cat}` : ''}</span>
            {filtered.length > 0 && (
              <button type="button" className="faq-toggle-all" aria-expanded={allExpanded} onClick={toggleAll}>
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>

          {filtered.length ? (
            <div className="faq-list">
              {filtered.map((item, idx) => {
                const isOpen = openSet.has(item.q)
                return (
                  <details
                    key={item.q}
                    open={isOpen}
                    className="faq-item"
                    onToggle={(e) => onItemToggle(item.q, e.currentTarget.open)}
                  >
                    <summary>
                      <span className="faq-icon" aria-hidden="true" />
                      <span className="faq-num" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                      <span className="faq-q">{item.q}</span>
                    </summary>
                    <div className="faq-ans">
                      <p>{item.a}</p>
                      <div className="faq-ans-foot">
                        <span className="faq-topic">{item.cat}</span>
                        {item.cta && <Link className="faq-ans-link" to={item.cta[1]}>{item.cta[0]} →</Link>}
                      </div>
                    </div>
                  </details>
                )
              })}
            </div>
          ) : (
            <div className="faq-empty">
              <p>No questions match “{search}”.</p>
              <button type="button" className="btn dark" onClick={() => { setSearch(''); setCat('All') }}>Show all questions</button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export function Visit({ heading: H = 'h2' }) {
  const { settings: s } = useSite()
  const q = encodeURIComponent(`Power Zone Gym, ${s.address}`)
  return (
    <section className="visit reveal">
      <div className="visit-glow" aria-hidden="true" />
      <div className="wrap visit-grid">
        <div className="where">
          <span className="section-kicker light">Visit us in Orlem</span>
          <H>Come and see the gym</H>
          <p className="visit-lead">Drop in for a tour, meet our trainers, or book your free trial visit right now.</p>
          <p className="visit-status"><span className="pulse" aria-hidden="true" />{openStatus(s)}</p>
          <ul className="visit-chips" aria-label="Gym highlights">
            <li className="vc-hot">Open 24/7</li>
            <li className="vc-hot">Free Parking</li>
            <li>Steam &amp; Shower</li>
            <li>Lockers</li>
            <li>CCTV Security</li>
          </ul>

          <div className="visit-cards">
            <a className="v-card" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer">
              <span className="v-icon" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
              </span>
              <div>
                <small>Address</small>
                <strong>{s.address}</strong>
                <em>Get directions →</em>
              </div>
            </a>

            <div className="v-card-row">
              <a className="v-card" href={`tel:+${s.whatsapp}`}>
                <span className="v-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                </span>
                <div>
                  <small>Call us</small>
                  <strong>{s.phone}</strong>
                </div>
              </a>

              <a className="v-card v-card-wa" href={waLink(s, 'Hi, I want to know about joining Power Zone Gym.')} target="_blank" rel="noreferrer">
                <span className="v-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                </span>
                <div>
                  <small>WhatsApp</small>
                  <strong>Chat now →</strong>
                </div>
              </a>
            </div>

            <div className="v-card-row">
              <a className="v-card" href={`mailto:${s.email}`}>
                <span className="v-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                </span>
                <div>
                  <small>Email</small>
                  <strong>{s.email}</strong>
                </div>
              </a>

              <div className="v-card">
                <span className="v-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </span>
                <div>
                  <small>Hours</small>
                  <strong>Open 24/7 · All year</strong>
                  <span className="v-sub">Desk: Mon–Sat {clock(s.weekdayOpen)}–{clock(s.weekdayClose)} · Sun {clock(s.sundayOpen)}–{clock(s.sundayClose)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <Enquiry />
      </div>
      {H === 'h1' && !PREVIEW && (
        <iframe className="map" title="Map to Power Zone Gym" loading="lazy" src={`https://www.google.com/maps?q=${q}&output=embed`} />
      )}
    </section>
  )
}

const GROUP_CLASSES = [
  {
    id: 'yoga',
    title: 'Yoga',
    subtitle: 'Mobility, breathwork & flexibility',
    img: '/img/training/yoga.webp',
    sessions: '12 sessions',
    duration: '1 month',
    price: 2999,
  },
  {
    id: 'zumba',
    title: 'Zumba',
    subtitle: '+ Bollywood + Arabic',
    img: '/img/training/zumba.webp',
    sessions: '12 sessions',
    duration: '1 month',
    price: 2999,
  },
]

export function GroupFitnessClasses() {
  return (
    <section className="gf-band reveal" aria-labelledby="gf-heading">
      <div className="wrap">
        <div className="gf-head">
          <div>
            <span className="section-kicker light">Group fitness classes</span>
            <h2 id="gf-heading">Yoga &amp; Zumba batches</h2>
          </div>
          <p className="gf-sub">High-energy dance workouts and calming mobility sessions — 12 guided sessions per month at one flat price.</p>
        </div>

        <div className="gf-grid">
          {GROUP_CLASSES.map((c) => (
            <article key={c.id} className="gf-card">
              <div className="gf-media">
                <img src={asset(c.img)} alt={`${c.title} class at Power Zone Gym`} loading="lazy" width="1000" height="660" />
              </div>
              <div className="gf-body">
                <div className="gf-title-row">
                  <h3>{c.title}</h3>
                  <span className="gf-price">{rupees(c.price)}</span>
                </div>
                <p className="gf-note">{c.subtitle}</p>
                <div className="gf-meta">
                  <span>{c.sessions}</span>
                  <span>{c.duration}</span>
                </div>
                <Link
                  className="btn btn-sheen gf-cta"
                  to="/contact#enquiry"
                  state={{ interest: `${c.title} class (${c.sessions}, ${c.duration}, ${rupees(c.price)})` }}
                >
                  Join {c.title} →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

const GYM_RULES = [
  'Return weights to the rack after use.',
  'Use a towel and wipe down equipment after use.',
  'Use deodorant to help prevent body odour.',
  'Do not drop weights on the gym floor.',
  'Wear suitable workout gear. Jeans, dresses, shirts and flip-flops are not allowed.',
  'Give advice only when someone asks for it.',
  'Avoid taking up several machines when others are waiting.',
  'Be considerate of other members.',
  'Let others use the equipment between your sets.',
]

export function GymRules() {
  return (
    <section className="rules-band reveal" aria-labelledby="rules-heading">
      <div className="wrap">
        <div className="rules-head">
          <div>
            <span className="section-kicker light">House etiquette</span>
            <h2 id="rules-heading">Gym rules &amp; instalment policy</h2>
          </div>
          <span className="rules-stripes" aria-hidden="true"><i /><i /><i /></span>
        </div>

        <ol className="rules-list">
          {GYM_RULES.map((rule, idx) => (
            <li key={rule}>
              <span className="rules-num">{String(idx + 1).padStart(2, '0')}</span>
              <span className="rules-text">{rule}</span>
            </li>
          ))}
        </ol>

        <div className="rules-policy">
          <div className="rules-policy-num">10</div>
          <div>
            <h3>Instalment Policy</h3>
            <p className="rules-policy-main">
              If an instalment remains unpaid for one month, the gym deducts one month from your membership and closes your plan.
            </p>
            <p className="rules-policy-ex">
              For example, if you pay ₹2,000 towards a ₹5,000 plan and miss the next ₹2,000 payment for a month, you lose one month of membership and the plan closes.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
