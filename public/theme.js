(() => {
  const root = document.documentElement
  const preferenceKey = 'tandem:theme'
  const themes = {
    dark: { name: 'Graphite', mode: 'dark', bg: '#121715' },
    nord: { name: 'Nord', mode: 'dark', bg: '#2e3440' },
    mocha: { name: 'Mocha', mode: 'dark', bg: '#1e1e2e' },
    latte: { name: 'Latte', mode: 'light', bg: '#eff1f5' },
    slate: { name: 'Slate', mode: 'dark', bg: '#252b32' },
    midnight: { name: 'Midnight', mode: 'dark', bg: '#131e30' },
    black: { name: 'OLED Black', mode: 'dark', bg: '#090a0c' },
    light: { name: 'Classic Light', mode: 'light', bg: '#f6f7f5' },
    soft: { name: 'Soft Light', mode: 'light', bg: '#e9edf1' },
    github: { name: 'Developer Dark', mode: 'dark', bg: '#0d1117' },
    forest: { name: 'Forest', mode: 'dark', bg: '#17211e' },
    ocean: { name: 'Deep Ocean', mode: 'dark', bg: '#002b36' },
    paper: { name: 'Paper', mode: 'light', bg: '#f5f2e9' },
    contrast: { name: 'High Contrast', mode: 'dark', bg: '#080808' }
  }
  const valid = value => Object.hasOwn(themes, value)
  const read = key => { try { return localStorage.getItem(key) } catch { return null } }
  const write = (key, value) => { try { localStorage.setItem(key, value) } catch {} }
  const motionKey='tandem:motion'
  const motionOptions={full:'Expressive',calm:'Calm',reduced:'Reduced'}
  let motion=read(motionKey);if(!Object.hasOwn(motionOptions,motion))motion='full'
  root.dataset.motion=motion
  const reduced=()=>motion==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches
  function chooseMotion(value){if(!Object.hasOwn(motionOptions,value))return;motion=value;root.dataset.motion=value;write(motionKey,value);document.querySelectorAll('[data-motion-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.motionChoice===value)));if(reduced())clearReveal()}
  let theme = read(preferenceKey)
  if (!valid(theme)) theme = 'dark'
  let lastDark = read(preferenceKey + ':dark')
  let lastLight = read(preferenceKey + ':light')
  if (!valid(lastDark) || themes[lastDark].mode !== 'dark') lastDark = 'dark'
  if (!valid(lastLight) || themes[lastLight].mode !== 'light') lastLight = 'light'

  function applyTheme(value, persist = false) {
    if (!valid(value)) return
    theme = value
    const selected = themes[value]
    root.dataset.theme = value
    root.dataset.themeMode = selected.mode
    if (selected.mode === 'dark') lastDark = value
    else lastLight = value
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', selected.bg)
    document.querySelectorAll('[data-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === value))
    })
    if (persist) {
      write(preferenceKey, value)
      write(preferenceKey + ':' + selected.mode, value)
    }
  }

  function picker() {
    return '<section class="theme-settings" aria-label="Appearance"><h3>Appearance</h3><p class="muted">Choose your theme. Changes apply instantly on this device.</p><div class="theme-options">' + Object.entries(themes).map(([key, option]) =>
      '<button type="button" class="theme-option" data-theme-choice="' + key + '" aria-pressed="' + (key === theme) + '"><span class="theme-preview theme-preview-' + key + '" aria-hidden="true"><span class="theme-mini-rail"><i></i><i></i><i></i><i></i></span><span class="theme-mini-body"><span class="theme-mini-header">Aa</span><span class="theme-mini-ring"></span><span class="theme-mini-bars"><i></i><i></i><i></i><i></i></span></span></span><span class="theme-name">' + option.name + '<span class="theme-selected" aria-hidden="true">✓</span></span></button>'
    ).join('') + '</div><div class="theme-motion"><div><h3>Interface motion</h3><p class="muted">Choose how much movement you want while studying.</p></div><div class="motion-options">'+Object.entries(motionOptions).map(([key,label])=>'<button type="button" data-motion-choice="'+key+'" aria-pressed="'+(key===motion)+'">'+label+'</button>').join('')+'</div></div></section>'
  }
  let themeTransition = null
  let pendingTheme = null
  function clearReveal() {
    themeTransition?.skipTransition()
    themeTransition = null
    pendingTheme = null
    delete root.dataset.themeReveal
    for (const key of ['--theme-x','--theme-y','--theme-radius']) root.style.removeProperty(key)
  }

  function revealTheme(value,button) {
    if(value===theme&&!themeTransition)return
    if (themeTransition || !document.startViewTransition || reduced()) {
      clearReveal()
      applyTheme(value, true)
      return
    }
    const bounds = button.getBoundingClientRect()
    const x = bounds.left + bounds.width / 2
    const y = bounds.top + bounds.height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    pendingTheme = value
    root.dataset.themeReveal = 'true'
    root.style.setProperty('--theme-x', x + 'px')
    root.style.setProperty('--theme-y', y + 'px')
    root.style.setProperty('--theme-radius', radius + 'px')
    const transition = document.startViewTransition(() => {
      if (themeTransition === transition) applyTheme(value, true)
    })
    themeTransition = transition
    transition.ready.catch(() => {})
    transition.finished.catch(() => {}).finally(() => {
      if (themeTransition === transition) clearReveal()
    })
  }

  function toggleTheme(button){revealTheme(themes[pendingTheme||theme].mode==='dark'?lastLight:lastDark,button)}
  window.TandemTheme = { picker }
  applyTheme(theme)
  document.addEventListener('click', event => {
    const motionChoice=event.target.closest('[data-motion-choice]');if(motionChoice){chooseMotion(motionChoice.dataset.motionChoice);return}
    const choice = event.target.closest('[data-theme-choice]')
    if (choice) {
      revealTheme(choice.dataset.themeChoice,choice)
      return
    }
    const toggle = event.target.closest('[data-theme-toggle]')
    if (toggle) toggleTheme(toggle)
  })
})()
