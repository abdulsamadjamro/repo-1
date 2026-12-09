import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIndex = line.indexOf('=')
    if (eqIndex <= 0) continue
    const key = line.slice(0, eqIndex).trim()
    let val = line.slice(eqIndex + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    if (process.env[key] === undefined) {
      process.env[key] = val
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), '.env'))
loadEnvFile(path.resolve(process.cwd(), '.env.local'))

const fallbackSecret = crypto.randomBytes(32).toString('hex')
if (!process.env.JWT_SECRET) {
  console.warn(
    '[KhanaIQ] JWT_SECRET not set in environment; using ephemeral runtime secret.'
  )
}

export const CONFIG = {
  port: Number(process.env.PORT || 5000),
  dbPath: path.resolve(process.cwd(), process.env.DB_PATH || './server/data/khanaiq.db'),
  jwtSecret: process.env.JWT_SECRET || fallbackSecret,
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  tokenTtlSeconds: 60 * 60 * 24 * 7,
}
