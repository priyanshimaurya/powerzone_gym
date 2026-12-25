import { useState } from 'react'
import { Link } from 'react-router-dom'
import { rupees } from '../lib.js'
import { useSite } from '../site.jsx'

// Plates on each side, innermost first: the longer the plan, the heavier the bar.
const LOAD = { 1: ['s'], 3: ['m', 's'], 6: ['l', 'm', 's'], 12: ['xl', 'l', 'm', 's'] }
const load = (m) => LOAD[m] || (m > 12 ? LOAD[12] : m > 6 ? LOAD[6] : m > 3 ? LOAD[3] : LOAD[1])
const span = (m) => (m === 1 ? '1 month' : `${m} months`)

export default function Barbell({ showCompare = true }) {
  const plans = useSite().plans.filter((p) => p.kind === 'gym')
  const tiers = [...new Set(plans.map((p) => p.tier))]
  const [tier, setTier] = useState(tiers[0])
  const [months, setMonths] = useState(12)
  const [compare, setCompare] = useState(false)

  if (!plans.length) return null
  const t = tiers.includes(tier) ? tier : tiers[0]
  const list = plans.filter((p) => p.tier === t).sort((a, b) => a.months - b.months)
  const plan = list.find((p) => p.months === months) || list.at(-1)
  const monthly = list.find((p) => p.months === 1)
  const perMonth = Math.round(plan.price / plan.months)
  const saving = monthly ? monthly.price * plan.months - plan.price : 0
  const savingPct = monthly && saving > 0 ? Math.round((saving / (monthly.price * plan.months)) * 100) : 0
  const side = load(plan.months)
  const allMonths = [...new Set(plans.map((p) => p.months))].sort((a, b) => a - b)

  return (
    <div className="barbell">
      <div className="barbell-top">
        <div className="picks">
          <fieldset><legend>Tier</legend>
            {tiers.map((x) => (
              <label key={x}>
                <input type="radio" name="tier" checked={x === t} onChange={() => setTier(x)} />
                <span>{x}</span>
              </label>
            ))}
          </fieldset>
          <fieldset><legend>Duration</legend>
            {list.map((p) => (
              <label key={p.months}>
                <input type="radio" name="months" checked={p === plan} onChange={() => setMonths(p.months)} />
                <span>
                  <em className="dur-long">{span(p.months)}</em>
                  <em className="dur-short">{p.months} mo</em>
                  {p.months === 12 && <em className="mini-tag">Best</em>}
                </span>
              </label>
            ))}
          </fieldset>
        </div>
        {showCompare && tiers.length > 1 && (
          <button type="button" className="compare-toggle" aria-pressed={compare} onClick={() => setCompare(!compare)}>
            {compare ? 'Hide comparison' : 'Compare all tiers'}
          </button>
        )}
      </div>

      {!compare ? (
        <>
          <div className="bar" aria-hidden="true">
            <i className="sleeve" />
            <div className="plates left">{side.map((p) => <b key={`${t}-${plan.months}-${p}`} className={p} />)}</div>
            <i className="shaft" />
            <div className="plates">{side.map((p) => <b key={`${t}-${plan.months}-${p}`} className={p} />)}</div>
            <i className="sleeve" />
          </div>
          <div className="lift" aria-live="polite">
            <div className="lift-price">
              <p className="price">{rupees(plan.price)}</p>
              {savingPct > 0 && <span className="save-badge">Save {savingPct}% · {rupees(saving)} off</span>}
            </div>
            <div className="lift-meta">
              <strong>{t} membership · {span(plan.months)}</strong>
              <p>
                {plan.months > 1 ? `${rupees(perMonth)} / month` : 'Flexible single-month pass'}
                {plan.includes ? ` · ${plan.includes}` : ' · Full floor access, trainers on shift, lockers & free parking.'}
              </p>
            </div>
            <Link className="btn" to="/contact#enquiry" state={{ interest: `${t} membership, ${span(plan.months)}` }}>
              Lock in this plan
            </Link>
          </div>
          <div className="barbell-extras">
            <span>Also available:</span>
            <Link to="/contact#enquiry" state={{ interest: 'OPT (₹3,000)' }}>OPT — <strong>₹3,000</strong></Link>
            <Link to="/contact#enquiry" state={{ interest: '1 Day Pass (₹500)' }}>1-Day Pass — <strong>₹500</strong></Link>
          </div>
        </>
      ) : (
        <div className="compare-grid">
          {tiers.map((tierName) => {
            const tierPlans = plans.filter((p) => p.tier === tierName).sort((a, b) => a.months - b.months)
            const oneMo = tierPlans.find((p) => p.months === 1)
            return (
              <div key={tierName} className={`compare-card ${tierName === tiers[0] ? 'featured' : ''}`}>
                <div className="compare-head">
                  <h3>{tierName}</h3>
                  {tierName === tiers[0] && <span className="pill-badge good">Popular</span>}
                </div>
                <ul>
                  {allMonths.map((m) => {
                    const p = tierPlans.find((x) => x.months === m)
                    const save = p && oneMo && m > 1 ? oneMo.price * m - p.price : 0
                    return (
                      <li key={m}>
                        <span>{span(m)}</span>
                        <div>
                          <strong>{p ? rupees(p.price) : 'Ask us'}</strong>
                          {p && m > 1 && <small>{rupees(Math.round(p.price / m))}/mo{save > 0 ? ` · Save ${rupees(save)}` : ''}</small>}
                        </div>
                        {p && (
                          <Link to="/contact#enquiry" state={{ interest: `${tierName} membership, ${span(m)}` }} className="mini-link">
                            Choose
                          </Link>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
