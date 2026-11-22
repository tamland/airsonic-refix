<template>
  <div>
    <PageBanner class="album-library-banner" :title="sort === 'random' ? 'Random Albums' : 'Albums'" eyebrow="ALBUM LIBRARY">
      <div class="album-library-banner-controls">
        <ul class="nav-underlined mb-0">
          <li v-for="{ value, text } in options" :key="value">
            <router-link :to="{ name: 'albums', params: { sort: value }}">
              {{ text }}
            </router-link>
          </li>
        </ul>
      </div>
    </PageBanner>
    <AlbumList :items="albums" />
    <EmptyIndicator v-if="!loading && albums.length === 0" />
    <InfiniteLoader :loading="loading" :has-more="hasMore" @load-more="loadMore" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import AlbumList from './AlbumList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Album, AlbumSort } from '@/shared/api'

  export default defineComponent({
    components: {
      AlbumList,
      PageBanner,
    },
    props: {
      sort: { type: String, default: 'recently-added' },
    },
    data() {
      return {
        albums: [] as | Album[],
        loading: true,
        offset: 0 as number,
        hasMore: true,
      }
    },
    computed: {
      options() {
        return [
          { text: 'Recently added', value: 'recently-added' },
          { text: 'Recently played', value: 'recently-played' },
          { text: 'Most played', value: 'most-played' },
          { text: 'A-Z', value: 'a-z' },
          { text: 'Random', value: 'random' },
        ]
      }
    },
    watch: {
      sort: {
        handler() {
          this.albums = []
          this.offset = 0
          this.hasMore = true
        }
      }
    },
    methods: {
      loadMore() {
        this.loading = true
        return this.$api.getAlbums(this.sort as AlbumSort, 50, this.offset).then(albums => {
          this.albums.push(...albums)
          this.offset += albums.length
          this.hasMore = albums.length >= 50
          this.loading = false
        })
      }
    }
  })
</script>
<style scoped>
  .album-library-banner :deep(.banner-copy) { width: 100%; }
  .album-library-banner-controls { position: relative; z-index: 2; margin-top: 14px; }
</style>
