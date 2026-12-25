import { reveal } from './motion'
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

    try {
      localStorage.setItem('cs-theme', theme)
    } catch {
      /* Use the active tab when storage is restricted. */
    }
    reveal(() => {
      root.dataset.theme = theme
    }, 'theme')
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
          onClick={() => {
            if (value !== mode) choose(mode)
          }}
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
    /full[ -]?stack|software (develop|engineer)/i,
    /frontend|front.end|design/i,
    /back.end|backend|api/i,
    /platform|cloud|infra/i,
    /data/i,
    /mobile|android|ios/i,
  ].findIndex((rx) => rx.test(title))
  const key = i < 0 ? [...title].reduce((sum, x) => (sum * 31 + x.charCodeAt(0)) % 6, 0) : i
  return 'tone' + key
}
export function Illustration() {
  return <span className="artwork" aria-hidden="true" />
}
export function Ring({ value, max, size = 23 }: { value: number; max: number; size?: number }) {
  const pct = Math.max(0, Math.min(100, (100 * value) / (max || 1)))
  return (
    <svg
      className="ring"
      style={{ width: size, height: size }}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.8" stroke="var(--line)" strokeWidth="2.9" />
      {!!pct && (
        <circle
          cx="12"
          cy="12"
          r="9.8"
          pathLength="100"
          strokeDasharray={pct + ' 100'}
          strokeLinecap="round"
          stroke="currentColor"
          strokeWidth="2.9"
        />
      )}
    </svg>
  )
}
export function Spinner() {
  return (
    <span className="spinner" aria-hidden="true">
      <svg viewBox="-64 -56 128 112" fill="currentColor">
        <path
          className="arm"
          d="M-2-44H-36Q-50-44-50-30V30Q-50 44-36 44H-26L-21 26H-29Q-32 26-32 23V-23Q-32-26-29-26H-7Z"
        />
        <g transform="rotate(180)">
          <path
            className="arm"
            d="M-2-44H-36Q-50-44-50-30V30Q-50 44-36 44H-26L-21 26H-29Q-32 26-32 23V-23Q-32-26-29-26H-7Z"
          />
        </g>
        <path className="slash" fill="#f35522" d="M5-44H20L-5 44H-20Z" />
      </svg>
    </span>
  )
}
