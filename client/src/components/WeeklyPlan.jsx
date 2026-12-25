import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSpotlight } from '../hooks.js'

const JOURNEY = [
  {
    step: '01',
    phase: 'Day 1',
    title: 'Walk in & get assessed',
    desc: 'Tour the gym floor, meet our trainers, discuss your goals and injuries, and get a baseline fitness plan tailored to your schedule.',
    tags: ['Free gym tour', 'Form check', 'Goal mapping'],
  },
  {
    step: '02',
    phase: 'Week 4',
    title: 'Build rhythm & stamina',
    desc: 'Your lifts feel smoother, energy stays higher through the day, and group classes like Zumba or Kick Boxing keep training genuinely fun.',
    tags: ['Strength gains', 'Consistent routine', 'Better energy'],
  },
  {
    step: '03',
    phase: 'Month 3+',
    title: 'Real, lasting results',
    desc: 'Visible body composition changes, stronger core & posture, and a supportive Orlem gym community that keeps you showing up.',
    tags: ['Body recomposition', 'Peak confidence', 'Diet habits'],
  },
]

const PLANS = {
  'Fat loss': {
    burn: '2,800–3,400 kcal/wk',
    focus: 'Metabolic circuits, cardio & high-protein diet',
    days: [
      ['Mon', 'Strength', 'Upper body + 20m incline walk', '55 min'],
      ['Tue', 'Kick Boxing', 'Pads, footwork & core burn', '50 min'],
      ['Wed', 'Lower Body', 'Squats, lunges & glutes', '55 min'],
      ['Thu', 'Zumba', 'High-energy dance cardio', '45 min'],
      ['Fri', 'High Rocks', 'Functional circuits & HIIT burn', '45 min'],
      ['Sat', 'Cardio + Core', 'Cycling intervals & abs', '40 min'],
      ['Sun', 'Recovery', 'Yoga flow or rest day', '30 min'],
    ],
  },
  'Build muscle': {
    burn: '2,100–2,600 kcal/wk',
    focus: 'Progressive barbell overload & hypertrophy',
    days: [
      ['Mon', 'Push', 'Chest, shoulders & triceps', '65 min'],
      ['Tue', 'Pull', 'Back, rear delts & biceps', '65 min'],
      ['Wed', 'Legs', 'Squats, RDLs & calves', '70 min'],
      ['Thu', 'Recovery', 'Yoga mobility & stretching', '35 min'],
      ['Fri', 'Upper Body', 'Compound lifts & arms', '65 min'],
      ['Sat', 'Lower + Core', 'Deadlifts, lunges & abs', '60 min'],
      ['Sun', 'Rest', 'Sleep, protein & recovery', 'Rest'],
    ],
  },
  'Beginner': {
    burn: '1,600–2,000 kcal/wk',
    focus: 'Safe machine & dumbbell form + confidence',
    days: [
      ['Mon', 'Full Body A', 'Trainer-guided machines', '45 min'],
      ['Tue', 'Cardio', 'Steady treadmill or cycle', '30 min'],
      ['Wed', 'Full Body B', 'Dumbbells & core basics', '45 min'],
      ['Thu', 'Zumba / Yoga', 'Fun movement & flexibility', '45 min'],
      ['Fri', 'Full Body C', 'Light compound strength', '45 min'],
      ['Sat', 'Walk + Stretch', 'Active recovery & steam', '30 min'],
      ['Sun', 'Rest', 'Recharge for the week', 'Rest'],
    ],
  },
}

export default function WeeklyPlan() {
  const [stepIdx, setStepIdx] = useState(0)
  const [goal, setGoal] = useState('Fat loss')
  const spotRef = useSpotlight()
  const activeStep = JOURNEY[stepIdx]
  const plan = PLANS[goal]

  return (
    <section className="journey-section reveal" ref={spotRef}>
      <div className="spotlight-layer" aria-hidden="true" />
      <div className="wrap journey-inner">
        <div className="section-bar">
          <div>
            <span className="section-kicker light">Your fitness roadmap</span>
            <h2>From first visit to results</h2>
          </div>
          <p className="section-sub light-sub">Click a milestone to see how members progress at Power Zone Gym.</p>
        </div>

        <div className="timeline-steps" role="tablist" aria-label="Transformation milestones">
          <div className="timeline-line" aria-hidden="true">
            <i style={{ width: `${(stepIdx / (JOURNEY.length - 1)) * 100}%` }} />
          </div>
          {JOURNEY.map((item, i) => (
            <button
              key={item.step}
              type="button"
              role="tab"
              aria-selected={i === stepIdx}
              className={`timeline-node ${i <= stepIdx ? 'done' : ''} ${i === stepIdx ? 'active' : ''}`}
              onClick={() => setStepIdx(i)}
            >
              <span className="node-num">{item.step}</span>
              <span className="node-phase">{item.phase}</span>
            </button>
          ))}
        </div>

        <div className="journey-panel" key={activeStep.step} role="tabpanel">
          <div>
            <span className="phase-pill">{activeStep.phase}</span>
            <h3>{activeStep.title}</h3>
            <p>{activeStep.desc}</p>
            <div className="tag-row">
              {activeStep.tags.map((t) => <span key={t} className="dark-tag">{t}</span>)}
            </div>
          </div>
          <Link className="btn" to="/contact#enquiry" state={{ interest: `Starting my ${activeStep.phase} trial` }}>
            Start Day 1 free trial →
          </Link>
        </div>

        <div className="planner-box">
          <div className="planner-head">
            <div>
              <span className="section-kicker light">Interactive weekly planner</span>
              <h3>Sample 7-day Power Zone routine</h3>
              <p>{plan.focus} · Est. <strong>{plan.burn}</strong></p>
            </div>
            <div className="seg" role="group" aria-label="Choose routine goal">
              {Object.keys(PLANS).map((g) => (
                <button type="button" key={g} aria-pressed={goal === g} onClick={() => setGoal(g)}>{g}</button>
              ))}
            </div>
          </div>

          <div className="week-grid" key={goal}>
            {plan.days.map(([day, type, desc, time], idx) => (
              <div key={day} className="day-card" style={{ animationDelay: `${idx * 45}ms` }}>
                <div className="day-top">
                  <strong>{day}</strong>
                  <span>{time}</span>
                </div>
                <p className="day-type">{type}</p>
                <p className="day-desc">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
