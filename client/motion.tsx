import { useLayoutEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Routes, useLocation } from 'react-router-dom'

let origin = { x: 0, y: 0, time: -Infinity }
document.addEventListener(
  'click',
  (e) => {
    const box = (e.target as Element).closest('a,button')?.getBoundingClientRect()
    origin = e.detail
      ? { x: e.clientX, y: e.clientY, time: performance.now() }
      : {
          x: box ? box.left + box.width / 2 : innerWidth / 2,
          y: box ? box.top + box.height / 2 : innerHeight / 2,
          time: performance.now(),
        }
  },
  true,
)

// Keep the outgoing snapshot for fast fetches. A slow request can still paint its loader.
function contentReady() {
  const waiting = () => document.querySelector('[data-page-loading]')
  if (!waiting()) return
  return new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      if (!waiting()) finish()
    })
    const timer = window.setTimeout(finish, 240)
    function finish() {
      clearTimeout(timer)
      observer.disconnect()
      resolve()
    }
    observer.observe(document.body, { childList: true, subtree: true })
  })
}
export function reveal(change: () => void, kind: 'page' | 'theme' = 'page') {
  const root = document.documentElement
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    change()
    return
  }
  const { x, y } =
    !document.querySelector('.signing') && performance.now() - origin.time < 3200
      ? origin
      : { x: innerWidth / 2, y: innerHeight / 2 }
  root.style.setProperty('--x', x + 'px')
  root.style.setProperty('--y', y + 'px')
  root.style.setProperty(
    '--r',
    Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4 + 'px',
  )
  root.dataset.wipe = kind
  const transition = document.startViewTransition(() => {
    flushSync(change)
    return contentReady()
  })
  transition.ready.catch(() => {
    /* Navigation can supersede a running transition. */
  })
}

// Search, filters and paging stay in place. Only real route changes use the full reveal.
export function Screens({ children }: { children: ReactNode }) {
  const next = useLocation()
  const [screen, set] = useState(next)
  useLayoutEffect(() => {
    if (screen.pathname === next.pathname) {
      set(next)
      return
    }
    let valid = true
    reveal(() => {
      if (valid) {
        set(next)
        window.scrollTo(0, 0)
      }
    })
    return () => {
      valid = false
    }
  }, [next])
  return <Routes location={screen}>{children}</Routes>
}
