import './style.css'
import Alpine from 'alpinejs'

window.Alpine = Alpine

Alpine.start()

// Easter egg #1: say hi to anyone who opens the console
console.log(
  '%cHello, world! 👋 Nice of you to peek under the hood.',
  'color:#fbbf24;font-size:14px;font-weight:600',
)
