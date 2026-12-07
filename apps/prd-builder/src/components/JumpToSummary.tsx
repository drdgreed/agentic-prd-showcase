// A button for long pages (B60): when the end of the page, where its summary sits, is out of sight below, it offers one
// jump there. Place it at the end of the page's content; it marks that spot and scrolls to it. It shows only while the
// end is below the window, so a short page never has it, and the page scrolls without animation when motion is reduced.
import { useEffect, useRef, useState } from 'react'
import { ChevronsDown } from 'lucide-react'

const reduced = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function JumpToSummary({ id, label = 'Jump to the summary' }: { id: string; label?: string }) {
  const end = useRef<HTMLDivElement>(null)
  const [below, setBelow] = useState(false)
  useEffect(() => {
    const check = () => {
      const top = end.current?.getBoundingClientRect().top
      setBelow(top !== undefined && top > window.innerHeight + 40)
    }
    check()
    window.addEventListener('scroll', check, true)  // captured, so a scrolling panel counts too
    window.addEventListener('resize', check)
    const watch = typeof ResizeObserver === 'function' ? new ResizeObserver(check) : undefined
    watch?.observe(document.body)
    return () => { window.removeEventListener('scroll', check, true); window.removeEventListener('resize', check); watch?.disconnect() }
  }, [])
  const go = () => {
    const el = end.current
    el?.scrollIntoView?.({ behavior: reduced() ? 'auto' : 'smooth', block: 'end' })
    el?.focus({ preventScroll: true })
  }
  return (
    <>
      <div ref={end} id={id} tabIndex={-1} aria-hidden="false" className="h-px outline-none" />
      {below && (
        <button type="button" data-jump-to-summary onClick={go}
          className="fixed bottom-6 right-6 z-40 inline-flex min-h-11 items-center gap-2 rounded-control border border-anchor bg-white px-4 text-ui font-bold text-anchor shadow-md hover:bg-surface-info">
          <ChevronsDown aria-hidden size={18} />{label}
        </button>
      )}
    </>
  )
}
