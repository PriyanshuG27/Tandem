const root = document.documentElement
const preferenceKey = 'tandem:theme'
let theme = 'dark'
try {
  if (localStorage.getItem(preferenceKey) === 'light') theme = 'light'
} catch {}
function applyTheme(value) {
  root.dataset.theme = value
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', value === 'dark' ? '#101513' : '#fbfcfa')
}
applyTheme(theme)
document.addEventListener('click', event => {
  if (!event.target.closest('[data-theme-toggle]')) return
  theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem(preferenceKey, theme) } catch {}
  applyTheme(theme)
})
