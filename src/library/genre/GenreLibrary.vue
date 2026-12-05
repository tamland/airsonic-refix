<template>
  <div>
    <PageBanner class="sort-banner" :title="$t('genres')" :eyebrow="$t('genreLibrary')">
      <div v-if="!loading" class="d-flex flex-wrap gap-2 mt-3">
        <BannerCountPill icon="stack" label="genreCount" :count="items.length" />
      </div>
      <div class="sort-banner-controls d-flex flex-wrap align-items-center justify-content-between gap-3">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{ name: 'genres', params: { sort: 'a-z' } }">
              {{ $t('aZ') }}
            </router-link>
          </li>
          <li>
            <router-link :to="{ name: 'genres', params: { sort: 'most-albums' } }">
              {{ $t('mostAlbums') }}
            </router-link>
          </li>
        </ul>
        <LibraryViewToggle v-model="mainStore.genreListView" />
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="loading">
      <AlphabeticalSections
        v-if="sortedItems.length > 0"
        v-slot="{ items: genres }"
        :items="sortedItems"
        :ungrouped="sort !== 'a-z'"
        :label="$t('jumpToGenresByName')"
        item-name="genres"
      >
        <Tiles square :list-view="mainStore.genreListView">
          <Tile v-for="item in genres" :key="item.id"
                :to="{name: 'genre', params: { id: item.id } }"
                :title="item.name" overlay-caption tint-artwork>
            <template #artwork>
              <ArtworkMosaic :cache-id="`genre:${item.id}`" :load="() => loadArtwork(item)" />
            </template>
            <template #text>
              {{ $tc('albumCount', item.albumCount) }} •
              {{ $tc('trackCount', item.trackCount) }}
            </template>
          </Tile>
        </Tiles>
      </AlphabeticalSections>
      <EmptyIndicator v-else />
    </ContentLoader>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import AlphabeticalSections from '@/library/AlphabeticalSections.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import BannerCountPill from '@/shared/components/BannerCountPill.vue'
  import ArtworkMosaic from '@/shared/components/ArtworkMosaic.vue'
  import type { GenreSummary } from '@/shared/api'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: { AlphabeticalSections, ArtworkMosaic, BannerCountPill, LibraryViewToggle, PageBanner },
    props: {
      sort: { type: String, default: 'a-z' },
    },
    setup() {
      return { mainStore: useMainStore() }
    },
    data() {
      return {
        loading: true,
        items: [] as GenreSummary[],
      }
    },
    computed: {
      sortedItems(): GenreSummary[] {
        return this.sort === 'a-z'
          ? orderBy(this.items, 'name')
          : orderBy(this.items, 'albumCount', 'desc')
      },
    },
    async created() {
      this.items = await this.$api.getGenres()
      this.loading = false
    },
    methods: {
      async loadArtwork({ id, albumCount }: GenreSummary) {
        const offsets = new Set<number>()
        while (offsets.size < Math.min(4, albumCount)) {
          offsets.add(Math.floor(Math.random() * albumCount))
        }

        const results = await Promise.allSettled(
          Array.from(offsets, offset => this.$api.getAlbumsByGenre(id, 1, offset))
        )
        const albums = results.flatMap(result => result.status === 'fulfilled' ? result.value : [])
        const covers = [...new Set(albums.flatMap(album => album.image ? [album.image] : []))]
        if (covers.length) {
          return covers
        }

        // Track genres can exist without matching album-level genre metadata.
        const tracks = await this.$api.getTracksByGenre(id, 50)
        const trackCovers = [...new Set(tracks.flatMap(track => track.image ? [track.image] : []))]
        if (trackCovers.length) {
          return trackCovers.slice(0, 4)
        }
        if (results.length && results.every(result => result.status === 'rejected')) {
          throw results[0].reason
        }
        return []
      },
    },
  })
</script>
<style scoped>
  .sort-banner :deep(.banner-copy) { width: 100%; }
  .sort-banner-controls { margin-top: 14px; }
</style>
