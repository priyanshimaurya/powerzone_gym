const ITEMS = [
  'Open 24/7',
  'Free Parking',
  'Newly Renovated',
  '3,000 Sq. Ft. Fitness Center',
  'HYROX',
  'Strength Training',
  'Steam & Shower',
  'Secure Lockers',
  'CCTV Security',
  'Zumba Classes',
  'CrossFit Circuits',
  'Kick Boxing',
  'Yoga & Mobility',
  'Personal Training',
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
