<template>
  <div>
    <PageBanner
      class="artwork-banner"
      :title="currentTrack ? (playerStore.streamTitle || currentTrack.title) : $t('playing')"
      :eyebrow="currentTrack ? $t('nowPlaying') : $t('playbackQueue')"
    >
      <div v-if="currentTrack" class="artwork-banner-content">
        <div v-if="currentTrack.image" class="artwork-banner-artwork">
          <img :src="currentTrack.image" :alt="currentTrack.album || currentTrack.title">
          <span class="artwork-banner-artwork-tint" aria-hidden="true" />
        </div>
        <div class="artwork-banner-details">
          <h2 v-if="currentTrack.artists.some(artist => artist.name)" class="album-artists">
            <span v-for="(artist, index) in currentTrack.artists" :key="artist.id || index">
              <span v-if="index > 0">, </span>
              <router-link v-if="artist.id" :to="{name: 'artist', params: { id: artist.id }}">{{ artist.name }}</router-link>
              <span v-else>{{ artist.name }}</span>
            </span>
          </h2>
          <h3 v-if="currentTrack.album" class="queue-banner-album">
            <router-link
              v-if="currentTrack.albumId"
              :to="{name: 'album', params: { id: currentTrack.albumId }}"
              class="text-reset"
            >
              {{ currentTrack.album }}
            </router-link>
            <span v-else>{{ currentTrack.album }}</span>
          </h3>
          <div class="d-flex flex-wrap align-items-center gap-2" :class="currentTrack.album ? 'mt-3' : 'mt-2'">
            <div v-if="currentTrack.genres?.length" class="d-flex flex-wrap gap-2 w-100">
              <router-link
                v-for="{ name } in currentTrack.genres"
                :key="name"
                class="artwork-banner-pill artwork-banner-genre"
                :to="{name: 'genre', params: { id: name }}"
              >
                {{ name }}
              </router-link>
            </div>
            <span v-if="currentTrack.year" class="artwork-banner-pill">{{ $t('releaseYear', { value: String(currentTrack.year) }) }}</span>
            <span v-if="dateAdded" class="artwork-banner-pill">{{ $t('addedToLibrary', { value: dateAdded }) }}</span>
            <span v-if="suffix" class="artwork-banner-pill">
              <Icon :icon="audioFormatIcon(suffix)" />
              {{ suffix.toUpperCase() }}<template v-if="(currentTrack.bitRate || 0) > 0"> &middot; {{ $t('bitrate', { bitrate: currentTrack.bitRate }) }}</template>
            </span>
          </div>
          <div v-if="lastFmUrl || currentTrack.musicBrainzUrl" class="d-flex gap-2 mt-2">
            <ExternalLink v-if="lastFmUrl" :href="lastFmUrl" class="btn btn-link p-0" title="Last.fm">
              <IconLastFm />
            </ExternalLink>
            <ExternalLink v-if="currentTrack.musicBrainzUrl" :href="currentTrack.musicBrainzUrl" class="btn btn-link p-0" title="MusicBrainz">
              <IconMusicBrainz />
            </ExternalLink>
          </div>
          <div class="banner-actions text-nowrap">
            <b-button variant="primary" class="me-2" @click="playPause">
              <Icon :icon="isPlaying ? 'pause' : 'play'" /> {{ isPlaying ? $t('pause') : $t('play') }}
            </b-button>
            <b-button variant="transparent" class="me-2" :title="$t('shuffleQueue')" @click="shuffle">
              <Icon icon="shuffle" />
            </b-button>
            <b-button
              variant="transparent"
              class="me-2"
              :title="isFavourite ? $t('removeFromFavourites') : $t('addToFavourites')"
              :disabled="currentTrack.isStream"
              @click="toggleFavourite"
            >
              <Icon :icon="isFavourite ? 'heart-fill' : 'heart'" />
            </b-button>
            <OverflowMenu variant="transparent">
              <DropdownItem icon="x" @click="clear">
                {{ $t('clearQueue') }}
              </DropdownItem>
              <DropdownItem icon="plus" @click="savePlaylistModalVisible = true">
                {{ $t('saveAsPlaylist') }}
              </DropdownItem>
            </OverflowMenu>
          </div>
        </div>
      </div>
      <div v-else class="banner-actions queue-banner-empty-controls">
        <b-button variant="transparent" class="me-2" :disabled="!tracks?.length" @click="shuffle">
          <Icon icon="shuffle" /> {{ $t('shuffle') }}
        </b-button>
        <b-button variant="transparent" class="clear-btn" :disabled="!tracks?.length" @click="clear">
          <Icon icon="x" /> {{ $t('clear') }}
          <div v-if="tracks?.length === 1 " class="tooltip bs-tooltip-bottom">
            <div class="tooltip-inner">
              {{ $t('clickAgainToClearCurrentTrack') }}
            </div>
          </div>
        </b-button>
        <OverflowMenu variant="transparent">
          <DropdownItem icon="plus" @click="savePlaylistModalVisible = true">
            {{ $t('saveAsPlaylist') }}
          </DropdownItem>
        </OverflowMenu>
      </div>
    </PageBanner>
    <ContentLoader v-slot :loading="loading">
      <BaseTable v-if="tracks?.length" class="queue-table">
        <BaseTableHead>
          <th class="text-start d-none d-lg-table-cell">
            {{ $t('artist') }}
          </th>
          <th class="text-start d-none d-md-table-cell">
            {{ $t('album') }}
          </th>
          <th class="text-end d-none d-md-table-cell">
            {{ $t('duration') }}
          </th>
        </BaseTableHead>
        <tbody>
          <tr v-for="(item, index) in tracks" :key="index"
              :class="{
                active: index === queueIndex,
                'queue-drop-before': dropIndex === index && dragIndex > index,
                'queue-drop-after': dropIndex === index && dragIndex < index,
              }"
              :draggable="true"
              @dragstart="dragstart(index, item.id, $event)"
              @dragover="dragover(index, $event)"
              @dragleave="dragleave($event)"
              @drop="drop(index, $event)"
              @dragend="endDrag"
              @click="play(index)">
            <CellTrackNumber class="queue-track-number" :active="index === queueIndex && isPlaying" :value="item.track">
              <span class="queue-drag-handle" :title="$t('dragToReorder')" @click.stop>
                <!-- energy-icons:grip-vertical-20-bold by Sam Passmore (MIT) -->
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path fill="currentColor" d="M6.25 5a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 0 1-2.5 0m5 0a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 0 1-2.5 0m-5 5a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 0 1-2.5 0m5 0a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 0 1-2.5 0m-5 5a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 0 1-2.5 0m5 0a1.25 1.25 0 1 1 2.5 0a1.25 1.25 0 0 1-2.5 0" />
                </svg>
              </span>
            </CellTrackNumber>
            <CellTitle :track="item" show-artwork />
            <CellArtist :track="item" />
            <CellAlbum :track="item" />
            <CellDuration :track="item" />
            <CellActions :track="item">
              <hr class="dropdown-divider">
              <DropdownItem :disabled="index === 0" @click="playerStore.moveInQueue(index, index - 1)">
                {{ $t('moveUp') }}
              </DropdownItem>
              <DropdownItem :disabled="index === tracks.length - 1" @click="playerStore.moveInQueue(index, index + 1)">
                {{ $t('moveDown') }}
              </DropdownItem>
              <DropdownItem icon="x" variant="danger" :disabled="index === queueIndex" @click="remove(index)">
                {{ $t('remove') }}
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

  import { audioFormatIcon, formatAddedDate } from '@/shared/bannerMetadata'
  import IconLastFm from '@/shared/components/IconLastFm.vue'
  import IconMusicBrainz from '@/shared/components/IconMusicBrainz.vue'

  export default defineComponent({
    components: {
      IconLastFm,
      IconMusicBrainz,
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
        audioFormatIcon,
        playerStore: usePlayerStore(),
        favouriteStore: useFavouriteStore(),
        savePlaylistModalVisible: ref(false),
        dragIndex: ref(-1),
        dropIndex: ref(-1),
      }
    },
    computed: {
      dateAdded() {
        return formatAddedDate(this.currentTrack?.createdAt)
      },
      suffix() {
        return this.currentTrack?.suffix?.trim().toLowerCase().replace(/^\./, '')
      },
      lastFmUrl() {
        const track = this.currentTrack
        if (track?.lastFmUrl) return track.lastFmUrl
        const artist = track?.artists[0]?.name
        if (!artist || !track?.title || track.isStream || track.isPodcast) return ''
        return `https://www.last.fm/music/${encodeURIComponent(artist)}/_/${encodeURIComponent(track.title)}`
      },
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
      dragstart(index: number, id: string, event: DragEvent) {
        if (!event.dataTransfer) return
        event.dataTransfer.setData('application/x-track-id', id)
        this.dragIndex = index
      },
      dragover(index: number, event: DragEvent) {
        if (this.dragIndex === -1) return
        event.preventDefault()
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
        this.dropIndex = index
      },
      dragleave(event: DragEvent) {
        if (event.currentTarget instanceof Node && event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)) return
        this.dropIndex = -1
      },
      drop(index: number, event: DragEvent) {
        if (this.dragIndex === -1) return
        event.preventDefault()
        this.playerStore.moveInQueue(this.dragIndex, index)
        this.endDrag()
      },
      endDrag() {
        this.dragIndex = -1
        this.dropIndex = -1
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
<style scoped src="@/shared/components/artwork-banner.css"></style>
<style scoped>
  .queue-banner-album { font-size: clamp(1rem, 2vw, 1.25rem); }

  .queue-table {
    --queue-drag-handle-width: 24px;
    --track-number-header-inset: var(--queue-drag-handle-width);
  }

  .table-numbered td.queue-track-number:first-child {
    width: 50px;
    max-width: 50px;
    white-space: nowrap;
  }
  .queue-drag-handle {
    display: inline-flex;
    width: var(--queue-drag-handle-width);
    min-height: 24px;
    align-items: center;
    justify-content: center;
    vertical-align: middle;
    cursor: grab;
  }
  .queue-drag-handle:active { cursor: grabbing; }
  .queue-drop-before > td { border-top: 2px solid var(--app-accent); }
  .queue-drop-after > td { border-bottom: 2px solid var(--app-accent); }
  .queue-banner-empty-controls { margin-top: 12px; }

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
