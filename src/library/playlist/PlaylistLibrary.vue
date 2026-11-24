<template>
  <div>
    <PageBanner class="playlist-library-banner" title="Playlists" eyebrow="PLAYLIST LIBRARY">
      <div class="playlist-library-controls">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{ name: 'playlists', params: { sort: 'a-z' } }">
              A-Z
            </router-link>
          </li>
          <li>
            <router-link :to="{ name: 'playlists', params: { sort: 'recently-added' } }">
              Recently added
            </router-link>
          </li>
        </ul>
        <div class="d-flex align-items-center gap-3">
          <LibraryViewToggle v-model="mainStore.playlistListView" />
          <b-button variant="transparent" class="playlist-create-trigger" aria-label="Create playlist" @click="showAddModal = true">
            <Icon icon="plus" />
          </b-button>
        </div>
      </div>
    </PageBanner>
    <Tiles v-if="items.length > 0" square :list-view="mainStore.playlistListView">
      <Tile
        v-for="item in items" :key="item.id"
        :image="item.image"
        overlay-caption
        tint-artwork
        :to="{name: 'playlist', params: { id: item.id } }"
        :title="item.name">
        <template #text>
          <strong>{{ item.trackCount }}</strong> tracks
        </template>
        <template #context-menu>
          <DropdownItem icon="play" @click="playNow(item.id)">
            Play
          </DropdownItem>
          <DropdownItem icon="plus" @click="playNext(item.id)">
            Play next
          </DropdownItem>
          <DropdownItem icon="plus" @click="playLater(item.id)">
            Add to queue
          </DropdownItem>
        </template>
      </Tile>
    </Tiles>
    <EmptyIndicator v-else icon="playlist" label="No playlists yet" />
    <CreatePlaylistModal v-model:visible="showAddModal" />
  </div>
</template>
<script lang="ts">
  import { computed, defineComponent, ref } from 'vue'
  import CreatePlaylistModal from '@/library/playlist/CreatePlaylistModal.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { orderBy } from 'lodash-es'
  import { usePlaylistStore } from '@/library/playlist/store'
  import { usePlayerStore } from '@/player/store'

  export default defineComponent({
    components: {
      CreatePlaylistModal,
      LibraryViewToggle,
      PageBanner,
    },
    props: {
      sort: { type: String, default: 'a-z' },
    },
    setup(props) {
      const store = usePlaylistStore()
      return {
        mainStore: useMainStore(),
        showAddModal: ref(false),
        loading: computed(() => store.playlists === null),
        items: computed(() =>
          props.sort === 'a-z'
            ? orderBy(store.playlists, 'name')
            : orderBy(store.playlists, 'createdAt', 'desc')),
        playerStore: usePlayerStore(),
      }
    },
    methods: {
      async playNow(id: string) {
        const playlist = await this.$api.getPlaylist(id)
        return this.playerStore.playTrackList(playlist.tracks!)
      },
      async playNext(id: string) {
        const playlist = await this.$api.getPlaylist(id)
        return this.playerStore.setNextInQueue(playlist.tracks!)
      },
      async playLater(id: string) {
        const playlist = await this.$api.getPlaylist(id)
        return this.playerStore.addToQueue(playlist.tracks!)
      },
    }
  })
</script>
<style scoped>
  .playlist-library-banner :deep(.banner-copy) { width: 100%; }
  .playlist-library-controls { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-top: 14px; }
  @media (max-width: 767px) {
    .playlist-library-controls { flex-wrap: wrap; }
  }
</style>
