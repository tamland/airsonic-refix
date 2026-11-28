<template>
  <div :class="{ 'collection-page': !isLibrarySearch }">
    <PageBanner :class="{ 'library-search-banner': isLibrarySearch }" :title="searchTitle" :eyebrow="$t('searchResults')">
      <template #title-suffix>
        {{ ' ' }}<em>{{ query }}</em>
      </template>
      <div v-if="hasLoaded" class="d-flex flex-wrap gap-2 mt-3">
        <BannerCountPill
          v-for="pill in countPills"
          :key="pill.label"
          :icon="pill.icon"
          :label="pill.label"
          :count="pill.count"
          :display-count="pill.displayCount"
        />
      </div>
      <router-link
        v-if="type && !isLibrarySearch"
        class="nav-pill-neutral mt-3"
        :to="{name: 'search', params: {type: ''}, query: { ...$route.query, sort: undefined }}"
      >
        <Icon icon="search" aria-hidden="true" /> {{ $t('searchResults') }}
      </router-link>
      <div v-if="isLibrarySearch" class="library-search-controls d-flex flex-wrap align-items-center justify-content-between gap-3">
        <ul class="nav-underlined mb-0">
          <li v-for="option in sortOptions" :key="option.value">
            <router-link
              v-slot="{ href, navigate }"
              :to="{ name: 'search', params: { type }, query: { ...$route.query, sort: option.value } }"
              custom
            >
              <a :href="href" :class="{ active: sort === option.value }" :aria-current="sort === option.value ? 'page' : undefined" @click="navigate">
                {{ $t(option.label) }}
              </a>
            </router-link>
          </li>
        </ul>
        <LibraryViewToggle v-if="type === 'album'" v-model="mainStore.albumListView" />
        <LibraryViewToggle v-else v-model="mainStore.artistListView" />
      </div>
    </PageBanner>

    <template v-if="isLibrarySearch && hasLoaded">
      <AlphabeticalSections
        v-if="type === 'album' && sortedAlbums.length"
        v-slot="{ items }"
        :items="sortedAlbums"
        :label="$t('jumpToAlbumsByTitle')"
        item-name="albums"
      >
        <AlbumList :items="items" :list-view="mainStore.albumListView" />
      </AlphabeticalSections>
      <template v-if="type === 'artist' && sortedArtists.length">
        <AlphabeticalSections
          v-if="sort === 'a-z'"
          v-slot="{ items }"
          :items="sortedArtists"
          :label="$t('jumpToArtistsByName')"
          item-name="artists"
        >
          <ArtistList :items="items" :list-view="mainStore.artistListView" />
        </AlphabeticalSections>
        <ArtistList v-else :items="sortedArtists" :list-view="mainStore.artistListView" />
      </template>
    </template>

    <section v-if="!isLibrarySearch && result.albums.length" class="collection-section">
      <div class="collection-heading">
        <h2>{{ $t('albums') }}</h2>
        <router-link
          v-if="!type"
          class="nav-pill-neutral"
          :to="{name: 'search', params: {type: 'album'}, query: $route.query}"
        >
          <Icon icon="album" aria-hidden="true" /> {{ $t('seeAll') }}
        </router-link>
      </div>
      <AlbumList :items="result.albums" :carousel="!type" fill-empty-slots />
    </section>

    <section v-if="!isLibrarySearch && result.artists.length" class="collection-section">
      <div class="collection-heading">
        <h2>{{ $t('artists') }}</h2>
        <router-link
          v-if="!type"
          class="nav-pill-neutral"
          :to="{name: 'search', params: {type: 'artist'}, query: $route.query}"
        >
          <Icon icon="artist" aria-hidden="true" /> {{ $t('seeAll') }}
        </router-link>
      </div>
      <ArtistList :items="result.artists" :carousel="!type" fill-empty-slots />
    </section>

    <section v-if="result.tracks.length" class="collection-section">
      <div class="collection-heading">
        <h2>{{ $t('tracks') }}</h2>
        <router-link
          v-if="!type"
          class="nav-pill-neutral"
          :to="{name: 'search', params: {type: 'track'}, query: $route.query}"
        >
          <Icon icon="song" aria-hidden="true" /> {{ $t('seeAll') }}
        </router-link>
      </div>
      <TrackList :tracks="result.tracks" show-artwork />
    </section>

    <EmptyIndicator v-if="!loading && !hasMore && !hasResult" :label="$t('noResults')" />

    <InfiniteLoader
      v-if="loading || hasMore"
      :key="searchKey"
      :loading="loading"
      :has-more="hasMore"
      @load-more="loadMore"
    />
  </div>
</template>

<script lang="ts">
  import { defineComponent } from 'vue'
  import { orderBy } from 'lodash-es'
  import AlphabeticalSections from '@/library/AlphabeticalSections.vue'
  import AlbumList from '@/library/album/AlbumList.vue'
  import ArtistList from '@/library/artist/ArtistList.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import BannerCountPill from '@/shared/components/BannerCountPill.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import type { SearchResult } from '@/shared/api'
  import { useMainStore } from '@/shared/store'

  const pageSize = 20
  const categories = [
    { type: 'artist', resultKey: 'artists', icon: 'artist', label: 'artistCount' },
    { type: 'album', resultKey: 'albums', icon: 'album', label: 'albumCount' },
    { type: 'track', resultKey: 'tracks', icon: 'song', label: 'trackCount' },
  ] as const

  export default defineComponent({
    components: { AlbumList, AlphabeticalSections, ArtistList, BannerCountPill, LibraryViewToggle, TrackList, PageBanner },
    props: {
      query: { type: String, required: true },
      type: { type: String, default: null },
      sort: { type: String, default: 'a-z' },
    },
    setup() {
      return { mainStore: useMainStore() }
    },
    data() {
      return {
        result: { albums: [], artists: [], tracks: [] } as SearchResult,
        loading: false,
        offset: 0,
        hasMore: true,
        hasLoaded: false,
        searchKey: 0,
      }
    },
    computed: {
      searchTitle(): string {
        if (this.type === 'album') return this.$t('albumSearchTitle')
        if (this.type === 'artist') return this.$t('artistSearchTitle')
        return this.$t('searchTitle')
      },
      isLibrarySearch(): boolean {
        return this.type === 'album' || this.type === 'artist'
      },
      sortOptions() {
        const options = [{ value: 'a-z', label: 'aZ' }]
        if (this.type === 'artist') options.push({ value: 'most-albums', label: 'mostAlbums' })
        return options
      },
      sortedAlbums() {
        return orderBy(this.result.albums, 'name')
      },
      sortedArtists() {
        return this.sort === 'a-z'
          ? orderBy(this.result.artists, 'name')
          : orderBy(this.result.artists, 'albumCount', 'desc')
      },
      countPills() {
        return categories.filter(category => !this.type || this.type === category.type).map(category => {
          const count = this.result[category.resultKey].length
          const mayHaveMore = this.type ? this.hasMore : count >= pageSize
          return { ...category, count, displayCount: mayHaveMore ? `${count}+` : count }
        })
      },
      searchParams() {
        return [this.query, this.type]
      },
      hasResult(): boolean {
        return Object.values(this.result).some(items => items.length)
      },
    },
    watch: {
      searchParams() {
        this.searchKey += 1
        this.result = { albums: [], artists: [], tracks: [] }
        this.offset = 0
        this.hasMore = true
        this.hasLoaded = false
        this.loading = false
      },
    },
    methods: {
      async loadMore() {
        if (this.loading || !this.hasMore) return
        const searchKey = this.searchKey
        const { query, type, isLibrarySearch } = this
        this.loading = true
        try {
          do {
            const result = await this.$api.search(query, type, pageSize, this.offset)
            if (searchKey !== this.searchKey) return

            this.result.albums.push(...result.albums)
            this.result.artists.push(...result.artists)
            this.result.tracks.push(...result.tracks)

            const size = result.albums.length + result.artists.length + result.tracks.length
            this.offset += size
            this.hasMore = Boolean(type) && size >= pageSize
            if (!isLibrarySearch) break
          } while (this.hasMore)
          this.hasLoaded = true
        } catch (error) {
          if (searchKey !== this.searchKey) return
          this.hasMore = false
          this.hasLoaded = this.hasResult
          throw error
        } finally {
          if (searchKey === this.searchKey) this.loading = false
        }
      },
    },
  })
</script>

<style src="@/shared/components/collection-page.css"></style>
<style scoped>
  .library-search-banner :deep(.banner-copy) { width: 100%; }
  .library-search-controls { position: relative; z-index: 2; margin-top: 14px; }
</style>
