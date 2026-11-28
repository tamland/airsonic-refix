<template>
  <div class="collection-page">
    <PageBanner :title="query" :eyebrow="$t('searchResults')">
      <div v-if="hasLoaded" class="d-flex flex-wrap gap-2 mt-3">
        <span v-for="pill in countPills" :key="pill.label" class="artwork-banner-pill">
          <Icon :icon="pill.icon" aria-hidden="true" />
          {{ $tc(pill.label, pill.count, pill.displayCount) }}
        </span>
      </div>
      <router-link
        v-if="type"
        class="nav-pill-neutral mt-3"
        :to="{name: 'search', params: {type: ''}, query: $route.query}"
      >
        <Icon icon="search" aria-hidden="true" /> {{ $t('searchResults') }}
      </router-link>
    </PageBanner>

    <section v-if="result.albums.length" class="collection-section">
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

    <section v-if="result.artists.length" class="collection-section">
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
  import AlbumList from '@/library/album/AlbumList.vue'
  import ArtistList from '@/library/artist/ArtistList.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import type { SearchResult } from '@/shared/api'

  const pageSize = 20
  const categories = [
    { type: 'artist', resultKey: 'artists', icon: 'artist', label: 'artistCount' },
    { type: 'album', resultKey: 'albums', icon: 'album', label: 'albumCount' },
    { type: 'track', resultKey: 'tracks', icon: 'song', label: 'trackCount' },
  ] as const

  export default defineComponent({
    components: { AlbumList, ArtistList, TrackList, PageBanner },
    props: {
      query: { type: String, required: true },
      type: { type: String, default: null },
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
        this.loading = true
        try {
          const result = await this.$api.search(this.query, this.type, pageSize, this.offset)
          if (searchKey !== this.searchKey) return

          this.result.albums.push(...result.albums)
          this.result.artists.push(...result.artists)
          this.result.tracks.push(...result.tracks)

          const size = result.albums.length + result.artists.length + result.tracks.length
          this.offset += size
          this.hasMore = Boolean(this.type) && size >= pageSize
          this.hasLoaded = true
        } catch (error) {
          if (searchKey !== this.searchKey) return
          this.hasMore = false
          throw error
        } finally {
          if (searchKey === this.searchKey) this.loading = false
        }
      },
    },
  })
</script>

<style src="@/shared/components/collection-page.css"></style>
<style scoped src="@/shared/components/artwork-banner.css"></style>
