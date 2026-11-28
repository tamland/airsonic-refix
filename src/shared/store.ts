import { defineStore } from 'pinia'
import { computed } from 'vue'
import { getPreference, setPreference } from './preferences'

function listViewPreference(key: string) {
  return computed({
    get: () => getPreference(key) === 'true',
    set: (value: boolean) => setPreference(key, String(value)),
  })
}

export const useMainStore = defineStore('main', {
  state: () => ({
    isAdmin: false,
    userManagementUnsupported: false,
    isScanning: false,
    isLoggedIn: false,
    username: null as null | string,
    server: null as null | string,
    error: null as null | Error,
    menuVisible: false,
    albumListView: listViewPreference('settings.albumListView'),
    artistListView: listViewPreference('settings.artistListView'),
    genreListView: listViewPreference('settings.genreListView'),
    playlistListView: listViewPreference('settings.playlistListView'),
    artistAlbumSortOrder: computed({
      get: (): 'desc' | 'asc' => getPreference('settings.artistAlbumSortOrder') === 'asc' ? 'asc' : 'desc',
      set: (value: 'desc' | 'asc') => setPreference('settings.artistAlbumSortOrder', value),
    })
  }),
  actions: {
    setError(error: Error) {
      this.error = error
    },
    clearError() {
      this.error = null
    },
    setLoginSuccess(username: string, server: string) {
      this.isLoggedIn = true
      this.username = username
      this.server = server
    },
    showMenu() {
      this.menuVisible = true
    },
    hideMenu() {
      this.menuVisible = false
    },
    toggleArtistAlbumSortOrder() {
      this.artistAlbumSortOrder = this.artistAlbumSortOrder === 'asc' ? 'desc' : 'asc'
    }
  },
})
