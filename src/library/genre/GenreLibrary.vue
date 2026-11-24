<template>
  <div>
    <PageBanner class="sort-banner" title="Genres">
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
        <LibraryViewToggle v-model="mainStore.genreListView" />
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="loading">
      <Tiles v-if="sortedItems.length > 0" square :list-view="mainStore.genreListView">
        <Tile v-for="item in sortedItems" :key="item.id"
              :to="{name: 'genre', params: { id: item.id } }"
              :title="item.name" :image="item.image" overlay-caption tint-artwork>
          <template #text>
            <strong>{{ item.albumCount }}</strong> albums •
            <strong>{{ item.trackCount }}</strong> tracks
          </template>
        </Tile>
      </Tiles>
      <EmptyIndicator v-else />
    </ContentLoader>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: { LibraryViewToggle, PageBanner },
    props: {
      sort: { type: String, default: null },
    },
    setup() {
      return { mainStore: useMainStore() }
    },
    data() {
      return {
        loading: true,
        items: [],
      }
    },
    computed: {
      sortedItems(): any[] {
        return this.sort === 'a-z'
          ? orderBy(this.items, 'name')
          : orderBy(this.items, 'albumCount', 'desc')
      },
    },
    async created() {
      this.items = await this.$api.getGenres()
      this.loading = false
    },
  })
</script>
<style scoped>
  .sort-banner :deep(.banner-copy) { width: 100%; }
  .sort-banner-controls { margin-top: 14px; }
</style>
