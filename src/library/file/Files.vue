<template>
  <div>
    <PageBanner :title="$t('files')" />
    <div class="directory-browser">
      <nav class="directory-folders border rounded p-2" :aria-label="$t('folders')">
        <h2 class="h6 px-2 pt-2">
          <RouterLink v-if="path" :to="folderLocation('')">
            {{ $t('folders') }}
          </RouterLink>
          <template v-else>
            {{ $t('folders') }}
          </template>
        </h2>
        <ul class="nav nav-pills flex-column">
          <li v-for="folder in folders" :key="folder.path" class="nav-item">
            <RouterLink
              :to="folderLocation(folder.path)"
              class="nav-link d-flex align-items-center gap-2 py-1 text-break"
              :class="{ active: folder.path === path }"
              :style="{ paddingInlineStart: `${0.5 + folder.depth * 0.85}rem` }"
            >
              <Icon icon="folder" class="flex-shrink-0" />
              {{ folder.name }}
            </RouterLink>
          </li>
        </ul>
        <button v-if="failedAncestor !== undefined" class="btn btn-link btn-sm" @click="loadDirectory(failedAncestor)">
          {{ $t('retryLoadingFolders') }}
        </button>
      </nav>

      <section class="directory-content" :aria-label="directoryName || $t('folderContents')">
        <div v-if="directories[path]?.failed" role="alert">
          {{ $t('couldNotLoadThisDirectory') }}
          <button class="btn btn-link btn-sm" @click="loadDirectory(path)">
            {{ $t('retry') }}
          </button>
        </div>
        <ContentLoader v-else :loading="!item">
          <template v-if="item">
            <ul v-if="item.directories.length" class="list-group mb-3">
              <li v-for="folder in item.directories" :key="folder.id" class="list-group-item p-0">
                <RouterLink :to="folderLocation(childPath(path, folder.id))" class="d-flex align-items-center gap-2 p-2 text-break">
                  <Icon icon="folder" class="flex-shrink-0" />
                  {{ folder.name }}
                </RouterLink>
              </li>
            </ul>
            <BaseTable v-if="item.tracks.length">
              <BaseTableHead />
              <tbody class="text-break">
                <tr
                  v-for="track in item.tracks" :key="track.id"
                  :class="{ active: track.id === playerStore.trackId }"
                  @click="playTrack(track)"
                >
                  <CellTrackNumber :active="track.id === playerStore.trackId && playerStore.isPlaying" :value="track.track" />
                  <CellTitle :track="track" />
                  <CellActions :track="track" />
                </tr>
              </tbody>
            </BaseTable>
            <p v-if="!item.directories.length && !item.tracks.length" class="text-body-secondary">
              {{ $t('thisDirectoryIsEmpty') }}
            </p>
          </template>
        </ContentLoader>
      </section>
    </div>
  </div>
</template>

<script lang="ts">
  import { defineComponent } from 'vue'
  import { Directory, Track } from '@/shared/api'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import BaseTable from '@/library/track/BaseTable.vue'
  import BaseTableHead from '@/library/track/BaseTableHead.vue'
  import CellTrackNumber from '@/library/track/CellTrackNumber.vue'
  import CellTitle from '@/library/track/CellTitle.vue'
  import CellActions from '@/library/track/CellActions.vue'
  import { orderBy } from 'lodash-es'
  import { usePlayerStore } from '@/player/store'

  interface Folder {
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
      BaseTableHead,
      CellTrackNumber,
      CellTitle,
      CellActions,
    },
    props: {
      path: { type: String, default: '' },
    },
    setup() {
      return { playerStore: usePlayerStore() }
    },
    data() {
      return {
        directories: Object.create(null) as Record<string, DirectoryState | undefined>,
      }
    },
    computed: {
      branch(): string[] {
        const segments = this.path ? this.path.split('/') : []
        return ['', ...segments.map((_, index) => segments.slice(0, index + 1).join('/'))]
      },
      folders(): Folder[] {
        const folders: Folder[] = []
        const addChildren = (parentPath: string, depth: number) => {
          for (const child of this.directories[parentPath]?.item?.directories ?? []) {
            const path = this.childPath(parentPath, child.id)
            folders.push({ name: child.name, path, depth })
            if (this.branch[depth + 1] === path) {
              addChildren(path, depth + 1)
            }
          }
        }
        addChildren('', 0)
        return folders
      },
      item(): Directory | undefined {
        return this.directories[this.path]?.item
      },
      directoryName(): string {
        return this.folders.find(folder => folder.path === this.path)?.name || this.item?.name || this.path
      },
      failedAncestor(): string | undefined {
        return this.branch.slice(0, -1).find(path => this.directories[path]?.failed)
      },
    },
    watch: {
      branch: {
        immediate: true,
        handler(paths: string[]) {
          for (const path of paths) {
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
        } catch {
          this.directories[path] = { failed: true }
        }
      },
      childPath(path: string, id: string) {
        return path ? `${path}/${id}` : String(id)
      },
      folderLocation(path: string) {
        return { name: 'files', params: { path: path ? path.split('/') : [] } }
      },
      async playTrack(track: Track) {
        if (track.id === this.playerStore.trackId) {
          if (this.playerStore.isPlaying) return this.playerStore.pause()
          await this.playerStore.resume()
        } else {
          const tracks = this.item?.tracks ?? []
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
    display: grid;
    grid-template-columns: minmax(12rem, 16rem) minmax(0, 1fr);
    align-items: start;
    gap: 1rem;
  }

  .directory-folders {
    max-height: 65vh;
    overflow: auto;
  }

  @media (max-width: 767px) {
    .directory-browser {
      grid-template-columns: minmax(0, 1fr);
    }

    .directory-folders {
      max-height: 35vh;
    }
  }
</style>
