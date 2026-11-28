import { shallowRef } from 'vue'
import { config } from './config'
import preferenceKeys from './preferenceKeys.json'

type Preferences = Record<string, string | null>
type Credentials = { username: string, salt: string, hash: string, password?: string }

const values = shallowRef<Preferences>({})
const legacyOwnerKey = 'preferences.legacyOwner'
export const preferenceStorageError = shallowRef<Error | null>(null)
let credentials: Credentials | undefined
let changes: Preferences = {}
let timer: ReturnType<typeof setTimeout> | undefined
let writing: Promise<void> | undefined

function accountKey(server: string, username: string) {
  return JSON.stringify([new URL(server, window.location.origin).href.replace(/\/+$/, ''), username])
}

async function requestPreferences(auth: Credentials, update: { initial?: Preferences, changes?: Preferences }) {
  const response = await fetch('/_refix/preferences', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ auth, ...update }),
    keepalive: true,
  })
  if (!response.ok) throw new Error(`Could not access server preferences (HTTP ${response.status})`)
  const result = await response.json()
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Invalid response from the server preferences endpoint')
  }
  return result as Preferences
}

function reportError(error: unknown) {
  preferenceStorageError.value = error instanceof Error ? error : new Error(String(error))
}

export async function loadPreferences(server: string, auth: Credentials) {
  const previousUsername = localStorage.getItem('username')
  const previousServer = localStorage.getItem('server') || config.serverUrl
  const legacy = Object.fromEntries(preferenceKeys.flatMap(key => {
    const value = localStorage.getItem(key)
    return value === null ? [] : [[key, value]]
  }))
  let owner = localStorage.getItem(legacyOwnerKey)
  if (!owner && previousUsername && previousServer && Object.keys(legacy).length) {
    owner = accountKey(previousServer, previousUsername)
    localStorage.setItem(legacyOwnerKey, owner)
  }

  const ownsLegacy = owner === accountKey(server, auth.username)
  const loginLanguage = getPreference('ui.language') ?? (!owner ? legacy['ui.language'] : null)
  const initial = ownsLegacy ? { ...legacy } : {}
  if (loginLanguage && initial['ui.language'] === undefined) initial['ui.language'] = loginLanguage
  values.value = initial

  if (!config.preferencesEnabled) return
  credentials = auth
  try {
    values.value = await requestPreferences(auth, { initial })
    if (ownsLegacy) {
      for (const key of preferenceKeys) localStorage.removeItem(key)
      localStorage.removeItem(legacyOwnerKey)
    } else if (!owner) {
      localStorage.removeItem('ui.language')
    }
  } catch (error) {
    reportError(error)
  }
}

export function getPreference(key: string) {
  return values.value[key] ?? null
}

export function setPreference(key: string, value: string | null) {
  if (getPreference(key) === value) return
  values.value = { ...values.value, [key]: value }
  if (!credentials) return
  changes[key] = value
  clearTimeout(timer)
  timer = setTimeout(() => { flushPreferences() }, 200)
}

export async function flushPreferences() {
  clearTimeout(timer)
  if (writing) await writing
  const auth = credentials
  if (!auth || !Object.keys(changes).length) return

  const update = changes
  changes = {}
  const write = requestPreferences(auth, { changes: update })
    .then(() => { preferenceStorageError.value = null })
    .catch(error => {
      changes = { ...update, ...changes }
      reportError(error)
    })
  writing = write
  await write
  if (writing === write) writing = undefined
}

window.addEventListener('pagehide', () => { flushPreferences() })
