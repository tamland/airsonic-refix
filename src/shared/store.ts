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
    errors: [] as { id: number, error: Pick<Error, 'message' | 'stack'> }[],
    nextErrorId: 0,
    menuVisible: false,
    albumListView: listViewPreference('settings.albumListView'),
    artistListView: listViewPreference('settings.artistListView'),
    genreListView: listViewPreference('settings.genreListView'),
    playlistListView: listViewPreference('settings.playlistListView'),
    radioListView: listViewPreference('settings.radioListView'),
    podcastListView: listViewPreference('settings.podcastListView'),
    artistAlbumSortOrder: computed({
      get: (): 'desc' | 'asc' => getPreference('settings.artistAlbumSortOrder') === 'asc' ? 'asc' : 'desc',
      set: (value: 'desc' | 'asc') => setPreference('settings.artistAlbumSortOrder', value),
    })
  }),
  actions: {
    setError(error: Pick<Error, 'message' | 'stack'>) {
      this.errors.unshift({ id: this.nextErrorId++, error })
    },
    dismissError(id: number) {
      this.errors = this.errors.filter(error => error.id !== id)
    },
    clearErrors() {
      this.errors = []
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
