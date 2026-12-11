import crypto from 'node:crypto'
import { CONFIG } from './config.js'

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false
  const [salt, expectedHex] = storedHash.split(':')
  const actualBuf = crypto.scryptSync(String(password), salt, 64)
  const expectedBuf = Buffer.from(expectedHex, 'hex')
  if (actualBuf.length !== expectedBuf.length) return false
  return crypto.timingSafeEqual(actualBuf, expectedBuf)
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  return Buffer.from(padded, 'base64').toString('utf8')
}

export function signToken(payload) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const exp = Math.floor(Date.now() / 1000) + CONFIG.tokenTtlSeconds
  const body = base64UrlEncode(JSON.stringify({ ...payload, exp }))
  const data = `${header}.${body}`
  const sig = crypto
    .createHmac('sha256', CONFIG.jwtSecret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
  return `${data}.${sig}`
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const data = `${header}.${body}`
  const expectedSig = crypto
    .createHmac('sha256', CONFIG.jwtSecret)
    .update(data)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  const sigBuf = Buffer.from(sig)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length) return null
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null

  try {
    const parsed = JSON.parse(base64UrlDecode(body))
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export class ValidationError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

export function cleanString(val, fieldName, { required = false, min = 0, max = 500 } = {}) {
  if (val === undefined || val === null || String(val).trim() === '') {
    if (required) throw new ValidationError(`${fieldName} is required`)
    return ''
  }
  const str = String(val).trim()
  if (str.length < min) {
    throw new ValidationError(`${fieldName} must be at least ${min} characters`)
  }
  if (str.length > max) {
    throw new ValidationError(`${fieldName} must be at most ${max} characters`)
  }
  return str
}

export function cleanEmail(val) {
  const email = cleanString(val, 'Email', { required: true, max: 160 }).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError('Please enter a valid email address')
  }
  return email
}

export function cleanNumber(val, fieldName, { required = false, min = 0, max = 10000000 } = {}) {
  if (val === undefined || val === null || val === '') {
    if (required) throw new ValidationError(`${fieldName} is required`)
    return null
  }
  const num = Number(val)
  if (!Number.isFinite(num)) {
    throw new ValidationError(`${fieldName} must be a valid number`)
  }
  if (num < min || num > max) {
    throw new ValidationError(`${fieldName} must be between ${min} and ${max}`)
  }
  return num
}

export function cleanEnum(val, fieldName, allowed, fallback) {
  if (val === undefined || val === null || val === '') {
    if (fallback !== undefined) return fallback
    throw new ValidationError(`${fieldName} is required`)
  }
  if (!allowed.includes(val)) {
    throw new ValidationError(`${fieldName} must be one of: ${allowed.join(', ')}`)
  }
  return val
}
