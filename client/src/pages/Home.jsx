import { Link } from 'react-router-dom'
import Barbell from '../components/Barbell.jsx'
import BmiCalculator from '../components/BmiCalculator.jsx'
import Marquee from '../components/Marquee.jsx'
import { AboutBand, FaqSection, PtTable, Reviews, TrainerRow, TrainingGrid, Visit } from '../components/Sections.jsx'
import WeeklyPlan from '../components/WeeklyPlan.jsx'
import { useCountUp, useSpotlight } from '../hooks.js'
import { asset } from '../lib.js'

function Stat({ value, suffix = '', label, formatted = false }) {
  const isNum = typeof value === 'number'
  const [ref, count] = useCountUp(isNum ? value : 0)
  const display = isNum ? (formatted ? count.toLocaleString('en-IN') : count) : value
  return (
    <div className="hero-stat" ref={isNum ? ref : undefined}>
      <strong>{display}{suffix}</strong>
      <span>{label}</span>
    </div>
  )
}

export default function Home() {
  const rackSpot = useSpotlight()

  return (
    <>
      <section className="hero">
        <div className="hero-bg-grid" aria-hidden="true" />
        <div className="hero-media">
          <img
            className="hero-img"
            src={asset('/img/owner.webp')}
            alt="Raj, owner of Power Zone Gym, training on the cables"
            width="1291"
            height="864"
            fetchPriority="high"
          />
          <div className="hero-float-card hero-float-top" aria-hidden="true">
            <span className="float-stars">★★★★★</span>
            <strong>4.8 Rated</strong>
            <small>3,000 sq. ft. fitness center</small>
          </div>
          <div className="hero-badge">
            <strong>Newly Renovated · Open 24/7</strong>
            <span>Orlem, Malad West · Steam · Parking</span>
          </div>
        </div>
        <div className="say">
          <span className="hero-eyebrow hero-in d1">Newly Renovated · 3,000 Sq. Ft. · Open 24/7</span>
          <h1 className="hero-in d2">
            No excuses.<br />
            <span className="hero-accent">Only results.</span>
          </h1>
          <p className="hero-in d3">Power Zone Gym is Orlem’s newly renovated <strong>3,000 sq. ft. fitness center</strong> — open <strong>24/7</strong> with strength training, <strong>High Rocks</strong>, cardio, Zumba, yoga, and kick boxing.</p>
          <p className="acts hero-in d4">
            <Link className="btn dark btn-sheen" to="/contact#enquiry">Book a free trial →</Link>
            <Link className="ghost-link" to="/membership">Explore membership prices</Link>
          </p>
          <p className="now hero-in d5"><span className="pulse" aria-hidden="true" />Open 24/7 · Train anytime in Orlem</p>
        </div>
      </section>

      <Marquee />

      <section className="stats-strip" aria-label="Power Zone Gym highlights">
        <div className="wrap stats-strip-grid">
          <Stat value={3000} suffix="+" formatted label="Sq. Ft. Renovated Floor" />
          <Stat value="24/7" label="Always Open" />
          <Stat value={10} suffix="+" label="Training Programs" />
          <Stat value={4.8} suffix="★" label="Google Rating" />
        </div>
      </section>

      <section className="rack reveal" ref={rackSpot}>
        <div className="spotlight-layer" aria-hidden="true" />
        <div className="wrap rack-inner">
          <span className="section-kicker light">Interactive pricing</span>
          <h2>Go longer, pay less a month</h2>
          <Barbell />
        </div>
      </section>

      <AboutBand />
      <TrainingGrid><h2>Train the way you like</h2></TrainingGrid>
      <WeeklyPlan />
      <BmiCalculator />
      <TrainerRow><h2>Your trainers</h2></TrainerRow>
      <PtTable><h2>One-to-one personal training</h2></PtTable>
      <Reviews />
      <FaqSection />
      <Visit />
    </>
  )
}
