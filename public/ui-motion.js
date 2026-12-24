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
  '.study-section,.study-metric,.practice-panel,.side-card,.block,.mock,.journal-entry,.tools,.study-page-head,.wide>.headline,.desk-workspace,.coach-chapter,.summary>div,.roadmap-overview'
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
          '.block,.exec-debug-details,.exec-input-preview,.manual-reference,.exec-input-help',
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

const magneticSelector =
  '.hero-actions .primary,.dashboard-heading-actions .btn,.practice-actions .primary,.exec-controls .primary,.header-search,.dashboard-action,.desk .exec-launch .primary,.desk .coach-actions .primary,.exec-editor .primary'
const spotlightSelector =
  '.dashboard-hero,.dashboard-stat,.dashboard-card,.study-section,.study-metric,.side-card,.block,.mock,.journal-entry,.review-row,.practice-panel,.coach-section,.hint-step,.exec-launch,.visual-lab'

export function installPremiumPointer() {
  let frame = 0
  let pointer
  let activeCard
  let activeButton
  const clear = () => {
    activeCard?.classList.remove('lux-hover')
    activeButton?.classList.remove('lux-hover')
    activeCard = activeButton = null
    pointer = null
  }
  document.addEventListener('pointerleave', clear)
  window.addEventListener('blur', clear)
  document.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse' || !motionEnabled() || !expressive()) {
        clear()
        return
      }
      pointer = {
        card: event.target.closest(spotlightSelector),
        button: event.target.closest(magneticSelector),
        x: event.clientX,
        y: event.clientY,
      }
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (!pointer) return
        const { card, button, x, y } = pointer
        if (activeCard !== card) activeCard?.classList.remove('lux-hover')
        if (activeButton !== button) activeButton?.classList.remove('lux-hover')
        activeCard = card
        activeButton = button
        if (card?.isConnected) {
          const bounds = card.getBoundingClientRect()
          card.classList.add('lux-spotlight', 'lux-hover')
          card.style.setProperty('--lux-x', x - bounds.left + 'px')
          card.style.setProperty('--lux-y', y - bounds.top + 'px')
          card.style.setProperty('--pointer-x', x - bounds.left + 'px')
          card.style.setProperty('--pointer-y', y - bounds.top + 'px')
          if (card.matches('.dashboard-stat')) {
            card.style.setProperty(
              '--tilt-x',
              ((0.5 - (y - bounds.top) / bounds.height) * 3).toFixed(2) + 'deg',
            )
            card.style.setProperty(
              '--tilt-y',
              (((x - bounds.left) / bounds.width - 0.5) * 3).toFixed(2) + 'deg',
            )
          }
        }
        if (button?.isConnected && !button.disabled) {
          const bounds = button.getBoundingClientRect()
          const offset = (distance) =>
            Math.max(-4, Math.min(4, distance * 0.07)) + 'px'
          button.classList.add('lux-magnet', 'lux-hover')
          button.style.setProperty(
            '--magnet-x',
            offset(x - bounds.left - bounds.width / 2),
          )
          button.style.setProperty(
            '--magnet-y',
            offset(y - bounds.top - bounds.height / 2),
          )
        }
      })
    },
    { passive: true },
  )
}

let revealObserver
export function observePageReveals(root, arrival) {
  revealObserver?.disconnect()
  if (
    !arrival ||
    !root ||
    !motionEnabled() ||
    !expressive() ||
    !window.IntersectionObserver
  )
    return
  revealObserver = new IntersectionObserver(
    (entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        if (!motionEnabled() || !expressive()) continue
        target.animate(
          [
            { opacity: 0.5, transform: 'translateY(16px) scale(.99)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 420, easing: curve },
        )
      }
    },
    { threshold: 0.07 },
  )
  const selected = []
  for (const element of root.querySelectorAll(
    cardSelector + ',.dashboard-card',
  )) {
    if (
      element.getBoundingClientRect().top > innerHeight &&
      !selected.some((parent) => parent.contains(element))
    ) {
      selected.push(element)
      revealObserver.observe(element)
    }
    if (selected.length === 28) break
  }
}

const detailsAnimations = new WeakMap()
export function installAccordionMotion() {
  document.addEventListener('click', (event) => {
    const summary = event.target.closest('summary')
    const panel = summary?.parentElement
    if (
      !(panel instanceof HTMLDetailsElement) ||
      !panel.matches(
        '.block,.exec-debug-details,.exec-input-preview,.manual-reference,.exec-input-help',
      ) ||
      event.target.closest('a,button,input')
    )
      return
    const running = detailsAnimations.get(panel)
    const open = running ? !running.open : !panel.open
    const animate = motionEnabled() && expressive()
    if (!animate && !running) return
    event.preventDefault()
    const from = panel.offsetHeight
    running?.animation.cancel()
    const finish = () => {
      panel.open = open
      panel.style.removeProperty('height')
      panel.style.removeProperty('overflow')
      delete panel.dataset.accordionTarget
      detailsAnimations.delete(panel)
    }
    if (!animate) return finish()
    panel.dataset.accordionTarget = String(open)
    panel.open = true
    panel.style.removeProperty('height')
    const computed = getComputedStyle(panel)
    const edges = [
      'paddingTop',
      'paddingBottom',
      'borderTopWidth',
      'borderBottomWidth',
    ].reduce((sum, key) => sum + (parseFloat(computed[key]) || 0), 0)
    const to = open
      ? panel.offsetHeight
      : summary.offsetHeight + edges
    panel.style.height = to + 'px'
    panel.style.overflow = 'hidden'
    const animation = panel.animate(
      [{ height: from + 'px' }, { height: to + 'px' }],
      { duration: 310, easing: curve },
    )
    detailsAnimations.set(panel, { animation, open })
    animation.finished
      .then(() => {
        if (detailsAnimations.get(panel)?.animation !== animation) return
        finish()
      })
      .catch(() => {})
  })
}
export function animateCommandResults(root) {
  if (!root || !motionEnabled() || !expressive()) return
  ;[...root.querySelectorAll('.command-row')]
    .slice(0, 8)
    .forEach((row, index) => {
      row.animate(
        [
          { opacity: 0.4, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 210, delay: index * 12, easing: curve, fill: 'backwards' },
      )
    })
}

const deskPanelSelectors =
  '.coach-intro,.coach-chapter,.hint-progress,.hint-step,.exec-launch,.stage,.explain,.code-window,.code-anchors,.code-explanation,.recall-option,.notebook-panel,.attempt-history'
const deskTabs = [
  'Practice',
  'Hints',
  'Visualise',
  'Lesson',
  'C++',
  'Recall',
  'Notes',
]

export function captureDeskState(root) {
  if (!root) return null
  const code = root.querySelector('.annotated-code')
  return {
    tab: root.dataset.deskTab,
    problem: root.dataset.problem,
    scroll: scrollY,
    tabScroll: root.querySelector('.tabs')?.scrollLeft || 0,
    codeScroll: code ? [code.scrollLeft, code.scrollTop] : null,
    hints: Number(
      root.querySelector('.hint-progress')?.getAttribute('aria-valuenow') || 0,
    ),
    choice: root.querySelector('.recall-option.selected')?.dataset.a,
    line: root.querySelector('.code-active')?.dataset.codeLine,
    language: !!root.querySelector('.coach-language blockquote'),
    concrete: !!root.querySelector('.coach-concrete'),
    hintRects: new Map(
      [...root.querySelectorAll('[data-hint]')].map((el) => [
        el.dataset.hint,
        el.getBoundingClientRect(),
      ]),
    ),
  }
}

function enterPanel(element, direction = 1, delay = 0) {
  if (!element || !visible(element)) return
  element.animate(
    [
      { opacity: 0.5, transform: 'translateY(' + direction * 7 + 'px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 265, delay, easing: curve, fill: 'backwards' },
  )
}

export function animateDeskState(root, before) {
  if (!root || !before || before.problem !== root.dataset.problem) return
  const tabs = root.querySelector('.tabs')
  const changed = before.tab !== root.dataset.deskTab
  if (tabs) {
    tabs.scrollLeft = before.tabScroll
    const selected = tabs.querySelector('[aria-selected="true"]')
    if (changed && selected) {
      const left = selected.offsetLeft - tabs.offsetLeft
      if (
        left < tabs.scrollLeft ||
        left + selected.offsetWidth > tabs.scrollLeft + tabs.clientWidth
      ) {
        tabs.scrollLeft = Math.max(
          0,
          left - tabs.clientWidth / 2 + selected.offsetWidth / 2,
        )
      }
    }
  }
  const code = root.querySelector('.annotated-code')
  if (code && before.codeScroll && !changed) {
    ;[code.scrollLeft, code.scrollTop] = before.codeScroll
  }
  if (changed && before.scroll > 220) {
    root
      .querySelector('.desk-heading')
      ?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }
  if (!motionEnabled() || !expressive()) return
  if (changed) {
    const direction =
      deskTabs.indexOf(root.dataset.deskTab) < deskTabs.indexOf(before.tab)
        ? -1
        : 1
    const selected = []
    for (const element of root.querySelectorAll(deskPanelSelectors)) {
      if (
        visible(element) &&
        !selected.some((parent) => parent.contains(element))
      ) {
        selected.push(element)
        enterPanel(element, direction, (selected.length - 1) * 24)
      }
      if (selected.length === 5) break
    }
    return
  }
  const revealed = Number(
    root.querySelector('.hint-progress')?.getAttribute('aria-valuenow') || 0,
  )
  if (revealed > before.hints) {
    const positions = [...root.querySelectorAll('[data-hint]')].map((el) => ({
      el,
      previous: before.hintRects.get(el.dataset.hint),
      current: el.getBoundingClientRect(),
    }))
    for (const { el, previous, current } of positions) {
      if (previous && visible(el) && Math.abs(previous.top - current.top) > 2)
        el.animate(
          [
            { transform: 'translateY(' + (previous.top - current.top) + 'px)' },
            { transform: 'none' },
          ],
          { duration: 310, easing: curve },
        )
    }
    const hint = root.querySelector('[data-hint="' + revealed + '"]')
    enterPanel(hint?.querySelector('div'))
    const marker = hint?.querySelector('.hint-index')
    marker?.animate(
      [
        { transform: 'scale(.7)' },
        { transform: 'scale(1.12)' },
        { transform: 'none' },
      ],
      { duration: 330, easing: curve },
    )
    root
      .querySelectorAll('.hint-progress i.filled')
      [revealed - 1]?.animate(
        [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
        { duration: 330, easing: curve },
      )
  }
  const choice = root.querySelector('.recall-option.selected')
  if (choice && choice.dataset.a !== before.choice) {
    enterPanel(root.querySelector('.recall-page .coach-callout'))
    choice.animate([{ transform: 'scale(.98)' }, { transform: 'none' }], {
      duration: 240,
      easing: curve,
    })
  }
  const line = root.querySelector('.code-active')
  if (line && line.dataset.codeLine !== before.line) {
    enterPanel(root.querySelector('.code-explanation'))
    line.animate([{ opacity: 0.5 }, { opacity: 1 }], {
      duration: 220,
      easing: curve,
    })
  }
  if (!before.language)
    enterPanel(root.querySelector('.coach-language blockquote'))
  if (!before.concrete) enterPanel(root.querySelector('.coach-concrete'))
}

let lessonObserver
export function observeLessonOutline(root) {
  lessonObserver?.disconnect()
  const chapters = root?.querySelectorAll('[data-lesson-section]')
  if (!chapters?.length || !window.IntersectionObserver) return
  const top = Math.min(245, innerHeight * 0.35)
  const update = () => {
    let current = chapters[0]
    for (const chapter of chapters) {
      if (chapter.getBoundingClientRect().top <= top + 2) current = chapter
      else break
    }
    for (const button of document.querySelectorAll('[data-chapter-link]')) {
      if (button.dataset.chapterLink === current.dataset.lessonSection)
        button.setAttribute('aria-current', 'location')
      else button.removeAttribute('aria-current')
    }
  }
  lessonObserver = new IntersectionObserver(update, {
    rootMargin:
      '-' +
      Math.round(top) +
      'px 0px -' +
      Math.max(0, Math.round(innerHeight - top - 2)) +
      'px 0px',
    threshold: 0,
  })
  for (const chapter of chapters) lessonObserver.observe(chapter)
  update()
}
