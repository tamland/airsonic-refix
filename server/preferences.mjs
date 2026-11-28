import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import preferenceKeys from '../src/shared/preferenceKeys.json' with { type: 'json' }

const keys = new Set(preferenceKeys)
const endpoint = '/_refix/preferences'

class RequestError extends Error {
  constructor(status) {
    super()
    this.status = status
  }
}

async function readBody(request) {
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new RequestError(415)
  }
  const chunks = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length
    if (size > 8192) throw new RequestError(413)
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    throw new RequestError(400)
  }
}

function entries(values = {}) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) throw new RequestError(400)
  return Object.entries(values).map(([key, value]) => {
    if (!keys.has(key) || (value !== null && (typeof value !== 'string' || value.length > 64))) {
      throw new RequestError(400)
    }
    return [key, value]
  })
}

async function authenticate(server, auth) {
  const { username, salt, hash, password } = auth ?? {}
  if (typeof username !== 'string' || !username || username.length > 256) throw new RequestError(401)

  const query = new URLSearchParams({ u: username, v: '1.15.0', c: 'airsonic-refix', f: 'json' })
  if (typeof salt === 'string' && salt && typeof hash === 'string' && hash) {
    query.set('s', salt)
    query.set('t', hash)
  } else if (typeof password === 'string' && password) {
    query.set('p', password)
  } else {
    throw new RequestError(401)
  }

  let result
  try {
    const response = await fetch(`${server}/rest/ping?${query}`, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    })
    if (response.status === 401 || response.status === 403) throw new RequestError(401)
    if (!response.ok) throw new RequestError(502)
    result = (await response.json())['subsonic-response']
  } catch (error) {
    throw error instanceof RequestError ? error : new RequestError(502)
  }
  if (result?.status !== 'ok') throw new RequestError(401)
  return username
}

export function createPreferencesHandler({ serverUrl, databasePath }) {
  let server
  if (serverUrl) {
    const url = new URL(serverUrl)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
      throw new Error('SERVER_URL must be an HTTP(S) Subsonic base URL')
    }
    server = url.href.replace(/\/+$/, '')
  }
  let database
  if (server) {
    mkdirSync(dirname(databasePath), { recursive: true })
    database = new DatabaseSync(databasePath, { timeout: 5000 })
    database.exec(`
      CREATE TABLE IF NOT EXISTS preferences (
        server TEXT NOT NULL,
        username TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT,
        PRIMARY KEY (server, username, key)
      ) STRICT;
    `)
  }
  const read = database?.prepare('SELECT key, value FROM preferences WHERE server = ? AND username = ?')
  const seed = database?.prepare('INSERT OR IGNORE INTO preferences VALUES (?, ?, ?, ?)')
  const write = database?.prepare(`
    INSERT INTO preferences VALUES (?, ?, ?, ?)
    ON CONFLICT (server, username, key) DO UPDATE SET value = excluded.value
  `)

  return async (request, response, next) => {
    if (request.url?.split('?')[0] !== endpoint) return next()
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json')
    try {
      if (!server) throw new RequestError(503)
      if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST')
        throw new RequestError(405)
      }
      const body = await readBody(request)
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RequestError(400)
      const initial = entries(body.initial)
      const changes = entries(body.changes)
      const username = await authenticate(server, body.auth)
      if (initial.length || changes.length) {
        database.exec('BEGIN IMMEDIATE')
        try {
          for (const [key, value] of initial) seed.run(server, username, key, value)
          for (const [key, value] of changes) write.run(server, username, key, value)
          database.exec('COMMIT')
        } catch (error) {
          database.exec('ROLLBACK')
          throw error
        }
      }
      response.end(JSON.stringify(Object.fromEntries(read.all(server, username).map(row => [row.key, row.value]))))
    } catch (error) {
      response.statusCode = error instanceof RequestError ? error.status : 500
      if (response.statusCode === 500) console.error('Preferences database error', error)
      response.end('{}')
    }
  }
}
