import { defineStore } from 'pinia'
import { Playlist } from '@/shared/api'
import { orderBy } from 'lodash-es'

interface PlaylistAddition {
  playlistId: string
  playlistName: string
  trackIds: string[]
}

let pendingAddition = Promise.resolve()

export const usePlaylistStore = defineStore('playlist', {
  state: () => ({
    playlists: null as null | Playlist[],
    duplicateAdditions: [] as PlaylistAddition[],
  }),
  actions: {
    load() {
      return this.api.getPlaylists().then(result => {
        this.playlists = orderBy(result, 'createdAt')
      })
    },
    create(name: string, tracks?: string[]) {
      return this.api.createPlaylist(name, tracks).then(result => {
        this.playlists = orderBy(result, 'createdAt')
      })
    },
    async update({ id, name, comment, isPublic }: Playlist) {
      const playlist = this.playlists?.find(x => x.id === id)
      if (playlist) {
        playlist.name = name
        playlist.comment = comment
        playlist.isPublic = isPublic
        await this.api.editPlaylist(id, name, comment, isPublic)
      }
    },
    addTracks(playlistId: string, trackIds: string[], allowDuplicates = false) {
      const addition = pendingAddition.then(async() => {
        if (!allowDuplicates) {
          const playlist = await this.api.getPlaylist(playlistId)
          const existingIds = new Set(playlist.tracks?.map(track => track.id))
          const hasDuplicate = trackIds.some(id => {
            if (existingIds.has(id)) return true
            existingIds.add(id)
            return false
          })

          if (hasDuplicate) {
            this.duplicateAdditions.push({ playlistId, playlistName: playlist.name, trackIds })
            return
          }
        }

        await this.appendTracks(playlistId, trackIds)
      })
      pendingAddition = addition.catch(() => undefined)
      return addition
    },
    async appendTracks(playlistId: string, trackIds: string[]) {
      const playlist = this.playlists?.find(x => x.id === playlistId)
      if (playlist) {
        await this.api.addToPlaylist(playlistId, trackIds)
        playlist.updatedAt = new Date().toISOString()
        playlist.trackCount = (playlist?.trackCount || 0) + trackIds.length
      }
    },
    async removeTrack(playlistId: string, index: number) {
      const playlist = this.playlists?.find(x => x.id === playlistId)
      if (playlist) {
        await this.api.removeFromPlaylist(playlistId, index)
        playlist.updatedAt = new Date().toISOString()
        playlist.trackCount = (playlist?.trackCount || 0) - 1
      }
    },
    async delete(id: string) {
      await this.api.deletePlaylist(id)
      this.playlists = this.playlists!.filter(p => p.id !== id)
    },
  },
})
