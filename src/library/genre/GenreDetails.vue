<template>
  <div>
    <PageBanner class="section-banner" :title="id" :eyebrow="$t('genre')">
      <ul class="nav-underlined section-banner-tabs mb-0">
        <li>
          <router-link :to="{ name: 'genre', params: { id, section: '' } }">
            {{ $t('albums') }}
          </router-link>
        </li>
        <li>
          <router-link :to="{... $route, params: { section: 'tracks' }}">
            {{ $t('tracks') }}
          </router-link>
        </li>
      </ul>
    </PageBanner>
    <template v-if="section === 'tracks'">
      <InfiniteList v-slot="{ items }" key="tracks" :load="loadTracks">
        <TrackList :tracks="items" />
      </InfiniteList>
    </template>
    <PagedAlbumList v-else :key="id" alphabetical :load="loadAlbums" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import PagedAlbumList from '@/library/album/PagedAlbumList.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import InfiniteList from '@/shared/components/InfiniteList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'

  export default defineComponent({
    components: {
      PagedAlbumList,
      TrackList,
      InfiniteList,
      PageBanner,
    },
    props: {
      id: { type: String, required: true },
      section: { type: String, default: '' },
    },
    methods: {
      loadAlbums(size: number, offset: number) {
        return this.$api.getAlbumsByGenre(this.id, size, offset)
      },
      loadTracks(offset: number) {
        return this.$api.getTracksByGenre(this.id, 50, offset)
      },
    }
  })
</script>
<style scoped>
  .section-banner :deep(.banner-copy) { width: 100%; }
  .section-banner-tabs { margin-top: 14px; }
</style>
