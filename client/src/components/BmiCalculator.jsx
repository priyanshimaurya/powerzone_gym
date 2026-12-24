import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSpotlight } from '../hooks.js'

const GOALS = [
  { id: 'cut', label: 'Fat loss', delta: -450, protein: 2.0, fatPct: 0.25, plan: 'Gold membership, 6 months', tip: 'Pair strength training 4×/week with cardio & Kick Boxing.' },
  { id: 'maintain', label: 'Stay fit', delta: 0, protein: 1.6, fatPct: 0.28, plan: 'Silver membership, 6 months', tip: 'Balanced mix of weights, cardio and yoga keeps energy high.' },
  { id: 'bulk', label: 'Build muscle', delta: 350, protein: 2.1, fatPct: 0.24, plan: 'Gold personal training', tip: 'Progressive barbell lifting with structured protein intake.' },
]

const ACTIVITIES = [
  { id: 1.2, label: 'Desk job / light' },
  { id: 1.375, label: '1–3 workouts/wk' },
  { id: 1.55, label: '3–5 workouts/wk' },
  { id: 1.725, label: '6+ workouts/wk' },
]

export default function BmiCalculator() {
  const [gender, setGender] = useState('male')
  const [age, setAge] = useState(26)
  const [height, setHeight] = useState(172)
  const [weight, setWeight] = useState(74)
  const [activity, setActivity] = useState(1.375)
  const [goalId, setGoalId] = useState('cut')
  const spotRef = useSpotlight()

  const result = useMemo(() => {
    const hm = height / 100
    const bmi = weight / (hm * hm)
    let category = 'Healthy'
    let tone = 'good'
    if (bmi < 18.5) { category = 'Underweight'; tone = 'warn' }
    else if (bmi >= 25 && bmi < 30) { category = 'Overweight'; tone = 'warn' }
    else if (bmi >= 30) { category = 'High BMI'; tone = 'alert' }

    const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161)
    const tdee = bmr * activity
    const goal = GOALS.find((g) => g.id === goalId) || GOALS[0]
    const targetCalories = Math.max(1200, Math.round((tdee + goal.delta) / 10) * 10)
    const protein = Math.round(weight * goal.protein)
    const fats = Math.round((targetCalories * goal.fatPct) / 9)
    const carbs = Math.max(50, Math.round((targetCalories - protein * 4 - fats * 9) / 4))
    const totalMacroCal = protein * 4 + carbs * 4 + fats * 9
    const pPct = Math.round(((protein * 4) / totalMacroCal) * 100)
    const cPct = Math.round(((carbs * 4) / totalMacroCal) * 100)
    const fPct = Math.max(0, 100 - pPct - cPct)
    const water = (weight * 0.035 + (activity > 1.4 ? 0.5 : 0)).toFixed(1)
    const markerPct = Math.max(0, Math.min(100, ((bmi - 15) / 25) * 100))

    return { bmi: bmi.toFixed(1), category, tone, tdee: Math.round(tdee), targetCalories, protein, carbs, fats, pPct, cPct, fPct, water, markerPct, goal }
  }, [gender, age, height, weight, activity, goalId])

  return (
    <section className="calc-section reveal" ref={spotRef}>
      <div className="spotlight-layer" aria-hidden="true" />
      <div className="wrap calc-inner">
        <div className="section-kicker light">Interactive tool</div>
        <div className="calc-head">
          <h2>Know your numbers</h2>
          <p>Slide to set your body stats and get instant BMI, daily calories, macro targets, and hydration guidance.</p>
        </div>

        <div className="calc-grid">
          <div className="calc-inputs">
            <div className="calc-row">
              <div className="seg" role="group" aria-label="Gender">
                <button type="button" aria-pressed={gender === 'male'} onClick={() => setGender('male')}>Male</button>
                <button type="button" aria-pressed={gender === 'female'} onClick={() => setGender('female')}>Female</button>
              </div>
              <div className="seg" role="group" aria-label="Fitness goal">
                {GOALS.map((g) => (
                  <button type="button" key={g.id} aria-pressed={goalId === g.id} onClick={() => setGoalId(g.id)}>{g.label}</button>
                ))}
              </div>
            </div>

            <label className="slider-field">
              <span>Height <strong>{height} cm</strong></span>
              <input type="range" min="140" max="210" value={height} onChange={(e) => setHeight(Number(e.target.value))} />
            </label>

            <label className="slider-field">
              <span>Weight <strong>{weight} kg</strong></span>
              <input type="range" min="35" max="150" value={weight} onChange={(e) => setWeight(Number(e.target.value))} />
            </label>

            <label className="slider-field">
              <span>Age <strong>{age} yrs</strong></span>
              <input type="range" min="16" max="75" value={age} onChange={(e) => setAge(Number(e.target.value))} />
            </label>

            <div className="calc-activity">
              <span className="field-label">Weekly activity</span>
              <div className="chip-grid">
                {ACTIVITIES.map((a) => (
                  <button type="button" key={a.id} className="mini-chip" aria-pressed={activity === a.id} onClick={() => setActivity(a.id)}>
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="calc-output" aria-live="polite">
            <div className="bmi-top">
              <div>
                <small>Your BMI</small>
                <p className="bmi-val">{result.bmi}</p>
              </div>
              <span className={`pill-badge ${result.tone}`}>{result.category}</span>
            </div>

            <div className="bmi-gauge" aria-hidden="true">
              <div className="bmi-track">
                <i className="g-under" />
                <i className="g-fit" />
                <i className="g-over" />
                <i className="g-high" />
                <span className="bmi-pin" style={{ left: `${result.markerPct}%` }} />
              </div>
              <div className="bmi-labels"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span></div>
            </div>

            <div className="calc-metrics">
              <div><small>Daily target</small><strong>{result.targetCalories.toLocaleString('en-IN')} kcal</strong></div>
              <div><small>Water goal</small><strong>{result.water} L/day</strong></div>
              <div><small>Maintenance</small><strong>{result.tdee.toLocaleString('en-IN')} kcal</strong></div>
            </div>

            <div className="macro-box">
              <div className="macro-bar" aria-label="Daily macronutrient split">
                <i className="m-pro" style={{ width: `${result.pPct}%` }} />
                <i className="m-carb" style={{ width: `${result.cPct}%` }} />
                <i className="m-fat" style={{ width: `${result.fPct}%` }} />
              </div>
              <div className="macro-legend">
                <span><b className="m-pro" /> Protein <strong>{result.protein}g</strong></span>
                <span><b className="m-carb" /> Carbs <strong>{result.carbs}g</strong></span>
                <span><b className="m-fat" /> Fats <strong>{result.fats}g</strong></span>
              </div>
            </div>

            <div className="calc-rec">
              <small>Recommended for {result.goal.label.toLowerCase()}</small>
              <strong>{result.goal.plan}</strong>
              <p>{result.goal.tip}</p>
              <Link className="btn btn-sheen" to="/contact#enquiry" state={{ interest: `${result.goal.plan} (${result.goal.label})` }}>
                Book trial for this goal →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
