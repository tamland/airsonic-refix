<template>
  <div>
    <PageBanner class="sort-banner" :title="$t('artists')" :eyebrow="$t('artistLibrary')">
      <div v-if="!loading" class="d-flex flex-wrap gap-2 mt-3">
        <BannerCountPill icon="artist" label="artistCount" :count="items.length" />
      </div>
      <div class="sort-banner-controls d-flex flex-wrap align-items-center justify-content-between gap-3">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{ name: 'artists', params: { sort: 'a-z' } }">
              {{ $t('aZ') }}
            </router-link>
          </li>
          <li>
            <router-link :to="{ name: 'artists', params: { sort: 'most-albums' } }">
              {{ $t('mostAlbums') }}
            </router-link>
          </li>
        </ul>
        <LibraryViewToggle v-model="mainStore.artistListView" />
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="loading">
      <AlphabeticalSections
        v-if="sort === 'a-z'"
        v-slot="{ items: artists }"
        :items="sortedItems"
        :label="$t('jumpToArtistsByName')"
        item-name="artists"
      >
        <ArtistList :items="artists" :list-view="mainStore.artistListView" />
      </AlphabeticalSections>
      <ArtistList v-else :items="sortedItems" :list-view="mainStore.artistListView" />
      <EmptyIndicator v-if="items.length === 0" />
    </ContentLoader>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import ArtistList from './ArtistList.vue'
  import AlphabeticalSections from '@/library/AlphabeticalSections.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import BannerCountPill from '@/shared/components/BannerCountPill.vue'
  import { Artist } from '@/shared/api'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: {
      BannerCountPill,
      ArtistList,
      AlphabeticalSections,
      LibraryViewToggle,
      PageBanner,
    },
    props: {
      sort: { type: String, default: 'a-z' },
    },
    setup() {
      return { mainStore: useMainStore() }
    },
    data() {
      return {
        loading: true,
        items: [] as readonly Artist[]
      }
    },
    computed: {
      sortedItems(): Artist[] {
        return this.sort === 'a-z'
          ? orderBy(this.items, 'name')
          : orderBy(this.items, 'albumCount', 'desc')
      },
    },
    async created() {
      this.items = Object.freeze(await this.$api.getArtists())
      this.loading = false
    }
  })
</script>
<style scoped>
  .sort-banner :deep(.banner-copy) { width: 100%; }
  .sort-banner-controls { margin-top: 14px; }
</style>
