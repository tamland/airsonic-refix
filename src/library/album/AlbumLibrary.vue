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
    <PagedAlbumList :alphabetical="sort === 'a-z'" :list-view="mainStore.albumListView" :load="loadAlbums" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import PagedAlbumList from './PagedAlbumList.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { AlbumSort } from '@/shared/api'

  export default defineComponent({
    components: {
      PagedAlbumList,
      LibraryViewToggle,
      PageBanner,
    },
    props: {
      sort: { type: String, default: 'a-z' },
    },
    setup() {
      return { mainStore: useMainStore() }
    },
    computed: {
      options() {
        return [
          { text: 'A-Z', value: 'a-z' },
          { text: 'Recently added', value: 'recently-added' },
          { text: 'Recently played', value: 'recently-played' },
          { text: 'Most played', value: 'most-played' },
          { text: 'Random', value: 'random' },
        ]
      }
    },
    methods: {
      loadAlbums(size: number, offset: number) {
        return this.$api.getAlbums(this.sort as AlbumSort, size, offset)
      },
    },
  })
</script>
<style scoped>
  .album-library-banner :deep(.banner-copy) { width: 100%; }
  .album-library-banner-controls { position: relative; z-index: 2; margin-top: 14px; }
</style>
