<template>
  <div>
    <PageBanner class="sort-banner" title="Artists">
      <ul class="nav-underlined sort-banner-tabs mb-0">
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
    </PageBanner>
    <ContentLoader v-slot :loading="loading">
      <ArtistList :items="sortedItems" />
      <EmptyIndicator v-if="items.length === 0" />
    </ContentLoader>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import ArtistList from './ArtistList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Artist } from '@/shared/api'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: {
      ArtistList,
      PageBanner,
    },
    props: {
      sort: { type: String, default: null },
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
  .sort-banner-tabs { margin-top: 14px; }
</style>
