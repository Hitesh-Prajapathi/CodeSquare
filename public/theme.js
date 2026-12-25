// Runs before the stylesheet so that restoring a dark session never paints a white page.
(function () {
  const root = document.documentElement
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  function sync() {
    let value
    try { value = localStorage.getItem('cs-theme') } catch {}
    root.dataset.theme = value === 'dark' || value === 'light' ? value : media.matches ? 'dark' : 'light'
  }
  sync()
  media.addEventListener('change', sync)
  window.addEventListener('storage', sync)
})()
