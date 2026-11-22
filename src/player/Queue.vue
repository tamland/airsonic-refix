<template>
  <div>
    <PageBanner
      class="queue-banner"
      :title="currentTrack ? (playerStore.streamTitle || currentTrack.title) : 'Playing'"
      :eyebrow="currentTrack ? 'NOW PLAYING' : 'PLAYBACK QUEUE'"
    >
      <div v-if="currentTrack" class="queue-banner-track">
        <div v-if="currentTrack.image" class="queue-banner-artwork">
          <img :src="currentTrack.image" :alt="currentTrack.album || currentTrack.title">
          <span class="queue-banner-artwork-tint" />
        </div>
        <div class="queue-banner-details">
          <div class="d-flex flex-wrap align-items-center">
            <div v-if="currentTrack.artists.length">
              by
              <span v-for="(artist, index) in currentTrack.artists" :key="artist.id">
                <span v-if="index > 0">, </span>
                <router-link :to="{name: 'artist', params: { id: artist.id }}">{{ artist.name }}</router-link>
              </span>
            </div>
            <router-link
              v-if="currentTrack.album && currentTrack.albumId"
              :to="{name: 'album', params: { id: currentTrack.albumId }}"
              class="ms-2"
            >
              {{ currentTrack.album }}
            </router-link>
            <span v-else-if="currentTrack.album" class="ms-2">{{ currentTrack.album }}</span>
          </div>
          <div class="text-nowrap mt-3">
            <b-button variant="light" class="me-2" @click="playPause">
              <Icon :icon="isPlaying ? 'pause' : 'play'" /> {{ isPlaying ? 'Pause' : 'Play' }}
            </b-button>
            <b-button variant="transparent" class="me-2" title="Shuffle queue" @click="shuffle">
              <Icon icon="shuffle" />
            </b-button>
            <b-button
              variant="transparent"
              class="me-2"
              :title="isFavourite ? 'Remove from favourites' : 'Add to favourites'"
              :disabled="currentTrack.isStream"
              @click="toggleFavourite"
            >
              <Icon :icon="isFavourite ? 'heart-fill' : 'heart'" />
            </b-button>
            <OverflowMenu variant="transparent">
              <DropdownItem icon="x" @click="clear">
                Clear queue
              </DropdownItem>
              <DropdownItem icon="plus" @click="savePlaylistModalVisible = true">
                Save as playlist
              </DropdownItem>
            </OverflowMenu>
          </div>
        </div>
      </div>
      <div v-else class="queue-banner-empty-controls">
        <b-button variant="transparent" class="me-2" :disabled="!tracks?.length" @click="shuffle">
          <Icon icon="shuffle" /> Shuffle
        </b-button>
        <b-button variant="transparent" class="clear-btn" :disabled="!tracks?.length" @click="clear">
          <Icon icon="x" /> Clear
          <div v-if="tracks?.length === 1 " class="tooltip bs-tooltip-bottom">
            <div class="tooltip-inner">
              Click again to clear current track
            </div>
          </div>
        </b-button>
        <OverflowMenu variant="transparent">
          <DropdownItem icon="plus" @click="savePlaylistModalVisible = true">
            Save as playlist
          </DropdownItem>
        </OverflowMenu>
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="loading">
      <BaseTable v-if="tracks.length > 0">
        <BaseTableHead>
          <th class="text-start d-none d-lg-table-cell">
            Artist
          </th>
          <th class="text-start d-none d-md-table-cell">
            Album
          </th>
          <th class="text-end d-none d-md-table-cell">
            Duration
          </th>
        </BaseTableHead>
        <tbody>
          <tr v-for="(item, index) in tracks" :key="index"
              :class="{'active': index === queueIndex}"
              :draggable="true" @dragstart="dragstart(item.id, $event)"
              @click="play(index)">
            <CellTrackNumber :active="index === queueIndex && isPlaying" :value="item.track" />
            <CellTitle :track="item" />
            <CellArtist :track="item" />
            <CellAlbum :track="item" />
            <CellDuration :track="item" />
            <CellActions :track="item">
              <hr class="dropdown-divider">
              <DropdownItem icon="x" variant="danger" :disabled="index === queueIndex" @click="remove(index)">
                Remove
              </DropdownItem>
            </CellActions>
          </tr>
        </tbody>
      </BaseTable>
      <EmptyIndicator v-else />

      <CreatePlaylistModal v-model:visible="savePlaylistModalVisible" :tracks="tracks" />
    </ContentLoader>
  </div>
</template>
<script lang="ts">
  import { defineComponent, ref } from 'vue'
  import BaseTable from '@/library/track/BaseTable.vue'
  import BaseTableHead from '@/library/track/BaseTableHead.vue'
  import CellTrackNumber from '@/library/track/CellTrackNumber.vue'
  import CellDuration from '@/library/track/CellDuration.vue'
  import CellAlbum from '@/library/track/CellAlbum.vue'
  import CellArtist from '@/library/track/CellArtist.vue'
  import CellTitle from '@/library/track/CellTitle.vue'
  import CellActions from '@/library/track/CellActions.vue'
  import { usePlayerStore } from '@/player/store'
  import { useFavouriteStore } from '@/library/favourite/store'
  import CreatePlaylistModal from '@/library/playlist/CreatePlaylistModal.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'

  export default defineComponent({
    components: {
      BaseTable,
      BaseTableHead,
      CellActions,
      CellAlbum,
      CellArtist,
      CellDuration,
      CellTitle,
      CellTrackNumber,
      CreatePlaylistModal,
      PageBanner,
    },
    setup() {
      return {
        playerStore: usePlayerStore(),
        favouriteStore: useFavouriteStore(),
        savePlaylistModalVisible: ref(false),
      }
    },
    computed: {
      loading() {
        return this.playerStore.queue === null
      },
      isPlaying() {
        return this.playerStore.isPlaying
      },
      tracks() {
        return this.playerStore.queue
      },
      currentTrack() {
        return this.playerStore.track
      },
      isFavourite() {
        return !!this.currentTrack && !!this.favouriteStore.tracks[this.currentTrack.id]
      },
      queueIndex() {
        return this.playerStore.queueIndex
      },
    },
    methods: {
      play(index: number) {
        if (index === this.queueIndex) {
          return this.playerStore.playPause()
        }
        return this.playerStore.playTrackListIndex(index)
      },
      playPause() {
        return this.playerStore.playPause()
      },
      toggleFavourite() {
        if (this.currentTrack) return this.favouriteStore.toggle('track', this.currentTrack.id)
      },
      dragstart(id: string, event: any) {
        event.dataTransfer.setData('application/x-track-id', id)
      },
      remove(idx: number) {
        return this.playerStore.removeFromQueue(idx)
      },
      clear() {
        return this.playerStore.clearQueue()
      },
      shuffle() {
        return this.playerStore.shuffleQueue()
      },
    }
  })
</script>
<style scoped>
  .queue-banner { align-items: flex-start; }
  .queue-banner :deep(.banner-copy) { width: 100%; }
  .queue-banner-track { display: flex; align-items: center; min-height: 184px; margin-top: 12px; }
  .queue-banner-artwork { position: absolute; z-index: 1; top: 0; right: 0; height: 100%; width: auto; aspect-ratio: 1; overflow: hidden; border-radius: 16px; }
  .queue-banner-artwork::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(17, 27, 53, .98) 0%, rgba(17, 27, 53, .82) 20%, rgba(17, 27, 53, .34) 56%, transparent 100%); pointer-events: none; }
  .queue-banner-artwork img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .queue-banner-artwork-tint { position: absolute; inset: 0; background: var(--app-accent); opacity: var(--app-artwork-tint-opacity); mix-blend-mode: color; pointer-events: none; transition: opacity .2s ease; }
  .queue-banner-artwork:hover .queue-banner-artwork-tint { opacity: 0; }
  .queue-banner-details { position: relative; z-index: 2; min-width: 0; padding-right: min(26vw, 270px); }
  .queue-banner-empty-controls { margin-top: 12px; }
  @media (max-width: 575px) {
    .queue-banner-track { min-height: 132px; align-items: flex-start; }
    .queue-banner-details { padding-right: 112px; }
    .queue-banner-details .text-nowrap { white-space: normal !important; }
  }

  .clear-btn {
    position: relative;
  }

  .tooltip-inner {
    width: 300px;
  }

  .clear-btn:hover .tooltip {
    display: block;
    opacity: 1;
    right: 0;
  }
</style>
