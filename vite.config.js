import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Served from the domain root (https://willmac997.github.io/ or a custom domain).
// If ever served from a project subpath again, set base to '/<repo>/'.
export default defineConfig({
  base: '/',
  plugins: [tailwindcss()],
  // Own port so the other PWA project's service worker on :5173 can't interfere
  server: { port: 5180, strictPort: true },
})
