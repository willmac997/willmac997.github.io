import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Served from https://willmac997.github.io/portfolio26/
// Change base to '/' if you move to a custom domain or a <user>.github.io repo.
export default defineConfig({
  base: '/portfolio26/',
  plugins: [tailwindcss()],
  // Own port so the other PWA project's service worker on :5173 can't interfere
  server: { port: 5180, strictPort: true },
})
