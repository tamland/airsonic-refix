<template>
  <div class="discover-home">
    <ContentLoader :loading="loading">
      <PageBanner :title="greeting" :eyebrow="$t('whereWordsFailMusicSpeaks')" large />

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

      <section v-if="result.random.length" class="home-section">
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
  import { defineComponent } from 'vue'
  import AlbumList from '@/library/album/AlbumList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Album, GenreSummary } from '@/shared/api'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: { AlbumList, PageBanner },
    data() {
      return {
        loading: true as boolean,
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
        return Object.values(this.result).every(items => items.length === 0)
      },
      greeting(): string {
        const hour = new Date().getHours()
        if (hour >= 5 && hour < 12) return this.$t('goodMorning')
        if (hour >= 12 && hour < 17) return this.$t('goodAfternoon')
        if (hour >= 17 && hour < 22) return this.$t('goodEvening')
        return this.$t('welcomeBack')
      }
    },
    created() {
      const size = 18
      this.$api.getAlbums('recently-added', size).then(result => { this.result['recently-added'] = result })
      this.$api.getAlbums('recently-played', size).then(result => { this.result['recently-played'] = result; this.loading = false })
      this.$api.getAlbums('most-played', size).then(result => { this.result['most-played'] = result })
      this.$api.getAlbums('random', size).then(result => { this.result.random = result })
      this.$api.getGenres().then(result => { this.result.genres = orderBy(result, 'albumCount', 'desc') })
    },
  })
</script>

<style lang="scss">
  .discover-home { padding: 8px var(--discover-inline-padding, 0px) 30px; color: #f6f7ff; }
  .home-section { margin: 0 0 26px; }
  .section-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 10px; }
  .section-heading h2 { font-size: 1.75rem; font-weight: 600; letter-spacing: -.03em; margin: 0; color: #f5f6ff; }
  .section-title-capitalized:lang(en) { text-transform: capitalize; }
  .discover-home a.nav-pill-neutral { display: inline-flex; align-items: center; gap: .35rem; }
  .section-heading > a { white-space: nowrap; }
  @media (max-width: 767px) {
    .discover-home { padding-bottom: 24px; }
  }
</style>
