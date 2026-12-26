import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect, lazy, Suspense } from 'react'
import { ArrowUpRight, Link2, Eye, EyeOff, Mail, LockKeyhole } from 'lucide-react'
import '@fontsource-variable/inter'
import './theme.css'
import './styles/login.css'
import './styles/refinements.css'
import { Screens } from './motion.jsx'
import { init, api, info, Logo, Top, Busy, Alert } from './ui.jsx'
import { Home, Queue } from './workspace.jsx'
import { ThemeSwitch, Spinner } from './visual.jsx'
const Builder = lazy(() => import('./builder.jsx').then((m) => ({ default: m.Builder })))
const Portal = lazy(() => import('./portal.jsx').then((m) => ({ default: m.Portal })))
const Reader = lazy(() => import('./reader.jsx').then((m) => ({ default: m.Reader })))
function Login() {
  const [visible, reveal] = useState(false)
  const [error, setError] = useState(''),
    [pending, setPending] = useState(false)
  const nav = useNavigate()
  return (
    <div className="login">
      <section className="splash tone0">
        <Logo />
        <div className="hero-art">
          <picture>
            <source
              media="(prefers-reduced-motion:reduce)"
              srcSet="/vectors/CodeSquare-Relief.svg"
            />
            <img fetchPriority="high" alt="" src="/vectors/CodeSquare-Motion.svg" />
          </picture>
        </div>
        <div className="intro">
          <h1>
            Review the code.
            <br />
            Keep the context.
          </h1>
          <p>Read the submitted version, leave notes and score each project in one place.</p>
        </div>
      </section>
      <main>
        <ThemeSwitch />
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault()
            const button = e.currentTarget.querySelector('.primary').getBoundingClientRect()
            document.documentElement.style.setProperty(
              '--launch-x',
              button.x + button.width / 2 + 'px',
            )
            document.documentElement.style.setProperty(
              '--launch-y',
              button.y + button.height / 2 + 'px',
            )
            const start = performance.now()
            setPending(true)
            try {
              await api('/session', 'POST', Object.fromEntries(new FormData(e.currentTarget)))
              if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
                // Play one complete branded cycle on sign-in before the page reveal.
                await new Promise((resolve) =>
                  setTimeout(resolve, Math.max(0, 1450 - (performance.now() - start))),
                )
                document.documentElement.style.setProperty('--launch-x', '50vw')
                document.documentElement.style.setProperty('--launch-y', '50vh')
              }
              nav('/assignments')
            } catch (e) {
              setError(e.message)
              setPending(false)
            }
          }}
        >
          <h1>Welcome back</h1>
          <p>Sign in to your review workspace.</p>
          <label>
            Email address
            <span className="with-icon">
              <Mail />
              <input
                placeholder="name@company.com"
                autoComplete="username"
                name="email"
                required
                type="email"
                defaultValue={info.demo ? 'demo@example.test' : ''}
              />
            </span>
          </label>
          <label htmlFor="password">Password</label>
          <div className="with-icon password">
            <LockKeyhole />
            <input
              id="password"
              type={visible ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              name="password"
              required
              defaultValue={info.demo ? 'codesquare-demo' : ''}
            />
            <button
              className="iconbtn"
              type="button"
              aria-label={visible ? 'Hide password' : 'Show password'}
              onClick={() => reveal(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          <Alert>{error}</Alert>
          <button className="primary" disabled={pending}>
            Sign in <ArrowUpRight />
          </button>
          <div className="hint row">
            <Link2 />
            <div>
              <strong>Submitting a project?</strong>
              <p>Use the assignment link your recruiter sent you.</p>
            </div>
          </div>
        </form>
        {pending && (
          <div className="signing" role="status" aria-label="Signing in">
            <Spinner />
          </div>
        )}
      </main>
    </div>
  )
}
function Owner() {
  const [email, set] = useState(''),
    nav = useNavigate(),
    loc = useLocation()
  useEffect(() => {
    api('/session')
      .then((u) => set(u.email))
      .catch(() => nav('/login', { replace: true }))
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  if (!email) return <Busy />
  const title = loc.pathname.includes('/review/')
    ? 'Review workspace'
    : loc.pathname.includes('submissions')
      ? 'Submissions'
      : loc.pathname.endsWith('/edit') || loc.pathname.endsWith('/new')
        ? 'Builder'
        : ''
  return (
    <>
      <Top email={email} label={title} />
      <Suspense fallback={<Busy />}>
        <Routes>
          <Route path="/review-queue" element={<Queue key="all" />} />
          <Route path="/assignments" element={<Home />} />
          <Route path="/assignments/new" element={<Builder />} />
          <Route path="/assignments/:id/edit" element={<Builder />} />
          <Route path="/assignments/:id/submissions" element={<Queue />} />
          <Route
            path="/review/:id/r/:n"
            element={
              <Suspense fallback={<Busy />}>
                <Reader key={loc.pathname} />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/assignments" replace />} />
        </Routes>
      </Suspense>
    </>
  )
}
const root = createRoot(document.getElementById('root'))
root.render(
  <div className="startup">
    <Busy />
  </div>,
)
init()
  .then(() =>
    root.render(
      <BrowserRouter>
        <Suspense fallback={<Busy />}>
          <Screens>
            <Route path="/login" element={<Login />} />
            <Route path="/a/:slug" element={<Portal />} />
            <Route path="/edit/:id" element={<Portal />} />
            <Route path="*" element={<Owner />} />
          </Screens>
        </Suspense>
      </BrowserRouter>,
    ),
  )
  .catch(() =>
    root.render(
      <Busy
        error="We couldn’t connect to CodeSquare. Check your connection and retry."
        reload={() => location.reload()}
      />,
    ),
  )
