import { URL } from 'node:url'
import { CONFIG } from './config.js'
import { ValidationError, verifyToken } from './security.js'

export function createRouter(db) {
  const routes = []

  function addRoute(method, pattern, handler) {
    const keys = []
    const regexStr = pattern
      .replace(/\/:([^/]+)/g, (_, key) => {
        keys.push(key)
        return '/([^/]+)'
      })
    routes.push({
      method,
      regex: new RegExp(`^${regexStr}$`),
      keys,
      handler,
    })
  }

  function sendJson(res, status, data) {
    const body = JSON.stringify(data)
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    })
    res.end(body)
  }

  function applyCors(req, res) {
    const origin = req.headers.origin
    const allowedOrigins = new Set([
      CONFIG.frontendOrigin,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:4173',
    ])
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin)
    } else {
      res.setHeader('Access-Control-Allow-Origin', CONFIG.frontendOrigin)
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  }

  async function readBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0
      const chunks = []
      req.on('data', (chunk) => {
        size += chunk.length
        if (size > 1024 * 1024) {
          reject(new ValidationError('Request body too large', 413))
          req.destroy()
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8').trim()
        if (!raw) return resolve({})
        try {
          resolve(JSON.parse(raw))
        } catch {
          reject(new ValidationError('Invalid JSON payload', 400))
        }
      })
      req.on('error', reject)
    })
  }

  function getAuthUser(req) {
    const authHeader = req.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) return null
    const token = authHeader.slice(7).trim()
    const payload = verifyToken(token)
    if (!payload?.sub) return null
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub)
    return userRow || null
  }

  function requireAuth(req) {
    const user = getAuthUser(req)
    if (!user) throw new ValidationError('Authentication required', 401)
    return user
  }

  function requireRoles(req, ...roles) {
    const user = requireAuth(req)
    if (!roles.includes(user.role)) {
      throw new ValidationError('Forbidden: insufficient permissions', 403)
    }
    return user
  }

  async function handle(req, res) {
    applyCors(req, res)
    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
    const pathname = parsedUrl.pathname

    for (const route of routes) {
      if (route.method !== req.method) continue
      const match = pathname.match(route.regex)
      if (!match) continue

      const params = {}
      route.keys.forEach((key, idx) => {
        params[key] = decodeURIComponent(match[idx + 1])
      })

      try {
        const body =
          req.method === 'POST' || req.method === 'PATCH' || req.method === 'PUT'
            ? await readBody(req)
            : {}
        const query = Object.fromEntries(parsedUrl.searchParams.entries())
        await route.handler({
          req,
          res,
          params,
          query,
          body,
          db,
          sendJson: (status, data) => sendJson(res, status, data),
          getAuthUser: () => getAuthUser(req),
          requireAuth: () => requireAuth(req),
          requireRoles: (...r) => requireRoles(req, ...r),
        })
      } catch (err) {
        if (err instanceof ValidationError) {
          sendJson(res, err.status || 400, { error: err.message })
        } else {
          console.error('[KhanaIQ API Error]', err)
          sendJson(res, 500, { error: 'Internal server error' })
        }
      }
      return
    }

    sendJson(res, 404, { error: `Route not found: ${req.method} ${pathname}` })
  }

  return {
    get: (p, h) => addRoute('GET', p, h),
    post: (p, h) => addRoute('POST', p, h),
    patch: (p, h) => addRoute('PATCH', p, h),
    put: (p, h) => addRoute('PUT', p, h),
    delete: (p, h) => addRoute('DELETE', p, h),
    handle,
  }
}
