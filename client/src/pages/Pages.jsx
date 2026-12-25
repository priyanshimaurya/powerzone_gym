import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Barbell from '../components/Barbell.jsx'
import BmiCalculator from '../components/BmiCalculator.jsx'
import { waLink } from '../components/Layout.jsx'
import Modal from '../components/Modal.jsx'
import { FaqSection, PtTable, Reviews, TrainerRow, TrainingGrid, Visit } from '../components/Sections.jsx'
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
    <FaqSection />
    <Visit />
  </>
)

export const Trainers = () => (
  <>
    <Head kicker="Certified coaches" title="Meet your trainers">Four trainers on the floor, including a dedicated women’s trainer. Ask any of them for help with your form.</Head>
    <TrainerRow />
    <Reviews />
    <Visit />
  </>
)

export const PersonalTraining = () => (
  <>
    <Head kicker="1-to-1 coaching" title="Personal training">Your own trainer, a practical diet plan and a fixed number of sessions each month.</Head>
    <PtTable />
    <TrainerRow><h2>Who you’ll train with</h2></TrainerRow>
    <FaqSection />
    <Visit />
  </>
)

export const Contact = () => <Visit heading="h1" />

const PERKS = [
  ['Full gym floor', 'Weights, racks, cables & cardio'],
  ['High Rocks zone', 'Functional circuits & endurance'],
  ['Floor trainers', 'Form checks on every shift'],
  ['Steam & shower', 'Recover after hard sessions'],
  ['Secure lockers', 'Keep gear safe while training'],
  ['Free parking', 'Two- & four-wheeler parking'],
]

export function Membership() {
  const gym = useSite().plans.filter((p) => p.kind === 'gym')
  const tiers = [...new Set(gym.map((p) => p.tier))]
  const months = [...new Set(gym.map((p) => p.months))].sort((a, b) => a - b)
  const [dur, setDur] = useState(12)
  const activeMonths = months.includes(dur) ? dur : (months.at(-1) || 12)
  const span = (m) => (m === 1 ? '1 month' : `${m} months`)

  return (
    <>
      <section className="mem-hero">
        <div className="mem-hero-glow" aria-hidden="true" />
        <div className="wrap mem-hero-inner">
          <span className="section-kicker light">Transparent pricing</span>
          <h1>Simple plans.<br />Serious results.</h1>
          <p>Pick a tier and duration that fits your goal. Bring a friend and ask at the front desk about joining discounts.</p>
          <div className="mem-trust">
            <span>✓ No hidden charges</span>
            <span>✓ Free trial visit</span>
            <span>✓ UPI, Cash, Card & Bank</span>
            <span>✓ Buddy discounts</span>
          </div>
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
                ? ['Full gym floor & cardio zone', 'High Rocks, CrossFit & functional rig', 'Zumba, yoga & group classes', 'Steam, shower, lockers & free parking', 'Floor trainer guidance every shift']
                : ['Full gym floor & cardio zone', 'Strength & weight training access', 'Floor trainer form guidance', 'Lockers & free parking included', 'Flexible timing (6 AM – 11 PM)']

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

      <section className="wrap quick-passes-wrap reveal" aria-label="Single-day and OPT passes">
        <div className="quick-passes">
          <article className="qp-card">
            <div>
              <span className="qp-label">Quick Option</span>
              <h3>OPT</h3>
              <p>Ask at the front desk for full details and schedule availability.</p>
            </div>
            <div className="qp-right">
              <strong>₹3,000</strong>
              <Link className="btn dark btn-sheen" to="/contact#enquiry" state={{ interest: 'OPT (₹3,000)' }}>Enquire →</Link>
            </div>
          </article>

          <article className="qp-card qp-card-accent">
            <div>
              <span className="qp-label">Drop-in Access</span>
              <h3>1 Day Pass</h3>
              <p>Train for a single day on our newly renovated 3,000 sq. ft. floor.</p>
            </div>
            <div className="qp-right">
              <strong>₹500</strong>
              <Link className="btn btn-sheen" to="/contact#enquiry" state={{ interest: '1 Day Pass (₹500)' }}>Book Day Pass →</Link>
            </div>
          </article>
        </div>
      </section>

      <section className="wrap prices-v2 reveal">
        <div className="prices-v2-head">
          <div>
            <span className="section-kicker dark">Full rate card</span>
            <h2>Compare all durations</h2>
          </div>
          <p>Longer plans unlock the lowest monthly rate. Click any plan to lock it in.</p>
        </div>

        <div className="rate-card" role="region" aria-label="Membership prices" tabIndex="0">
          <table>
            <thead>
              <tr>
                <th scope="col">Duration</th>
                {tiers.map((t) => <th scope="col" key={t}>{t}</th>)}
                <th scope="col" className="rate-act-h">Action</th>
              </tr>
            </thead>
            <tbody>
              {months.map((m) => {
                const best = m === 12
                return (
                  <tr key={m} className={best ? 'is-best' : ''}>
                    <th scope="row">
                      <span className="rate-dur">{span(m)}</span>
                      {best && <span className="rate-best-pill">Best value</span>}
                    </th>
                    {tiers.map((t) => {
                      const p = gym.find((x) => x.tier === t && x.months === m)
                      const oneMo = gym.find((x) => x.tier === t && x.months === 1)
                      const savePct = p && oneMo && m > 1 ? Math.round(((oneMo.price * m - p.price) / (oneMo.price * m)) * 100) : 0
                      return (
                        <td key={t}>
                          {p ? (
                            <div className="rate-cell">
                              <strong>{rupees(p.price)}</strong>
                              {m > 1 && <small>{rupees(Math.round(p.price / m))}/mo{savePct > 0 ? ` · ${savePct}% off` : ''}</small>}
                            </div>
                          ) : 'Ask us'}
                        </td>
                      )
                    })}
                    <td className="rate-act">
                      <Link to="/contact#enquiry" state={{ interest: `${tiers[0]} membership, ${span(m)}` }}>
                        Select →
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="mem-perks">
          {PERKS.map(([title, sub]) => (
            <div key={title} className="mem-perk">
              <span className="perk-check" aria-hidden="true">✓</span>
              <div><strong>{title}</strong><small>{sub}</small></div>
            </div>
          ))}
        </div>

        <div className="pt-upsell">
          <div>
            <span className="section-kicker light">Level up</span>
            <h3>Want one-to-one personal training?</h3>
            <p>Get a dedicated coach, custom Indian diet plan, and fixed monthly sessions starting at ₹7,000.</p>
          </div>
          <Link className="btn btn-sheen" to="/personal-training">Explore PT packages →</Link>
        </div>
      </section>

      <BmiCalculator />
      <FaqSection />
      <Visit />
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
    <Head kicker="Our story" title="A neighbourhood gym in Orlem">Power Zone Gym has been helping Malad West get stronger for more than five years.</Head>
    <section className="about reveal">
      <img src={asset('/img/owner.webp')} alt="Raj, owner of Power Zone Gym" width="1291" height="864" />
      <div>
        <span className="section-kicker light">Founder</span>
        <h2>Run by Raj</h2>
        <p>Raj owns Power Zone Gym. The idea is simple: solid equipment, trainers who know their work, and fair prices people in the neighbourhood can actually stick with.</p>
        <h2>What we care about</h2>
        <p>Personal attention for every member, a clean and well-kept floor, and a gym where people know each other by name.</p>
        <Link className="btn" to="/contact#enquiry">Book a trial</Link>
      </div>
    </section>
    <TrainerRow><h2>Your trainers</h2></TrainerRow>
    <FaqSection />
    <Visit />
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
