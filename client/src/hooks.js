import { useEffect, useRef, useState } from 'react'

/** Observe elements entering the viewport for fallback reveal animations when scroll-driven CSS is unsupported. */
export function useReveal() {
  useEffect(() => {
    if (CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) return
    if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    const els = document.querySelectorAll('.reveal')
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view')
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.1 },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  })
}

/** Counts smoothly from 0 to target once the element scrolls into view. */
export function useCountUp(target, duration = 1200) {
  const ref = useRef(null)
  const [val, setVal] = useState(target)
  useEffect(() => {
    const el = ref.current
    if (!el || !matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      setVal(target)
      return
    }
    let started = false
    const observer = new IntersectionObserver((entries) => {
      if (started || !entries[0]?.isIntersecting) return
      started = true
      const start = performance.now()
      const step = (now) => {
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        setVal(Number.isInteger(target) ? Math.round(target * eased) : Number((target * eased).toFixed(1)))
        if (t < 1) requestAnimationFrame(step)
      }
      setVal(0)
      requestAnimationFrame(step)
      observer.disconnect()
    }, { threshold: 0.35 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [target, duration])
  return [ref, val]
}

/** Tracks whether the page has been scrolled past a threshold (for sticky header elevation). */
export function useScrolled(offset = 24) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > offset)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [offset])
  return scrolled
}

/** Tracks pointer position inside a container as CSS custom properties (--mx, --my) for spotlight hover effects. */
export function useSpotlight() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let rect = el.getBoundingClientRect()
    const ro = new ResizeObserver(() => { rect = el.getBoundingClientRect() })
    ro.observe(el)
    const onMove = (e) => {
      rect = el.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100
      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100
      el.style.setProperty('--mouse-x', `${x}%`)
      el.style.setProperty('--mouse-y', `${y}%`)
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      el.removeEventListener('pointermove', onMove)
      ro.disconnect()
    }
  }, [])
  return ref
}

/** Pointer-reactive subtle 3D tilt props for interactive cards. */
export function useTiltHandlers(maxDeg = 6) {
  const onPointerMove = (e) => {
    if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5
    el.style.setProperty('--rx', `${(-py * maxDeg).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${(px * maxDeg).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`)
  }
  const onPointerLeave = (e) => {
    const el = e.currentTarget
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  return { onPointerMove, onPointerLeave }
}
