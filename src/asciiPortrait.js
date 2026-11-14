// ASCII particle portrait.
//
// Samples a background-removed photo on a character grid, maps each cell's brightness to a
// glyph from RAMP, and draws every glyph as a particle on a canvas. Particles fly in from
// random positions, spring back to their spot, and scatter away from the cursor.
//
// Drop your photo in public/profile.png (square-ish, head and shoulders, transparent
// background). Until it exists, a drawn silhouette stands in.

const RAMP = ' .:-=+*#%@'
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const easeOutQuad = (t) => 1 - (1 - t) ** 2
const easeOutCubic = (t) => 1 - (1 - t) ** 3

// Stand-in head-and-shoulders shape, lit from the top left so the ramp has something to show.
function drawSilhouette(ctx, size) {
  const s = size
  const light = ctx.createRadialGradient(s * 0.38, s * 0.28, 0, s * 0.5, s * 0.5, s * 0.62)
  light.addColorStop(0, '#fff')
  light.addColorStop(1, '#555')
  ctx.fillStyle = light
  ctx.beginPath()
  ctx.arc(s * 0.5, s * 0.36, s * 0.17, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(s * 0.14, s * 0.94)
  ctx.bezierCurveTo(s * 0.14, s * 0.66, s * 0.3, s * 0.58, s * 0.5, s * 0.58)
  ctx.bezierCurveTo(s * 0.7, s * 0.58, s * 0.86, s * 0.66, s * 0.86, s * 0.94)
  ctx.closePath()
  ctx.fill()
}

// Returns [{ x, y, char, alpha }] for every opaque cell of the source image.
function sample(img, size, font) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d', { willReadFrequently: true })

  if (img) {
    // Fit inside 92% of the box, sitting on the bottom edge like a bust.
    const fit = 0.92
    const scale = Math.min((size * fit) / img.width, (size * fit) / img.height)
    const w = img.width * scale
    const h = img.height * scale
    ctx.drawImage(img, (size - w) / 2, size - h, w, h)
  } else {
    drawSilhouette(ctx, size)
  }

  const data = ctx.getImageData(0, 0, size, size).data
  const stepX = font * 0.7
  const stepY = font * 1.1
  const cells = []
  let min = 1
  let max = 0

  for (let y = stepY / 2; y < size; y += stepY) {
    for (let x = stepX / 2; x < size; x += stepX) {
      const i = (Math.floor(y) * size + Math.floor(x)) * 4
      if (data[i + 3] < 128) continue
      const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255
      if (lum < min) min = lum
      if (lum > max) max = lum
      cells.push({ x, y, lum })
    }
  }

  // Stretch to the photo's own range so any exposure uses the whole ramp. Skips the blank
  // glyph so the outline of the figure stays visible even in its darkest parts.
  const range = max - min || 1
  return cells.map(({ x, y, lum }) => {
    const t = (lum - min) / range
    return {
      x,
      y,
      char: RAMP[1 + Math.round(t * (RAMP.length - 2))],
      alpha: 0.35 + t * 0.65,
    }
  })
}

// font: glyph size in CSS px. Smaller packs in more characters, so more detail.
export function asciiPortrait({ src = `${import.meta.env.BASE_URL}profile.png`, font = 3 } = {}) {
  return {
    img: null,
    loaded: false,
    particles: [],
    size: 0,
    font: 5,
    color: '#fff',
    pointer: { x: -1e3, y: -1e3, tx: -1e3, ty: -1e3, active: false },
    visible: true,
    frame: 0,
    t0: 0,

    init() {
      const canvas = this.$el
      this.ctx = canvas.getContext('2d')
      this.color = getComputedStyle(canvas).getPropertyValue('--color-accent').trim() || '#fff'

      const image = new Image()
      image.onload = () => this.load(image)
      image.onerror = () => this.load(null)
      image.src = src

      this.resizer = new ResizeObserver(() => this.loaded && this.build())
      this.resizer.observe(canvas)

      this.observer = new IntersectionObserver(([entry]) => {
        this.visible = entry.isIntersecting
        if (this.visible) this.start()
      })
      this.observer.observe(canvas)

      this.onMove = (e) => {
        const r = canvas.getBoundingClientRect()
        this.pointer.tx = e.clientX - r.left
        this.pointer.ty = e.clientY - r.top
        this.pointer.active = true
        this.start()
      }
      this.onLeave = () => {
        this.pointer.active = false
        this.pointer.tx = this.pointer.ty = -1e3
      }
      canvas.addEventListener('pointermove', this.onMove)
      canvas.addEventListener('pointerleave', this.onLeave)
      canvas.addEventListener('pointercancel', this.onLeave)
    },

    destroy() {
      cancelAnimationFrame(this.frame)
      this.resizer?.disconnect()
      this.observer?.disconnect()
      this.$el.removeEventListener('pointermove', this.onMove)
      this.$el.removeEventListener('pointerleave', this.onLeave)
      this.$el.removeEventListener('pointercancel', this.onLeave)
    },

    load(image) {
      this.img = image
      this.loaded = true
      this.build()
    },

    // (Re)sample at the canvas's current CSS size and restart the fly-in.
    build() {
      const canvas = this.$el
      const size = Math.round(canvas.clientWidth)
      if (!size) return
      const dpr = window.devicePixelRatio || 1
      canvas.width = canvas.height = size * dpr
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      this.size = size
      this.font = font

      const still = reduceMotion.matches
      this.particles = sample(this.img, size, this.font).map((p) => ({
        ...p,
        tx: p.x,
        ty: p.y,
        x: still ? p.x : p.x + (Math.random() - 0.5) * size,
        y: still ? p.y : p.y + (Math.random() - 0.5) * size,
        vx: 0,
        vy: 0,
        delay: still ? 0 : Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      }))

      this.t0 = performance.now()
      if (still) this.draw(Infinity)
      else this.start()
    },

    start() {
      if (this.frame || !this.visible || !this.particles.length || reduceMotion.matches) return
      this.frame = requestAnimationFrame(this.tick.bind(this))
    },

    tick(now) {
      this.frame = 0
      const busy = this.draw((now - this.t0) / 1000)
      if (busy && this.visible) this.start()
    },

    // Steps the simulation and paints one frame. Returns whether anything is still moving.
    draw(t) {
      const { ctx, size, pointer } = this
      ctx.clearRect(0, 0, size, size)
      ctx.font = `${this.font}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = this.color

      // Cursor response: the pointer is followed closely, the push is strong but local, and
      // characters spring straight back with heavy damping so the hole is crisp, not floaty.
      pointer.x += (pointer.tx - pointer.x) * 0.45
      pointer.y += (pointer.ty - pointer.y) * 0.45
      const radius = size * 0.13
      const push = size / 60
      let busy = pointer.active || t < 3

      for (const p of this.particles) {
        const local = t - p.delay
        if (local < 0) continue

        const lively = pointer.active || local < 3
        const shimmer = lively ? Math.sin(t * 2 + p.phase) * 0.1 : 0
        ctx.globalAlpha = Math.min(1, Math.max(0, p.alpha * easeOutQuad(Math.min(local / 1.5, 1)) + shimmer))

        if (pointer.active) {
          const dx = p.x - pointer.x
          const dy = p.y - pointer.y
          const d = Math.hypot(dx, dy)
          if (d > 0 && d < radius) {
            const f = (1 - d / radius) * push
            p.vx += (dx / d) * f
            p.vy += (dy / d) * f
          }
        }

        const ox = p.tx - p.x
        const oy = p.ty - p.y
        // The opening fly-in keeps its soft, drifting settle; after that it's a stiff spring.
        const intro = local < 3
        const k = intro ? 0.01 + easeOutCubic(Math.min(local / 2.5, 1)) * 0.08 : 0.2
        p.vx += ox * k
        p.vy += oy * k

        if (intro) {
          p.vx += Math.sin(t * 0.5 + p.ty * 0.1) * 0.15
          p.vy += Math.cos(t * 0.5 + p.tx * 0.1) * 0.15
          p.vx *= 0.92
          p.vy *= 0.92
        } else {
          p.vx *= 0.68
          p.vy *= 0.68
        }

        p.x += p.vx
        p.y += p.vy

        if (Math.abs(ox) + Math.abs(oy) + Math.abs(p.vx) + Math.abs(p.vy) > 0.05) busy = true
        else if (!lively) {
          p.x = p.tx
          p.y = p.ty
          p.vx = p.vy = 0
        }

        ctx.fillText(p.char, p.x, p.y)
      }

      ctx.globalAlpha = 1
      return busy
    },
  }
}
