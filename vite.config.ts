import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function loadLocalEnv() {
  for (const file of ['.env', '.env.local']) {
    try {
      const content = readFileSync(file, 'utf8')
      for (const line of content.split(/\r?\n/)) {
        const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line)
        if (!match) continue
        const [, key, raw] = match
        if (!(key in process.env)) {
          process.env[key] = raw.replace(/^['"]|['"]$/g, '')
        }
      }
    } catch {
      // Ignore missing env file
    }
  }
}

function adsApiDevPlugin(): Plugin {
  return {
    name: 'bwb-ads-api-dev',
    configureServer(server) {
      loadLocalEnv()
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url || '').split('?')[0]
        if (url === '/api/ads/slots') {
          const mod = await server.ssrLoadModule('/api/ads/slots.ts')
          return mod.default(req, res)
        }
        if (url === '/api/ads/checkout') {
          const mod = await server.ssrLoadModule('/api/ads/checkout.ts')
          return mod.default(req, res)
        }
        if (url === '/api/ads/webhook') {
          const mod = await server.ssrLoadModule('/api/ads/webhook.ts')
          return mod.default(req, res)
        }
        if (url === '/api/ads/confirm') {
          const mod = await server.ssrLoadModule('/api/ads/confirm.ts')
          return mod.default(req, res)
        }
        if (url === '/api/ads/release') {
          const mod = await server.ssrLoadModule('/api/ads/release.ts')
          return mod.default(req, res)
        }
        return next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), adsApiDevPlugin()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'react-vendor'
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'icons'
          }
        },
      },
    },
  },
})
