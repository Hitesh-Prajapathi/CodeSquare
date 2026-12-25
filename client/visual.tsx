import { Sun, Moon } from 'lucide-react'
import { useEffect, useState } from 'react'

export function ThemeSwitch() {
  const [value, set] = useState(document.documentElement.dataset.theme)
  useEffect(() => {
    const root = document.documentElement
    const observer = new MutationObserver(() => set(root.dataset.theme))
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  function choose(theme: string) {
    const root = document.documentElement
    root.dataset.theme = theme
    try {
      localStorage.setItem('cs-theme', theme)
    } catch {
      /* Use the active tab when storage is restricted. */
    }
  }
  return (
    <div className="segment themes" role="group" aria-label="Appearance">
      {(['light', 'dark'] as const).map((mode) => (
        <button
          type="button"
          key={mode}
          title={'Use ' + mode + ' mode'}
          aria-label={'Use ' + mode + ' mode'}
          aria-pressed={value === mode}
          onClick={() => choose(mode)}
        >
          {mode === 'light' ? <Sun /> : <Moon />}
        </button>
      ))}
    </div>
  )
}

// Derive a stable illustration from the title, even after reordering or filtering.
export function cover(title: string) {
  const i = [
    /full[ -]?stack|software develop/i,
    /frontend|front.end|design/i,
    /back.end|backend|api/i,
    /data/i,
    /platform|cloud|infra/i,
    /mobile|android|ios/i,
  ].findIndex((rx) => rx.test(title))
  const key = i < 0 ? [...title].reduce((sum, x) => (sum * 31 + x.charCodeAt(0)) % 6, 0) : i
  return 'tone' + key
}
export function Illustration() {
  return (
    <span className="artwork" aria-hidden="true">
      <svg
        className="rings"
        width="345"
        height="142"
        viewBox="0 0 345 142"
        fill="none"
        stroke="currentColor"
      >
        {[46, 61, 82, 108, 141, 183].map((r) => (
          <rect
            key={r}
            x={-r + 61}
            y={-r + 54}
            width={r * 2}
            height={r * 2}
            rx="14"
            transform="translate(61 54) scale(1 .54) rotate(45) translate(-61 -54)"
          />
        ))}
      </svg>
      <span className="sculpt" />
    </span>
  )
}
export function GlassFilter() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0 }}
      aria-hidden="true"
    >
      <defs>
        <filter id="glass" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 -1.50 -1.50 -1.50 0 4.05"
          />
        </filter>
      </defs>
    </svg>
  )
}
