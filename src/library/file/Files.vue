<template>
  <div>
    <PageBanner :title="$t('files')" :eyebrow="$t('fileBrowser')" />
    <div class="directory-browser">
      <section class="border rounded p-2" :aria-label="$t('folders')">
        <template v-for="folder in folders" :key="folder.path">
          <div v-if="folder.depth >= 0" class="folder-row d-grid align-items-center gap-2 py-1 border-bottom" :style="{ paddingInlineStart: `${Math.min(folder.depth, 8) * 0.85}rem` }">
            <button
              type="button"
              class="folder-toggle flex-grow-1 p-2 text-break text-start"
              :aria-expanded="expanded.has(folder.path)"
              @click="toggleFolder(folder.path)"
            >
              <Icon icon="folder" /> {{ folder.name }}
            </button>
            <OverflowMenu class="text-center">
              <DropdownItem
                v-for="action in folderActions" :key="action.method"
                :icon="action.icon" :disabled="queueBusy"
                @click="applyFolderAction(folder.path, action.method)"
              >
                {{ $t(action.label) }}
              </DropdownItem>
              <DropdownItem icon="plus" :disabled="queueBusy" @click="selectPlaylist(folder.path)">
                {{ $t('addToPlaylist') }}
              </DropdownItem>
              <DropdownItem
                v-if="folder.albumId"
                :icon="favouriteStore.albums[folder.albumId] ? 'heart-fill' : 'heart'"
                :aria-pressed="!!favouriteStore.albums[folder.albumId]"
                @click="favouriteStore.toggle('album', folder.albumId)"
              >
                {{ $t('favourite') }}
              </DropdownItem>
            </OverflowMenu>
          </div>
          <template v-if="folder.depth < 0 || expanded.has(folder.path)">
            <div v-if="directories[folder.path]?.failed" role="alert">
              {{ $t('couldNotLoadThisDirectory') }}
              <button class="btn btn-link" @click="loadDirectory(folder.path)">
                {{ $t('retry') }}
              </button>
            </div>
            <ContentLoader v-else :loading="!directories[folder.path]?.item">
              <template v-if="directories[folder.path]?.item">
                <BaseTable v-if="directories[folder.path]!.item!.tracks.length">
                  <colgroup>
                    <col class="track-number-column">
                    <col>
                    <col class="track-actions-column">
                  </colgroup>
                  <tbody class="text-break">
                    <tr
                      v-for="track in directories[folder.path]!.item!.tracks" :key="track.id"
                      :class="{ active: track.id === playerStore.trackId }"
                      @click="playTrack(track, directories[folder.path]!.item!.tracks)"
                    >
                      <CellTrackNumber :active="track.id === playerStore.trackId && playerStore.isPlaying" :value="track.track" />
                      <CellTitle :track="track" />
                      <CellActions :track="track" />
                    </tr>
                  </tbody>
                </BaseTable>
                <p v-if="!directories[folder.path]!.item!.directories.length && !directories[folder.path]!.item!.tracks.length" class="p-2 text-body-secondary">
                  {{ $t('thisDirectoryIsEmpty') }}
                </p>
              </template>
            </ContentLoader>
          </template>
        </template>
        <p v-if="queueFailed" role="alert">
          {{ $t('couldNotLoadThisDirectory') }}
        </p>
      </section>
      <b-modal v-model="showPlaylistSelect" :title="$t('addToPlaylist')" no-footer>
        <div class="list-group list-group-flush">
          <button
            v-for="playlist in playlistStore.playlists" :key="playlist.id"
            type="button" class="list-group-item list-group-item-action text-truncate"
            @click="addFolderToPlaylist(playlist.id)"
          >
            {{ playlist.name }}
          </button>
        </div>
      </b-modal>
    </div>
  </div>
</template>

<script lang="ts">
  import { defineComponent } from 'vue'
  import { Directory, Track } from '@/shared/api'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import BaseTable from '@/library/track/BaseTable.vue'
  import CellTrackNumber from '@/library/track/CellTrackNumber.vue'
  import CellTitle from '@/library/track/CellTitle.vue'
  import CellActions from '@/library/track/CellActions.vue'
  import { orderBy } from 'lodash-es'
  import { useFavouriteStore } from '@/library/favourite/store'
  import { usePlaylistStore } from '@/library/playlist/store'
  import { usePlayerStore } from '@/player/store'

  interface Folder {
    albumId?: string
    name: string
    path: string
    depth: number
  }

  interface DirectoryState {
    item?: Directory
    failed?: boolean
  }

  export default defineComponent({
    components: {
      PageBanner,
      BaseTable,
      CellTrackNumber,
      CellTitle,
      CellActions,
    },
    props: {
      path: { type: String, default: '' },
    },
    setup() {
      return { playerStore: usePlayerStore(), favouriteStore: useFavouriteStore(), playlistStore: usePlaylistStore() }
    },
    data() {
      return {
        folderActions: [
          { method: 'playNow', label: 'play', icon: 'play' },
          { method: 'addToQueue', label: 'addToQueue', icon: 'plus' },
        ] as const,
        expanded: new Set<string>(),
        queueFailed: false,
        queueBusy: false,
        showPlaylistSelect: false,
        playlistFolder: '',
        directories: Object.create(null) as Record<string, DirectoryState | undefined>,
      }
    },
    computed: {
      branch(): string[] {
        const segments = this.path ? this.path.split('/') : []
        return ['', ...segments.map((_, index) => segments.slice(0, index + 1).join('/'))]
      },
      folders(): Folder[] {
        const folders: Folder[] = [{ name: this.$t('folders'), path: '', depth: -2 }]
        const addChildren = (parentPath: string, depth: number) => {
          for (const child of this.directories[parentPath]?.item?.directories ?? []) {
            const path = this.childPath(parentPath, child.id)
            const tracks = this.directories[path]?.item?.tracks
            const albumId = child.albumId || (tracks?.length && tracks.every(track => track.albumId === child.id) ? child.id : undefined)
            folders.push({ name: child.name, path, depth: depth + 1, albumId })
            if (depth === -2 || this.expanded.has(path)) {
              addChildren(path, depth + 1)
            }
          }
        }
        addChildren('', -2)
        return folders
      },
    },
    watch: {
      branch: {
        immediate: true,
        handler(paths: string[]) {
          for (const path of paths) {
            this.expanded.add(path)
            if (!this.directories[path] || this.directories[path]?.failed) {
              this.loadDirectory(path)
            }
          }
        },
      },
    },
    methods: {
      async loadDirectory(path: string) {
        this.directories[path] = {}
        try {
          const item = await this.$api.getDirectory(path)
          this.directories[path] = {
            item: {
              ...item,
              tracks: orderBy(item.tracks, ['track', 'title']),
              directories: orderBy(item.directories, 'name'),
            },
          }
          if (path === '') {
            for (const library of item.directories) {
              if (!this.directories[library.id]) this.loadDirectory(library.id)
            }
          }
        } catch {
          this.directories[path] = { failed: true }
        }
      },
      childPath(path: string, id: string) {
        return path ? `${path}/${id}` : String(id)
      },
      toggleFolder(path: string) {
        if (this.expanded.delete(path)) return
        this.expanded.add(path)
        if (!this.directories[path] || this.directories[path]?.failed) this.loadDirectory(path)
      },
      selectPlaylist(path: string) {
        this.playlistFolder = path
        this.showPlaylistSelect = true
      },
      addFolderToPlaylist(playlistId: string) {
        this.showPlaylistSelect = false
        return this.applyFolderAction(this.playlistFolder, { playlistId })
      },
      async applyFolderAction(path: string, action: 'playNow' | 'addToQueue' | { playlistId: string }) {
        if (this.queueBusy) return
        this.queueBusy = true
        this.queueFailed = false
        const tracks: Track[] = []
        const collect = async(parent: string) => {
          const directory = this.directories[parent]?.item ?? await this.$api.getDirectory(parent)
          tracks.push(...orderBy(directory.tracks, ['track', 'title']))
          for (const child of orderBy(directory.directories, 'name')) {
            await collect(this.childPath(parent, child.id))
          }
        }
        try {
          await collect(path)
          if (!tracks.length) return
          if (typeof action === 'string') {
            await this.playerStore[action](tracks)
          } else {
            await this.playlistStore.addTracks(action.playlistId, tracks.map(track => track.id))
          }
        } catch {
          this.queueFailed = true
        } finally {
          this.queueBusy = false
        }
      },
      async playTrack(track: Track, tracks: Track[]) {
        if (track.id === this.playerStore.trackId) {
          if (this.playerStore.isPlaying) return this.playerStore.pause()
          await this.playerStore.resume()
        } else {
          const index = tracks.findIndex(item => item.id === track.id)
          if (index < 0) return
          await this.playerStore.playTrackList(tracks, index)
        }
        return this.$router.push({ name: 'queue' })
      },
    },
  })
</script>
<style scoped>
  .directory-browser {
    --actions-column-width: 5rem;
    max-height: 65dvh;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-gutter: stable;
  }

  .folder-row {
    grid-template-columns: minmax(0, 1fr) var(--actions-column-width);
  }

  .directory-browser :deep(.table-numbered) {
    table-layout: fixed;
  }

  .track-number-column {
    width: 26px;
  }

  .track-actions-column {
    width: var(--actions-column-width);
  }

  .folder-toggle {
    background: transparent;
    border: 0;
    color: inherit;
  }
</style>
