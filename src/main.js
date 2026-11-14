import './style.css'
import Alpine from 'alpinejs'
import { asciiPortrait } from './asciiPortrait.js'

Alpine.data('asciiPortrait', asciiPortrait)

// Highlights the sidebar nav item for the section currently in view.
Alpine.data('scrollSpy', () => ({
  sections: [
    { id: 'about', label: 'About' },
    { id: 'experience', label: 'Experience' },
    { id: 'projects', label: 'Projects' },
  ],
  active: 'about',

  init() {
    this.update()
  },

  update() {
    const line = Math.min(window.innerHeight * 0.35, 320)
    let active = 'about'

    for (const { id } of this.sections) {
      const el = this.$refs[id]
      if (el && el.getBoundingClientRect().top <= line) active = id
    }

    // At the very bottom, the last section wins even if it's too short to reach the line.
    const se = document.scrollingElement
    if (se.scrollTop > 0 && se.scrollTop + window.innerHeight >= se.scrollHeight - 2) {
      active = this.sections.at(-1).id
    }

    this.active = active
  },
}))

// Fast "scroll to" for in-page links: a short eased glide instead of the browser's
// slow native smooth scroll (or an instant jump).
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const easeOutCubic = (t) => 1 - (1 - t) ** 3
let scrollFrame = 0

function stopScroll() {
  cancelAnimationFrame(scrollFrame)
  scrollFrame = 0
}

function quickScrollTo(y) {
  stopScroll()
  const se = document.scrollingElement
  const start = se.scrollTop
  const end = Math.max(0, Math.min(y, se.scrollHeight - window.innerHeight))
  const distance = end - start

  if (reduceMotion.matches || Math.abs(distance) < 2) {
    window.scrollTo({ top: end, behavior: 'instant' })
    return
  }

  // 150ms for short hops, capping at 280ms for long ones.
  const duration = Math.min(280, 150 + Math.abs(distance) / 20)
  const t0 = performance.now()

  const step = (now) => {
    const t = Math.min(1, (now - t0) / duration)
    window.scrollTo({ top: start + distance * easeOutCubic(t), behavior: 'instant' })
    scrollFrame = t < 1 ? requestAnimationFrame(step) : 0
  }
  scrollFrame = requestAnimationFrame(step)
}

// If the visitor grabs the wheel/touch/keys mid-glide, hand control back to them.
for (const type of ['wheel', 'touchstart', 'keydown']) {
  window.addEventListener(type, () => scrollFrame && stopScroll(), { passive: true })
}

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = e.target.closest('a[href^="#"]')
  if (!link) return

  const id = decodeURIComponent(link.hash.slice(1))
  const target = id ? document.getElementById(id) : null
  if (!target) return

  e.preventDefault()
  const isTop = target === document.body
  // About is the first section, so its link goes to the very top of the page rather than
  // stopping at the section's own offset.
  const toTop = isTop || id === 'about'
  const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0
  const y = toTop ? 0 : target.getBoundingClientRect().top + window.scrollY - margin
  quickScrollTo(y)

  history.pushState(null, '', isTop ? location.pathname + location.search : link.hash)

  // Move keyboard focus along with the scroll (e.g. the skip link) without a second jump.
  if (!isTop) {
    if (!target.matches('a, button, input, select, textarea, [tabindex]')) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }
})

window.Alpine = Alpine

Alpine.start()

// Easter egg #1: say hi to anyone who opens the console
console.log(
  '%c👋 Nice of you to peek under the hood.',
  'color:#fbbf24;font-size:14px;font-weight:600',
)
