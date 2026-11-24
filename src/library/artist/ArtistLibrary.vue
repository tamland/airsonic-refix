<template>
  <div>
    <PageBanner class="sort-banner" title="Artists">
      <div class="sort-banner-controls d-flex flex-wrap align-items-center justify-content-between gap-3">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{... $route, params: {... $route.params, sort: null }}">
              Most albums
            </router-link>
          </li>
          <li>
            <router-link :to="{... $route, params: {... $route.params, sort: 'a-z' }}">
              A-Z
            </router-link>
          </li>
        </ul>
        <LibraryViewToggle v-model="mainStore.artistListView" />
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="loading">
      <ArtistList :items="sortedItems" :list-view="mainStore.artistListView" />
      <EmptyIndicator v-if="items.length === 0" />
    </ContentLoader>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import ArtistList from './ArtistList.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Artist } from '@/shared/api'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: {
      ArtistList,
      LibraryViewToggle,
      PageBanner,
    },
    props: {
      sort: { type: String, default: null },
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
