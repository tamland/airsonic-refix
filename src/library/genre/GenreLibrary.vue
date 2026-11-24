<template>
  <div>
    <PageBanner class="sort-banner" :title="$t('genres')">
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
      <Tiles v-if="sortedItems.length > 0" square :list-view="mainStore.genreListView">
        <Tile v-for="item in sortedItems" :key="item.id"
              :to="{name: 'genre', params: { id: item.id } }"
              :title="item.name" :image="item.image" overlay-caption tint-artwork>
          <template #text>
            {{ $tc('albumCount', item.albumCount) }} •
            {{ $tc('trackCount', item.trackCount) }}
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
      sort: { type: String, default: 'a-z' },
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
