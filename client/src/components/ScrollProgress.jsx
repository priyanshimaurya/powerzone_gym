import { useEffect, useRef } from 'react'

/** Fixed top scroll progress bar using native CSS scroll-timeline with scroll-listener fallback. */
export default function ScrollProgress() {
  const ref = useRef(null)
  useEffect(() => {
    if (CSS.supports('animation-timeline', 'scroll()')) return
    if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    const el = ref.current
    if (!el) return
    const onScroll = () => {
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const pct = Math.max(0, Math.min(1, window.scrollY / scrollable))
      el.style.transform = `scaleX(${pct})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return <div ref={ref} className="scroll-progress" aria-hidden="true" />
}
