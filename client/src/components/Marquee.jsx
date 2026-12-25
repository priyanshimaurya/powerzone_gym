const ITEMS = [
  'Newly Renovated',
  '3,000 Sq. Ft. Fitness Center',
  'Open 24/7',
  'High Rocks',
  'Strength Training',
  'Zumba Classes',
  'CrossFit Circuits',
  'Kick Boxing',
  'Yoga & Mobility',
  'Personal Training',
  'Steam & Shower',
  'Orlem, Malad West',
]

export default function Marquee() {
  return (
    <div className="marquee" aria-hidden="true">
      <div className="marquee-track">
        {[...ITEMS, ...ITEMS].map((item, i) => (
          <span key={i} className="marquee-item">
            {item}
            <i className="marquee-dot" />
          </span>
        ))}
      </div>
    </div>
  )
}
