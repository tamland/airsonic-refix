<template>
  <div>
    <PageBanner class="section-banner" :title="$t('favourites')" :eyebrow="$t('savedMusic')">
      <div class="section-banner-tabs d-flex flex-wrap align-items-center justify-content-between gap-3">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{ name: 'favourites' }">
              {{ $t('albums') }}
            </router-link>
          </li>
          <li>
            <router-link :to="{ name: 'favourites', params: { section: 'artists' }}">
              {{ $t('artists') }}
            </router-link>
          </li>
          <li>
            <router-link :to="{ name: 'favourites', params: { section: 'tracks' }}">
              {{ $t('tracks') }}
            </router-link>
          </li>
        </ul>
        <LibraryViewToggle v-if="section === 'artists'" v-model="mainStore.artistListView" />
        <LibraryViewToggle v-else-if="section !== 'tracks'" v-model="mainStore.albumListView" />
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="details == null">
      <template v-if="section === 'artists'">
        <AlphabeticalSections
          v-if="details.artists.length > 0"
          v-slot="{ items }"
          :items="details.artists"
          :label="$t('jumpToArtistsByName')"
          item-name="artists"
        >
          <ArtistList :items="items" :list-view="mainStore.artistListView" />
        </AlphabeticalSections>
        <EmptyIndicator v-else icon="heart" :label="$t('noFavouriteArtistsYet')" />
      </template>
      <template v-else-if="section === 'tracks'">
        <TrackList v-if="details.tracks.length > 0" :tracks="details.tracks" />
        <EmptyIndicator v-else icon="heart" :label="$t('noFavouriteTracksYet')" />
      </template>
      <template v-else>
        <AlphabeticalSections
          v-if="details.albums.length > 0"
          v-slot="{ items }"
          :items="details.albums"
          :label="$t('jumpToAlbumsByTitle')"
          item-name="albums"
        >
          <AlbumList :items="items" :list-view="mainStore.albumListView" />
        </AlphabeticalSections>
        <EmptyIndicator v-else icon="heart" :label="$t('noFavouriteAlbumsYet')" />
      </template>
    </ContentLoader>
  </div>
</template>
<script lang="ts">
  import { defineComponent, ref, watch } from 'vue'
  import { orderBy } from 'lodash-es'
  import AlbumList from '@/library/album/AlbumList.vue'
  import AlphabeticalSections from '@/library/AlphabeticalSections.vue'
  import ArtistList from '@/library/artist/ArtistList.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import { useFavouriteStore } from '@/library/favourite/store'
  import { useApi } from '@/shared'
  import type { SearchResult } from '@/shared/api'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'

  export default defineComponent({
    components: {
      AlbumList,
      AlphabeticalSections,
      ArtistList,
      LibraryViewToggle,
      TrackList,
      PageBanner,
    },
    props: {
      section: { type: String, default: '' },
    },
    setup() {
      const api = useApi()
      const favouriteStore = useFavouriteStore()
      const details = ref<any>(null)
      watch(
        () => [favouriteStore],
        async() => {
          const result: SearchResult = await api.getFavourites()
          details.value = {
            albums: orderBy(result.albums.filter(item => favouriteStore.albums[item.id]), 'name'),
            artists: orderBy(result.artists.filter(item => favouriteStore.artists[item.id]), 'name'),
            tracks: result.tracks.filter((item: any) => favouriteStore.tracks[item.id]),
          }
        },
        { deep: true, immediate: true }
      )
      return {
        details,
        mainStore: useMainStore(),
      }
    },
  })
</script>
<style scoped>
  .section-banner :deep(.banner-copy) { width: 100%; }
  .section-banner-tabs { margin-top: 14px; }
</style>
