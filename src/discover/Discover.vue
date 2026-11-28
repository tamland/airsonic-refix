<template>
  <div class="discover-home">
    <ContentLoader :loading="loading">
      <PageBanner :title="greeting" :eyebrow="$t('whereWordsFailMusicSpeaks')" large>
        <div v-if="libraryCounts" class="d-flex flex-wrap gap-2 mt-3">
          <span class="artwork-banner-pill">{{ $tc('artistCount', libraryCounts.artists) }}</span>
          <span class="artwork-banner-pill">{{ $tc('albumCount', libraryCounts.albums) }}</span>
          <span class="artwork-banner-pill">{{ $tc('trackCount', libraryCounts.tracks) }}</span>
        </div>
      </PageBanner>

      <section v-if="result['recently-added'].length" class="home-section">
        <div class="section-heading">
          <h2>{{ $t('newestAlbums') }}</h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'recently-added'}}">
            {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['recently-added']" carousel position-key="newest" />
      </section>

      <section v-if="result['recently-played'].length" class="home-section">
        <div class="section-heading">
          <h2 class="section-title-capitalized">
            {{ $t('recentlyPlayed') }}
          </h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'recently-played'}}">
            {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['recently-played']" carousel position-key="recently-played" />
      </section>

      <section v-if="albumsPlayedByOthers.length" class="home-section">
        <div class="section-heading">
          <h2>{{ $t('playedByOthersInPastHour') }}</h2>
        </div>
        <AlbumList :items="albumsPlayedByOthers" carousel position-key="played-by-others" />
      </section>

      <section v-if="result['most-played'].length" class="home-section">
        <div class="section-heading">
          <h2 class="section-title-capitalized">
            {{ $t('mostPlayed') }}
          </h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'most-played'}}">
            {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['most-played']" carousel position-key="most-played" />
      </section>

      <section v-if="result.genres.length" class="home-section genre-section">
        <div class="section-heading">
          <h2>{{ $t('browseByGenre') }}</h2>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <router-link
            v-for="genre in result.genres"
            :key="genre.id"
            class="nav-pill-neutral"
            :to="{name: 'genre', params: {id: genre.id}}"
          >
            {{ genre.name }}
          </router-link>
        </div>
      </section>

      <section v-if="result.random.length" class="home-section random-albums-section">
        <div class="section-heading">
          <h2>{{ $t('randomAlbums') }}</h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'random'}}">
            {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result.random" carousel position-key="random" />
      </section>

      <EmptyIndicator v-if="empty" />
    </ContentLoader>
  </div>
</template>

<script lang="ts">
  import { defineComponent, ref } from 'vue'
  import { useTimeoutPoll } from '@vueuse/core'
  import AlbumList from '@/library/album/AlbumList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Album, GenreSummary } from '@/shared/api'
  import { useApi } from '@/shared'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: { AlbumList, PageBanner },
    setup() {
      const api = useApi()
      const albumsPlayedByOthers = ref<Album[]>([])
      useTimeoutPoll(async() => {
        try {
          const albums = await api.getAlbumsPlayedByOthers(18)
          const current = albumsPlayedByOthers.value
          if (albums.length !== current.length || albums.some(album => !current.some(item => item.id === album.id))) {
            albumsPlayedByOthers.value = albums
          }
        } catch {
          // This section is optional on servers without getNowPlaying.
        }
      }, 60_000, { immediate: true })
      return { albumsPlayedByOthers }
    },
    data() {
      return {
        loading: true as boolean,
        libraryCounts: null as { artists: number; albums: number; tracks: number } | null,
        result: {
          'recently-added': [] as Album[],
          'recently-played': [] as Album[],
          'most-played': [] as Album[],
          random: [] as Album[],
          genres: [] as GenreSummary[],
        }
      }
    },
    computed: {
      empty(): boolean {
        return !this.albumsPlayedByOthers.length && Object.values(this.result).every(items => items.length === 0)
      },
      greeting(): string {
        const hour = new Date().getHours()
        if (hour >= 5 && hour < 12) return this.$t('goodMorning')
        if (hour >= 12 && hour < 17) return this.$t('goodAfternoon')
        return this.$t('goodEvening')
      }
    },
    created() {
      Promise.all([this.$api.getArtists(), this.$api.getAlbumAndTrackCounts()])
        .then(([artists, counts]) => { this.libraryCounts = { artists: artists.length, ...counts } })
        .catch(() => { this.libraryCounts = null })
      const size = 18
      this.$api.getAlbums('recently-added', size).then(result => { this.result['recently-added'] = result })
      this.$api.getAlbums('recently-played', size).then(result => { this.result['recently-played'] = result; this.loading = false })
      this.$api.getAlbums('most-played', size).then(result => { this.result['most-played'] = result })
      this.$api.getAlbums('random', size).then(result => { this.result.random = result })
      this.$api.getGenres().then(result => { this.result.genres = orderBy(result, 'albumCount', 'desc') })
    },
  })
</script>

<style scoped src="@/shared/components/artwork-banner.css"></style>
<style lang="scss">
  .discover-home { padding: 8px var(--discover-inline-padding, 0px) 30px; color: #f6f7ff; }
  .home-section { margin: 0 0 26px; }
  .section-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 10px; }
  .genre-section .section-heading { margin-bottom: 32px; }
  .genre-section + .random-albums-section { padding-top: 16px; }
  .section-heading h2 { font-size: 1.75rem; font-weight: 600; letter-spacing: -.03em; margin: 0; color: #f5f6ff; }
  .section-title-capitalized:lang(en) { text-transform: capitalize; }
  .discover-home a.nav-pill-neutral { display: inline-flex; align-items: center; gap: .35rem; }
  .section-heading > a { white-space: nowrap; }
  @media (max-width: 767px) {
    .discover-home { padding-bottom: 24px; }
  }
</style>
