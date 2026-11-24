<template>
  <div>
    <PageBanner class="album-library-banner" :title="sort === 'random' ? 'Random Albums' : 'Albums'" eyebrow="ALBUM LIBRARY">
      <div class="album-library-banner-controls d-flex flex-wrap align-items-center justify-content-between gap-3">
        <ul class="nav-underlined mb-0">
          <li v-for="{ value, text } in options" :key="value">
            <router-link :to="{ name: 'albums', params: { sort: value }}">
              {{ text }}
            </router-link>
          </li>
        </ul>
        <LibraryViewToggle v-model="mainStore.albumListView" />
      </div>
    </PageBanner>
    <div v-if="sort === 'a-z'" class="album-alphabetical">
      <nav class="album-index" aria-label="Jump to albums by title">
        <button
          v-for="letter in alphabet"
          :key="letter"
          type="button"
          :disabled="!hasMore && !albumGroups.has(letter)"
          :aria-label="`Jump to ${letter}`"
          @click="jumpToLetter(letter)"
        >
          {{ letter }}
        </button>
      </nav>
      <div class="album-sections">
        <section v-for="[letter, items] in albumGroups" :key="letter" class="album-letter-section mb-4">
          <h2 :id="`album-letter-${letter}`" class="h3 mb-3" tabindex="-1">
            {{ letter }}
          </h2>
          <AlbumList :items="items" :list-view="mainStore.albumListView" />
        </section>
        <p class="visually-hidden" role="status">
          {{ jumpStatus }}
        </p>
      </div>
    </div>
    <AlbumList v-else :items="albums" :list-view="mainStore.albumListView" />
    <EmptyIndicator v-if="!loading && albums.length === 0" />
    <InfiniteLoader :loading="loading" :has-more="hasMore" @load-more="loadMore" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import AlbumList from './AlbumList.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Album, AlbumSort } from '@/shared/api'

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  const pageSize = 50

  export default defineComponent({
    components: {
      AlbumList,
      LibraryViewToggle,
      PageBanner,
    },
    props: {
      sort: { type: String, default: 'recently-added' },
    },
    setup() {
      return { mainStore: useMainStore() }
    },
    data() {
      return {
        albums: [] as Album[],
        loading: true,
        hasMore: true,
        pageRequest: null as Promise<void> | null,
        jumpRequest: 0,
        jumpStatus: '',
        alphabet,
      }
    },
    computed: {
      albumGroups(): Map<string, Album[]> {
        const groups = new Map<string, Album[]>()
        for (const album of this.albums) {
          const initial = album.name.trimStart().normalize('NFD').charAt(0).toUpperCase()
          const letter = alphabet.includes(initial) ? initial : '#'
          const group = groups.get(letter)
          if (group) group.push(album)
          else groups.set(letter, [album])
        }
        return new Map(['#', ...alphabet].filter(letter => groups.has(letter)).map(letter => [letter, groups.get(letter)!]))
      },
      options() {
        return [
          { text: 'Recently added', value: 'recently-added' },
          { text: 'Recently played', value: 'recently-played' },
          { text: 'Most played', value: 'most-played' },
          { text: 'A-Z', value: 'a-z' },
          { text: 'Random', value: 'random' },
        ]
      }
    },
    deactivated() {
      this.jumpRequest++
      this.jumpStatus = ''
    },
    methods: {
      loadMore() {
        if (this.pageRequest) return this.pageRequest
        if (!this.hasMore) return

        this.loading = true
        this.pageRequest = this.$api.getAlbums(this.sort as AlbumSort, pageSize, this.albums.length)
          .then(albums => {
            this.albums.push(...albums)
            this.hasMore = albums.length >= pageSize
          }, error => {
            this.hasMore = false
            throw error
          })
          .finally(() => {
            this.pageRequest = null
            this.loading = false
          })
        return this.pageRequest
      },
      async jumpToLetter(letter: string) {
        const request = ++this.jumpRequest
        this.jumpStatus = this.albumGroups.has(letter) ? '' : `Looking for albums starting with ${letter}.`

        try {
          while (request === this.jumpRequest && this.hasMore && !this.albumGroups.has(letter)) {
            await this.loadMore()
          }
        } catch (error) {
          if (request === this.jumpRequest) this.jumpStatus = `Could not load albums starting with ${letter}.`
          throw error
        }

        await this.$nextTick()
        if (request !== this.jumpRequest) return

        const heading = document.getElementById(`album-letter-${letter}`)
        if (heading) {
          this.jumpStatus = ''
          heading.focus({ preventScroll: true })
          heading.scrollIntoView({ block: 'start' })
        } else {
          this.jumpStatus = `No albums start with ${letter}.`
        }
      },
    }
  })
</script>
<style scoped>
  .album-library-banner :deep(.banner-copy) { width: 100%; }
  .album-library-banner-controls { position: relative; z-index: 2; margin-top: 14px; }
  .album-alphabetical {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: .75rem;
  }
  .album-sections { grid-area: 1 / 1; }
  .album-letter-section h2 { scroll-margin-top: 1rem; }
  .album-index {
    --album-index-top: 8px;
    position: sticky;
    top: var(--album-index-top);
    z-index: 4;
    grid-area: 1 / 2;
    align-self: start;
    display: flex;
    flex-direction: column;
    width: 2rem;
    height: calc(100dvh - var(--album-index-top) - var(--player-clearance, 92px));
    overflow-y: auto;
    scrollbar-width: thin;
    border: 1px solid var(--bs-border-color);
    border-radius: .75rem;
    background: var(--app-background);
  }
  .album-index button {
    flex: 1 0 0;
    min-height: 1rem;
    padding: 0;
    border: 0;
    color: var(--bs-body-color);
    background: transparent;
    font: inherit;
    font-size: .875rem;
    font-weight: 600;
    line-height: 1;
  }
  .album-index button:enabled:hover,
  .album-index button:focus-visible {
    color: #fff;
    background: var(--app-accent-dark);
    outline-offset: -2px;
  }
  .album-index button:disabled { opacity: .4; }
</style>
