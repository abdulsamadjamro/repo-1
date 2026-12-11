import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { CONFIG } from './config.js'
import { getDb } from './db.js'
import { createRouter } from './router.js'
import { registerAnalyticsRoutes } from './routes/analyticsRoutes.js'
import { registerAuthRoutes } from './routes/authRoutes.js'
import { registerCatalogRoutes } from './routes/catalogRoutes.js'
import { registerOrderRoutes } from './routes/orderRoutes.js'
import { seedDatabase } from './seed.js'

export function createApp() {
  const db = getDb()
  seedDatabase(db)

  const router = createRouter(db)

  router.get('/api/health', ({ sendJson }) => {
    sendJson(200, {
      status: 'ok',
      service: 'KhanaIQ API',
      city: 'Islamabad, Pakistan',
      timestamp: new Date().toISOString(),
    })
  })

  registerAuthRoutes(router)
  registerCatalogRoutes(router)
  registerOrderRoutes(router)
  registerAnalyticsRoutes(router)

  const server = http.createServer((req, res) => {
    router.handle(req, res)
  })

  return { db, router, server }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isMain) {
  const { server } = createApp()
  server.listen(CONFIG.port, () => {
    console.log(`[KhanaIQ API] Server running at http://localhost:${CONFIG.port}`)
  })
}
