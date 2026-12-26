import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Visit } from '../components/Sections.jsx'
import { asset } from '../lib.js'

const PHOTOS = [
  { src: '/img/gallery/gym-01.jpg', cat: 'Spaces', alt: 'Power Zone Gym storefront lit up at night with front parking' },
  { src: '/img/gallery/gym-07.jpg', cat: 'Strength', alt: 'Heavy dumbbell rack with backlit mirror wall' },
  { src: '/img/gallery/gym-16.jpg', cat: 'CrossFit', alt: 'CrossFit zone with punching bag, boxing gloves, and benches' },
  { src: '/img/gallery/gym-04.jpg', cat: 'Cardio & Floor', alt: 'Cardio zone with Aerofit treadmills and cross trainers' },
  { src: '/img/gallery/gym-12.jpg', cat: 'Strength', alt: 'Adjustable benches, cable crossover, and dumbbell area' },
  { src: '/img/gallery/gym-14.jpg', cat: 'Cardio & Floor', alt: 'Main gym floor overlooking treadmills and strength stations' },
  { src: '/img/gallery/gym-06.jpg', cat: 'Strength', alt: 'Smith machine with incline bench and bumper plates' },
  { src: '/img/gallery/gym-15.jpg', cat: 'CrossFit', alt: 'Power rack looking into the CrossFit and turf zone' },
  { src: '/img/gallery/gym-11.jpg', cat: 'Strength', alt: 'Dumbbell racks, pulley machine, and lit brick wall mirror' },
  { src: '/img/gallery/gym-19.jpg', cat: 'CrossFit', alt: 'Plyo boxes and turf functional area facing cardio floor' },
  { src: '/img/gallery/gym-05.jpg', cat: 'Strength', alt: 'Assisted pull-up and dip station on the gym floor' },
  { src: '/img/gallery/gym-21.jpg', cat: 'Cardio & Floor', alt: 'Ellipticals and treadmills under blue LED ceiling lights' },
  { src: '/img/gallery/gym-18.jpg', cat: 'Strength', alt: 'Leg extension and leg curl machines by the mirror wall' },
  { src: '/img/gallery/gym-17.jpg', cat: 'Strength', alt: 'Cable tower, spin bike, and air bike corner' },
  { src: '/img/gallery/gym-08.jpg', cat: 'Strength', alt: 'Multi-angle benches and weight machines' },
  { src: '/img/gallery/gym-09.jpg', cat: 'Strength', alt: 'Lat pulldown station along the brick accent wall' },
  { src: '/img/gallery/gym-10.jpg', cat: 'Strength', alt: 'Smith machine and benches viewed across the main floor' },
  { src: '/img/gallery/gym-20.jpg', cat: 'Strength', alt: 'Strength training corner with leg machines and cables' },
  { src: '/img/gallery/gym-13.jpg', cat: 'CrossFit', alt: 'Functional training rack with stability ball and accessories' },
  { src: '/img/gallery/gym-03.jpg', cat: 'Spaces', alt: 'Motivational staircase entrance inside Power Zone Gym' },
  { src: '/img/gallery/gym-02.jpg', cat: 'Spaces', alt: 'Lounge seating area with Power Zone wall emblem' },
  { src: '/img/gallery/gym-22.jpg', cat: 'Spaces', alt: 'Steam and shower room entrance doors' },
  { src: '/img/gallery/gym-23.jpg', cat: 'Expansion', alt: 'Renovation and expansion work in progress' },
  { src: '/img/gallery/gym-24.jpg', cat: 'Expansion', alt: 'Expanded floor area under renovation' },
  { src: '/img/gallery/gym-25.jpg', cat: 'Expansion', alt: 'Upcoming Power Zone Gym space during renovation' },
]

const CATEGORIES = ['All', 'Strength', 'Cardio & Floor', 'CrossFit', 'Spaces', 'Expansion']

export default function Gallery() {
  const [cat, setCat] = useState('All')
  const [activeIndex, setActiveIndex] = useState(null)
  const dialogRef = useRef(null)

  const items = useMemo(
    () => (cat === 'All' ? PHOTOS : PHOTOS.filter((p) => p.cat === cat)),
    [cat],
  )

  const activePhoto = activeIndex !== null ? items[activeIndex] : null

  const openPhoto = (idx) => {
    setActiveIndex(idx)
  }

  const closeLightbox = useCallback(() => {
    const dialog = dialogRef.current
    if (dialog?.open) dialog.close()
    setActiveIndex(null)
  }, [])

  const stepPhoto = useCallback((delta) => {
    setActiveIndex((prev) => {
      if (prev === null || items.length === 0) return prev
      return (prev + delta + items.length) % items.length
    })
  }, [items.length])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || activeIndex === null) return
    if (!dialog.open) dialog.showModal()

    // Fallback light-dismiss for browsers without HTMLDialogElement.prototype.closedBy
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect()
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      }
      let pressedOutside = false
      const onDown = (e) => { pressedOutside = outside(e) }
      const onUp = (e) => { if (pressedOutside && outside(e)) dialog.close() }
      dialog.addEventListener('pointerdown', onDown)
      dialog.addEventListener('pointerup', onUp)
      return () => {
        dialog.removeEventListener('pointerdown', onDown)
        dialog.removeEventListener('pointerup', onUp)
      }
    }
  }, [activeIndex])

  useEffect(() => {
    if (activeIndex === null) return
    const onKey = (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepPhoto(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepPhoto(-1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeIndex, stepPhoto])

  return (
    <>
      <div className="head gallery-head">
        <div className="wrap">
          <span className="section-kicker dark">Inside Power Zone</span>
          <h1>Gym gallery</h1>
          <p>Take a look around our floor, equipment, cardio zone, CrossFit area, and upcoming expansion in Orlem, Malad West.</p>
        </div>
      </div>

      <section className="gallery-section">
        <div className="wrap">
          <div className="gallery-toolbar">
            <div className="chips" role="group" aria-label="Filter gallery photos">
              {CATEGORIES.map((c) => {
                const count = c === 'All' ? PHOTOS.length : PHOTOS.filter((p) => p.cat === c).length
                return (
                  <button
                    type="button"
                    key={c}
                    aria-pressed={cat === c}
                    onClick={() => {
                      setCat(c)
                      setActiveIndex(null)
                    }}
                  >
                    {c} <span className="gl-chip-count">{count}</span>
                  </button>
                )
              })}
            </div>
            <p className="gallery-count">
              Showing {items.length} photo{items.length === 1 ? '' : 's'}
            </p>
          </div>

          <ul className="gallery-grid">
            {items.map((photo, idx) => (
              <li key={photo.src} className="gallery-item">
                <button
                  type="button"
                  className="gallery-card"
                  onClick={() => openPhoto(idx)}
                  aria-label={`View photo ${idx + 1}: ${photo.alt}`}
                >
                  <img
                    src={asset(photo.src)}
                    alt={photo.alt}
                    width="960"
                    height="1280"
                    fetchPriority={idx === 0 ? 'high' : undefined}
                    loading={idx >= 4 ? 'lazy' : undefined}
                    decoding={idx === 0 ? 'sync' : 'async'}
                  />
                  <span className="gallery-card-meta">
                    <span className="gallery-card-cat">{photo.cat}</span>
                    <span className="gallery-card-cap">{photo.alt}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        className="gl-lightbox"
        aria-label={activePhoto ? activePhoto.alt : 'Photo viewer'}
        onClose={() => setActiveIndex(null)}
        {...({ closedby: 'any' })}
      >
        {activePhoto && (
          <div className="gl-lb-shell">
            <div className="gl-lb-bar">
              <div className="gl-lb-status">
                <span className="gl-lb-count">{activeIndex + 1} / {items.length}</span>
                <span className="gl-lb-cat">{activePhoto.cat}</span>
              </div>
              <button
                type="button"
                className="gl-lb-close"
                onClick={closeLightbox}
                aria-label="Close photo viewer"
                autoFocus
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="gl-lb-stage">
              <button
                type="button"
                className="gl-lb-nav gl-lb-prev"
                onClick={() => stepPhoto(-1)}
                aria-label="Previous photo"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <figure className="gl-lb-figure">
                <img
                  src={asset(activePhoto.src)}
                  alt={activePhoto.alt}
                  width="960"
                  height="1280"
                />
                <figcaption>{activePhoto.alt}</figcaption>
              </figure>

              <button
                type="button"
                className="gl-lb-nav gl-lb-next"
                onClick={() => stepPhoto(1)}
                aria-label="Next photo"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </dialog>

      <Visit />
    </>
  )
}
