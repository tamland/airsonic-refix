<template>
  <div>
    <AlphabeticalSections
      v-if="alphabetical"
      v-slot="{ items }"
      :items="albums"
      :label="$t('jumpToAlbumsByTitle')"
      item-name="albums"
      :has-more="hasMore"
      :load-more="loadMore"
    >
      <AlbumList :items="items" :list-view="listView" />
    </AlphabeticalSections>
    <AlbumList v-else :items="albums" :list-view="listView" />
    <EmptyIndicator v-if="!loading && albums.length === 0" />
    <InfiniteLoader :loading="loading" :has-more="hasMore" @load-more="loadMore" />
  </div>
</template>
<script lang="ts">
  import { defineComponent, type PropType } from 'vue'
  import AlbumList from './AlbumList.vue'
  import { Album } from '@/shared/api'
  import AlphabeticalSections from '@/library/AlphabeticalSections.vue'

  const pageSize = 50

  export default defineComponent({
    components: {
      AlbumList,
      AlphabeticalSections,
    },
    props: {
      alphabetical: { type: Boolean, default: false },
      listView: { type: Boolean, default: false },
      load: { type: Function as PropType<(size: number, offset: number) => Promise<Album[]>>, required: true },
    },
    data() {
      return {
        albums: [] as Album[],
        loading: true,
        hasMore: true,
        pageRequest: null as Promise<void> | null,
      }
    },
    methods: {
      loadMore() {
        if (this.pageRequest) return this.pageRequest
        if (!this.hasMore) return

        this.loading = true
        this.pageRequest = this.load(pageSize, this.albums.length)
          .then(albums => {
            this.albums.push(...albums)
            this.hasMore = albums.length >= pageSize
          }, error => {
            this.hasMore = false
            throw error
          })
          .finally(() => {
            this.pageRequest = null
            this.loading = false
          })
        return this.pageRequest
      },
    },
  })
</script>
