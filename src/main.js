import './style.css'
import Alpine from 'alpinejs'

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

window.Alpine = Alpine

Alpine.start()

// Easter egg #1: say hi to anyone who opens the console
console.log(
  '%cHello, world! 👋 Nice of you to peek under the hood.',
  'color:#fbbf24;font-size:14px;font-weight:600',
)
