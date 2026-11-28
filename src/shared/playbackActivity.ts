import { defineStore } from 'pinia'
import { computed, shallowRef, watch } from 'vue'
import { useApi } from '@/shared'
import type { NowPlayingEntry } from './api'
import { getPreference, setPreference } from './preferences'
import { useMainStore } from './store'

export const usePlaybackActivity = defineStore('playbackActivity', () => {
  const api = useApi()
  const main = useMainStore()
  const entries = shallowRef<NowPlayingEntry[]>([])
  const notifications = shallowRef<{ id: number, entry: NowPlayingEntry }[]>([])
  let nextNotificationId = 0

  const showOtherPlayback = computed({
    get: () => getPreference('settings.showOtherPlayback') !== 'false',
    set: (enabled: boolean) => setPreference('settings.showOtherPlayback', String(enabled)),
  })
  const ownUsername = computed(() => main.username?.toLowerCase())
  const otherEntries = computed(() => showOtherPlayback.value
    ? entries.value.filter(entry => entry.username.toLowerCase() !== ownUsername.value)
    : [])

  function dismissNotification(id: number) {
    notifications.value = notifications.value.filter(notification => notification.id !== id)
  }

  watch([() => main.isLoggedIn, () => main.server, ownUsername, showOtherPlayback], ([loggedIn, server, username, enabled], _, onCleanup) => {
    entries.value = []
    notifications.value = []
    if (!loggedIn || !server || !username || !enabled) return

    let active = true
    let timer: number | undefined
    let previousTracks: Set<string> | undefined
    onCleanup(() => {
      active = false
      window.clearTimeout(timer)
    })

    async function refresh() {
      try {
        const current = await api.getNowPlaying()
        if (!active) return
        entries.value = current

        const currentTracks = new Set<string>()
        const newTracks = new Map<string, NowPlayingEntry>()
        for (const entry of current) {
          const listener = entry.username.toLowerCase()
          if (listener === username || !entry.id) continue

          const sessionTrack = JSON.stringify([listener, entry.playerId, entry.id])
          currentTracks.add(sessionTrack)
          if (previousTracks && !previousTracks.has(sessionTrack) && (!entry.state || entry.state === 'playing')) {
            newTracks.set(JSON.stringify([listener, entry.id]), entry)
          }
        }
        previousTracks = currentTracks

        if (newTracks.size) {
          const incoming = [...newTracks.values()].map(entry => ({ id: nextNotificationId++, entry }))
          notifications.value = [...incoming, ...notifications.value]
        }
      } catch {
        // A failed poll does not establish a new playback baseline.
      } finally {
        if (active) timer = window.setTimeout(refresh, 10_000)
      }
    }

    refresh()
  }, { immediate: true, flush: 'sync' })

  return { showOtherPlayback, otherEntries, notifications, dismissNotification }
})
