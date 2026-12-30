import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Barbell from '../components/Barbell.jsx'
import BmiCalculator from '../components/BmiCalculator.jsx'
import { waLink } from '../components/Layout.jsx'
import Modal from '../components/Modal.jsx'
import { FaqSection, GroupFitnessClasses, GymHighlights, GymRules, PtTable, Reviews, TrainerRow, TrainingGrid, Visit } from '../components/Sections.jsx'
import { asset, rupees } from '../lib.js'
import { useSite } from '../site.jsx'

const Head = ({ kicker, title, children }) => (
  <div className="head">
    <div className="wrap">
      {kicker && <span className="section-kicker dark">{kicker}</span>}
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  </div>
)

export const Training = () => (
  <>
    <Head kicker="10+ programs" title="Training and facilities">Ten ways to train under one roof in Orlem. Filter by focus and click any program to see what to expect.</Head>
    <TrainingGrid />
    <GroupFitnessClasses />
    <FaqSection />
  </>
)

export const Trainers = () => (
  <>
    <Head kicker="Certified coaches" title="Meet your trainers">Four trainers on the floor, including a dedicated women’s trainer. Ask any of them for help with your form.</Head>
    <TrainerRow />
    <Reviews />
  </>
)

export const PersonalTraining = () => (
  <>
    <Head kicker="1-to-1 coaching" title="Personal training">Your own trainer, a practical diet plan and a fixed number of sessions each month.</Head>
    <PtTable />
    <GroupFitnessClasses />
    <TrainerRow><h2>Who you’ll train with</h2></TrainerRow>
    <FaqSection />
  </>
)

export const Contact = () => <Visit heading="h1" />

export function Membership() {
  const gym = useSite().plans.filter((p) => p.kind === 'gym')
  const tiers = [...new Set(gym.map((p) => p.tier))]
  const months = [...new Set(gym.map((p) => p.months))].sort((a, b) => a - b)
  const [dur, setDur] = useState(12)
  const activeMonths = months.includes(dur) ? dur : (months.at(-1) || 12)
  const span = (m) => (m === 1 ? '1 month' : `${m} months`)
  const gold12 = gym.find((x) => x.tier === 'Gold' && x.months === 12)
  const silver12 = gym.find((x) => x.tier === 'Silver' && x.months === 12)

  return (
    <>
      <section className="mem-hero">
        <div className="mem-hero-grid-bg" aria-hidden="true" />
        <div className="wrap mem-hero-split">
          <div className="mem-hero-copy">
            <span className="section-kicker dark">Transparent pricing</span>
            <h1>
              Simple plans.<br />
              <span className="mem-hl">Serious results.</span>
            </h1>
            <p>Pick a tier and duration that fits your goal. Bring a friend and ask at the front desk about joining discounts.</p>
            <ul className="mem-trust-list">
              <li><i aria-hidden="true">✓</i><span>No hidden charges</span></li>
              <li><i aria-hidden="true">✓</i><span>Free trial visit</span></li>
              <li><i aria-hidden="true">✓</i><span>UPI, Cash, Card &amp; Bank</span></li>
              <li><i aria-hidden="true">✓</i><span>Buddy discounts</span></li>
            </ul>
          </div>

          <aside className="mem-snap" aria-label="Starting membership rates">
            <div className="mem-snap-head">
              <span>Quick rate snapshot</span>
              <span className="mem-snap-live"><i aria-hidden="true" />Open 24/7</span>
            </div>
            <div className="mem-snap-rows">
              {gold12 && (
                <div className="mem-snap-row is-gold">
                  <div>
                    <strong>Gold Annual</strong>
                    <small>Best value · {rupees(Math.round(gold12.price / 12))}/mo</small>
                  </div>
                  <span className="mem-snap-price">{rupees(gold12.price)}</span>
                </div>
              )}
              {silver12 && (
                <div className="mem-snap-row">
                  <div>
                    <strong>Silver Annual</strong>
                    <small>Essential · {rupees(Math.round(silver12.price / 12))}/mo</small>
                  </div>
                  <span className="mem-snap-price">{rupees(silver12.price)}</span>
                </div>
              )}
              <div className="mem-snap-row">
                <div>
                  <strong>O.P.T.</strong>
                  <small>Orientation &amp; floor guidance</small>
                </div>
                <span className="mem-snap-price">₹3,000</span>
              </div>
              <div className="mem-snap-row">
                <div>
                  <strong>1 Day Pass</strong>
                  <small>Drop-in workout access</small>
                </div>
                <span className="mem-snap-price">₹500</span>
              </div>
            </div>
            <div className="mem-snap-foot">
              <span>AC Gym</span>
              <span>Showers &amp; Lockers</span>
              <span>Free Parking</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="rack"><div className="wrap rack-inner"><Barbell showCompare={false} /></div></section>

      <section className="mem-cards-band reveal">
        <div className="wrap">
          <div className="mem-cards-head">
            <div>
              <span className="section-kicker dark">Choose your tier</span>
              <h2>Gold vs Silver</h2>
            </div>
            <div className="mem-dur-switch" role="group" aria-label="Select membership duration">
              {months.map((m) => (
                <button type="button" key={m} aria-pressed={m === activeMonths} onClick={() => setDur(m)}>
                  {m === 1 ? '1 mo' : `${m} mo`}
                  {m === 12 && <em className="dur-dot" aria-label="Best value" />}
                </button>
              ))}
            </div>
          </div>

          <div className="mem-tier-grid">
            {tiers.map((tier, idx) => {
              const p = gym.find((x) => x.tier === tier && x.months === activeMonths)
              const oneMo = gym.find((x) => x.tier === tier && x.months === 1)
              const save = p && oneMo && activeMonths > 1 ? oneMo.price * activeMonths - p.price : 0
              const savePct = p && oneMo && save > 0 ? Math.round((save / (oneMo.price * activeMonths)) * 100) : 0
              const isGold = idx === 0
              const features = isGold
                ? ['Full gym floor & cardio zone', 'HYROX, CrossFit & functional rig', 'Zumba, yoga & group classes', 'Steam, shower, lockers & free parking', 'Floor trainer guidance every shift']
                : ['Full gym floor & cardio zone', 'Strength & weight training access', 'Floor trainer form guidance', 'Lockers & free parking included', 'Open 24/7 flexible access']

              return (
                <article key={tier} className={`mem-tier-card ${isGold ? 'is-gold' : ''}`}>
                  <div className="mem-tier-top">
                    <div>
                      <span className="mem-tier-label">{isGold ? 'Most popular' : 'Essential'}</span>
                      <h3>{tier} membership</h3>
                    </div>
                    {savePct > 0 && <span className="mem-save-pill">Save {savePct}%</span>}
                  </div>

                  <div className="mem-price-row">
                    <strong className="mem-price">{p ? rupees(p.price) : 'Ask us'}</strong>
                    {p && (
                      <span className="mem-price-sub">
                        {activeMonths > 1 ? `${rupees(Math.round(p.price / activeMonths))} / month` : 'per month'}
                        {save > 0 && <small>Save {rupees(save)} vs monthly</small>}
                      </span>
                    )}
                  </div>

                  <ul className="mem-feat-list">
                    {features.map((f) => (
                      <li key={f}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    className={`btn btn-sheen mem-cta ${isGold ? '' : 'dark'}`}
                    to="/contact#enquiry"
                    state={{ interest: `${tier} membership, ${span(activeMonths)}` }}
                  >
                    Choose {tier} ({span(activeMonths)}) →
                  </Link>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <GroupFitnessClasses />
      <GymRules />
      <BmiCalculator />
      <FaqSection />
    </>
  )
}

export function Supplements() {
  const { products, settings } = useSite()
  const cats = [...new Set(products.map((p) => p.category).filter(Boolean))]
  const [cat, setCat] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('featured')
  const [selected, setSelected] = useState(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = products.filter((p) => {
      if (cat && p.category !== cat) return false
      if (q && !`${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q)) return false
      return true
    })
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'price-asc') return [...list].sort((a, b) => (a.price ?? 999999) - (b.price ?? 999999))
    if (sort === 'price-desc') return [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1))
    return list
  }, [products, cat, search, sort])

  return (
    <>
      <Head kicker="Front desk store" title="Supplements at the gym">Authentic whey, gainers, creatine and aminos. Filter, search, or message us for today’s price and stock.</Head>
      <section className="wrap shop">
        <div className="shop-toolbar">
          <div className="chips" role="group" aria-label="Filter by type">
            {['', ...cats].map((c) => <button type="button" key={c} aria-pressed={c === cat} onClick={() => setCat(c)}>{c || 'All'}</button>)}
          </div>
          <div className="shop-controls">
            <input type="search" aria-label="Search supplements" placeholder="Search brand or product…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Sort supplements" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="featured">Featured</option>
              <option value="name">Name A–Z</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <p className="shop-count">{filtered.length} product{filtered.length === 1 ? '' : 's'}</p>

        {filtered.length ? (
          <ul className="shop-grid">
            {filtered.map((p) => (
              <li key={p.name + p.brand} className="product-card">
                <button type="button" className="product-img-btn" onClick={() => setSelected(p)} aria-label={`Quick view ${p.brand} ${p.name}`}>
                  <img src={asset(p.photo)} alt="" loading="lazy" width="496" height="496" />
                  <span className="qv-hint">Quick view</span>
                </button>
                <div className="product-info">
                  <span className="product-brand">{p.brand} · {p.category}</span>
                  <h3>{p.name}</h3>
                  <p className="product-price">{p.price ? rupees(p.price) : 'Ask front desk'}</p>
                  <a className="product-cta" href={waLink(settings, `Hi, what is the price and availability of ${p.brand} ${p.name}?`)} target="_blank" rel="noreferrer">
                    {p.price ? 'Order on WhatsApp →' : 'Ask the price →'}
                  </a>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-box">
            <p>No supplements match “{search}”.</p>
            <button type="button" className="btn dark" onClick={() => { setSearch(''); setCat('') }}>Reset filters</button>
          </div>
        )}

        <p className="fine">Supplements are not medicine. Check with a doctor first if you have a health condition, take medication, are pregnant or are under 18.</p>
      </section>

      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)} className="product-modal">
          <div className="pm-grid">
            <img src={asset(selected.photo)} alt={selected.name} className="pm-img" width="496" height="496" />
            <div>
              <div className="modal-badges">
                <span className="pill-badge dark">{selected.brand}</span>
                <span className="pill-badge warn">{selected.category}</span>
              </div>
              <p className="pm-price">{selected.price ? rupees(selected.price) : 'Ask for today’s price'}</p>
              <p className="modal-copy">Available for pickup at the Power Zone Gym front desk in Orlem, Malad West. Message us on WhatsApp to confirm flavour, tub size, and stock.</p>
              <a className="btn dark" href={waLink(settings, `Hi, I’d like to check stock and price for ${selected.brand} ${selected.name}.`)} target="_blank" rel="noreferrer">
                Message on WhatsApp →
              </a>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}

export const About = () => (
  <>
    <Head kicker="Our story" title="A neighbourhood gym in Orlem">Power Zone Gym has been helping Malad West get stronger for more than five years — now newly renovated, 3,000 sq. ft., open 24/7 with free parking.</Head>
    <section className="about reveal">
      <img src={asset('/img/owner.webp')} alt="Raj, owner of Power Zone Gym" width="1291" height="864" />
      <div>
        <span className="section-kicker light">Founder</span>
        <h2>Run by Raj</h2>
        <p>Raj owns Power Zone Gym. The idea is simple: solid equipment, trainers who know their work, and fair prices people in the neighbourhood can actually stick with.</p>
        <h2>What we care about</h2>
        <p>Personal attention for every member, a clean 24/7 floor with free parking, steam, lockers and CCTV security — and a gym where people know each other by name.</p>
        <Link className="btn" to="/contact#enquiry">Book a trial</Link>
      </div>
    </section>
    <GymHighlights />
    <GymRules />
    <TrainerRow><h2>Your trainers</h2></TrainerRow>
    <FaqSection />
  </>
)

export const NotFound = () => (
  <div className="head">
    <div className="wrap">
      <span className="section-kicker dark">404</span>
      <h1>This page isn’t here</h1>
      <p>It may have moved. <Link to="/">Go to the home page</Link> or <Link to="/contact">contact us</Link>.</p>
    </div>
  </div>
)
