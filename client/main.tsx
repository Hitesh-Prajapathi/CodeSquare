import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect, lazy, Suspense } from 'react'
import { ArrowRight, CircleHelp, Eye, EyeOff, Mail, LockKeyhole } from 'lucide-react'
import '@fontsource-variable/inter'
import './theme.css'
import { init, api, info, Logo, Top, Busy, Alert } from './ui'
import { Home, Queue } from './workspace'
import { GlassFilter, Illustration, ThemeSwitch } from './visual'
const Builder = lazy(() => import('./builder').then((m) => ({ default: m.Builder })))
const Portal = lazy(() => import('./portal').then((m) => ({ default: m.Portal })))
const Reader = lazy(() => import('./reader').then((m) => ({ default: m.Reader })))
function Login() {
  const [visible, reveal] = useState(false)
  const [error, setError] = useState(''),
    [pending, setPending] = useState(false)
  const nav = useNavigate()
  return (
    <div className="login">
      <section className="splash tone0">
        <Logo />
        <Illustration />
        <div className="intro">
          <h1>
            Review the code that
            <br />
            candidates submitted.
          </h1>
          <p>
            Open a project, inspect the submitted commit and leave feedback on the relevant lines.
          </p>
        </div>
      </section>
      <main>
        <ThemeSwitch />
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault()
            setPending(true)
            try {
              await api('/session', 'POST', Object.fromEntries(new FormData(e.currentTarget)))
              nav('/assignments')
            } catch (e: any) {
              setError(e.message)
            } finally {
              setPending(false)
            }
          }}
        >
          <h1>Welcome back</h1>
          <p>Sign in to your reviewer workspace.</p>
          <label>
            Email address
            <span className="with-icon">
              <Mail />
              <input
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
            {info.demo ? 'Enter demo workspace' : 'Sign in'} <ArrowRight />
          </button>
          {info.demo && (
            <small>
              Local demo with fictional records. Changes last until the server stops. Use sample
              data only.
            </small>
          )}
          <div className="hint row">
            <CircleHelp />
            Submitting a project? Open the assignment link your recruiter shared with you.
          </div>
        </form>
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
const root = createRoot(document.getElementById('root')!)
init()
  .then(() =>
    root.render(
      <BrowserRouter>
        <GlassFilter />
        <Suspense fallback={<Busy />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/a/:slug" element={<Portal />} />
            <Route path="/edit/:id" element={<Portal />} />
            <Route path="*" element={<Owner />} />
          </Routes>
        </Suspense>
      </BrowserRouter>,
    ),
  )
  .catch(() =>
    root.render(
      <Busy
        error="Cannot reach the server. Check that the API is running."
        reload={() => location.reload()}
      />,
    ),
  )
