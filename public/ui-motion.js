// Shared layout animation for the study views. Capture only visible rows so a
// search over 515 questions stays responsive. The underlying layout always wins.
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
export const motionEnabled = () =>
  !motionQuery.matches && document.documentElement.dataset.motion !== 'reduced'
const expressive = () => document.documentElement.dataset.motion !== 'calm'
const curve = 'cubic-bezier(.18,.85,.26,1)'
const itemSelector =
  '.review-row,.journal-entry,.maprow,.mock,.activity,.tr:not(.th),.block'
const cardSelector =
  '.study-section,.study-metric,.practice-panel,.side-card,.block,.mock,.journal-entry,.tools,.study-page-head,.wide>.headline,.desk-workspace'
const visible = (element) => {
  const rect = element.getBoundingClientRect()
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.bottom > 0 &&
    rect.top < innerHeight
  )
}
const identity = (el, index) =>
  el.dataset.a ||
  el.querySelector('[data-a]')?.dataset.a ||
  el.querySelector('summary')?.textContent?.trim() ||
  el.querySelector('a')?.getAttribute('href') ||
  String(index)
const rows = (root) => {
  const onScreen = []
  for (const el of root.querySelectorAll(itemSelector)) {
    if (visible(el)) onScreen.push(el)
    if (onScreen.length === 24) break
  }
  return onScreen
}
export function captureRows(root) {
  if (!root || !motionEnabled()) return new Map()
  const found = new Map()
  rows(root).forEach((el, i) => {
    const key = `${el.className}:${identity(el, i)}`
    found.set(key, el.getBoundingClientRect())
  })
  return found
}
export function animateRows(root, before) {
  if (!root || !before?.size || !motionEnabled()) return
  rows(root).forEach((el, i) => {
    const key = `${el.className}:${identity(el, i)}`,
      old = before.get(key),
      now = el.getBoundingClientRect()
    if (old) {
      const dx = old.left - now.left,
        dy = old.top - now.top
      if (Math.abs(dx) + Math.abs(dy) > 2 && Math.abs(dy) < innerHeight)
        el.animate(
          [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }],
          { duration: expressive() ? 330 : 160, easing: curve },
        )
    } else if (expressive())
      el.animate(
        [
          { opacity: 0.25, transform: 'translateY(6px) scale(.988)' },
          { opacity: 1, transform: 'none' },
        ],
        {
          duration: 240,
          delay: Math.min(i * 12, 80),
          easing: curve,
          fill: 'backwards',
        },
      )
  })
}
export function animateStudyPage(root) {
  if (!root || !motionEnabled() || !expressive()) return
  const chosen = []
  for (const el of root.querySelectorAll(cardSelector)) {
    if (visible(el) && !chosen.some((parent) => parent.contains(el))) {
      chosen.push(el)
      if (chosen.length === 10) break
    }
  }
  chosen.forEach((el, i) =>
    el.animate(
      [
        { opacity: 0.25, transform: 'translateY(12px) scale(.99)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 380,
        delay: Math.min(i * 36, 150),
        easing: curve,
        fill: 'backwards',
      },
    ),
  )
}
export function animateFiltered(root, update) {
  const before = captureRows(root)
  update()
  animateRows(root, before)
}
// The pointer feedback is purely visual and is cleaned up when an animation or
// its owning button disappears. No framework, layout loop or remote library.
export function installMotionFeedback() {
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!motionEnabled() || !expressive() || event.button !== 0) return
      const target = event.target.closest(
        '.btn,.primary,.dashboard-action,.nav,.theme-option',
      )
      if (
        !target ||
        target.disabled ||
        !target.isConnected ||
        target.matches('.theme-option')
      )
        return
      const rect = target.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const ripple = document.createElement('span')
      ripple.className = 'studio-ripple'
      ripple.setAttribute('aria-hidden', 'true')
      const size = Math.max(rect.width, rect.height) * 1.75
      ripple.style.width = size + 'px'
      ripple.style.height = size + 'px'
      ripple.style.left = event.clientX - rect.left - size / 2 + 'px'
      ripple.style.top = event.clientY - rect.top - size / 2 + 'px'
      target.append(ripple)
      const anim = ripple.animate(
        [
          { transform: 'scale(.05)', opacity: 0.22 },
          { transform: 'scale(1)', opacity: 0 },
        ],
        { duration: 520, easing: curve },
      )
      anim.finished.catch(() => {}).finally(() => ripple.remove())
    },
    { passive: true },
  )
  document.addEventListener(
    'toggle',
    (event) => {
      const panel = event.target
      if (
        !motionEnabled() ||
        !expressive() ||
        !(panel instanceof HTMLDetailsElement) ||
        !panel.open ||
        !panel.matches(
          '.block,.exec-debug-details,.exec-input-preview,.manual-reference',
        )
      )
        return
      ;[...panel.children]
        .filter((x) => x.tagName !== 'SUMMARY' && visible(x))
        .slice(0, 6)
        .forEach((el, i) =>
          el.animate(
            [
              { opacity: 0.2, transform: 'translateY(-7px)' },
              { opacity: 1, transform: 'none' },
            ],
            { duration: 250, delay: i * 24, easing: curve, fill: 'backwards' },
          ),
        )
    },
    true,
  )
}
