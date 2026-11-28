<template>
  <div>
    <PageBanner class="playlist-library-banner" :title="$t('playlists')" :eyebrow="$t('playlistLibrary')">
      <div v-if="!loading" class="d-flex flex-wrap gap-2 mt-3">
        <BannerCountPill icon="playlist" label="playlistCount" :count="items.length" />
      </div>
      <div class="playlist-library-controls">
        <ul class="nav-underlined mb-0">
          <li>
            <router-link :to="{ name: 'playlists', params: { sort: 'a-z' } }">
              {{ $t('aZ') }}
            </router-link>
          </li>
          <li>
            <router-link :to="{ name: 'playlists', params: { sort: 'recently-added' } }">
              {{ $t('recentlyAdded') }}
            </router-link>
          </li>
        </ul>
        <div class="d-flex align-items-center gap-3">
          <LibraryViewToggle v-model="mainStore.playlistListView" />
          <b-button variant="transparent" class="playlist-create-trigger" :aria-label="$t('createPlaylist')" @click="showAddModal = true">
            <Icon icon="plus" />
          </b-button>
        </div>
      </div>
    </PageBanner>
    <Tiles v-if="items.length > 0" square :list-view="mainStore.playlistListView">
      <Tile
        v-for="item in items" :key="item.id"
        overlay-caption
        tint-artwork
        :to="{name: 'playlist', params: { id: item.id } }"
        :title="item.name">
        <template #artwork>
          <ArtworkMosaic
            :key="`${item.updatedAt}:${item.trackCount}`"
            :cache-id="`playlist:${item.id}`"
            :version="`${item.updatedAt}:${item.trackCount}`"
            :load="() => loadArtwork(item)" />
        </template>
        <template #text>
          {{ $tc('trackCount', item.trackCount) }}
        </template>
        <template #context-menu>
          <DropdownItem icon="play" @click="playNow(item.id)">
            {{ $t('play') }}
          </DropdownItem>
          <DropdownItem icon="plus" @click="playNext(item.id)">
            {{ $t('playNext') }}
          </DropdownItem>
          <DropdownItem icon="plus" @click="playLater(item.id)">
            {{ $t('addToQueue') }}
          </DropdownItem>
        </template>
      </Tile>
    </Tiles>
    <EmptyIndicator v-else icon="playlist" :label="$t('noPlaylistsYet')" />
    <CreatePlaylistModal v-model:visible="showAddModal" />
  </div>
</template>
<script lang="ts">
  import { computed, defineComponent, ref } from 'vue'
  import CreatePlaylistModal from '@/library/playlist/CreatePlaylistModal.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import BannerCountPill from '@/shared/components/BannerCountPill.vue'
  import { orderBy, sampleSize } from 'lodash-es'
  import ArtworkMosaic from '@/shared/components/ArtworkMosaic.vue'
  import type { Playlist } from '@/shared/api'
  import { usePlaylistStore } from '@/library/playlist/store'
  import { usePlayerStore } from '@/player/store'

  export default defineComponent({
    components: {
      BannerCountPill,
      ArtworkMosaic,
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
      async loadArtwork({ id, trackCount }: Playlist) {
        if (!trackCount) return []

        const { tracks = [] } = await this.$api.getPlaylist(id)
        const covers = new Set(tracks.flatMap(track => track.image ? [track.image] : []))
        return sampleSize([...covers], 4)
      },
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
