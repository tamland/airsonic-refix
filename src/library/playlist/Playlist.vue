<template>
  <ContentLoader v-slot :loading="playlist == null">
    <PageBanner
      class="random-playlist-banner"
      :title="playlist.name"
      :eyebrow="id === 'random' ? 'RANDOM PLAYLIST' : 'PLAYLIST'"
    >
      <div class="random-playlist-content">
        <div v-if="bannerImage" class="random-playlist-artwork">
          <img :src="bannerImage" :alt="playlist.name">
          <span class="random-playlist-artwork-tint" />
        </div>
        <div class="random-playlist-details">
          <div class="d-flex flex-wrap align-items-center">
            <strong>{{ playlist.trackCount }}</strong>&nbsp;tracks
            <span class="mx-2">·</span>
            <strong>{{ formatDuration(playlist.duration) }}</strong>
            <template v-if="playlist.isPublic">
              <span class="mx-2">·</span>
              <span class="badge bg-secondary rounded-pill">Public</span>
            </template>
          </div>
          <div v-if="id === 'random' && playlist.tracks[0]" class="mt-2">
            {{ playlist.tracks[0].title }}
            <span v-if="playlist.tracks[0].artists.length">
              · {{ playlist.tracks[0].artists.map(artist => artist.name).join(', ') }}
            </span>
          </div>
          <OverflowFade v-if="id !== 'random' && playlist.comment" class="mt-2">
            {{ playlist.comment }}
          </OverflowFade>
          <div class="text-nowrap mt-3">
            <b-button variant="light" :disabled="playlist.tracks.length === 0" class="me-2" @click.stop="playOrPause">
              <Icon :icon="isCurrentPlaylistPlaying ? 'pause' : 'play'" /> {{ isCurrentPlaylistPlaying ? 'Pause' : 'Play' }}
            </b-button>
            <b-button variant="transparent" class="me-2" :disabled="playlist.tracks.length === 0" title="Shuffle" @click="shuffleNow">
              <Icon icon="shuffle" />
            </b-button>
            <b-button
              v-if="id === 'random' && playlist.tracks[0]"
              variant="transparent"
              :disabled="playlist.tracks[0].isStream"
              :title="isRandomTrackFavourite ? 'Remove from favourites' : 'Add to favourites'"
              @click="toggleRandomTrackFavourite"
            >
              <Icon :icon="isRandomTrackFavourite ? 'heart-fill' : 'heart'" />
            </b-button>
            <OverflowMenu v-if="id !== 'random'" variant="transparent" class="ms-auto">
              <DropdownItem icon="edit" :disabled="playlist.isReadOnly" @click="showEditModal = true">
                Edit
              </DropdownItem>
              <hr class="dropdown-divider">
              <DropdownItem icon="x" variant="danger" :disabled="playlist.isReadOnly" @click="deletePlaylist()">
                Delete
              </DropdownItem>
            </OverflowMenu>
          </div>
        </div>
      </div>
    </PageBanner>    <TrackList v-if="playlist.tracks.length > 0" :tracks="playlist.tracks" class="mt-3">
      <template #context-menu="{index}">
        <hr class="dropdown-divider">
        <DropdownItem icon="x" variant="danger" :disabled="playlist.isReadOnly" @click="removeTrack(index)">
          Remove
        </DropdownItem>
      </template>
    </TrackList>
    <EmptyIndicator v-else icon="playlist" label="This playlist is empty" />
    <EditModal v-model:visible="showEditModal" :item="playlist" centered hide-cancel pill @confirm="updatePlaylist">
      <template #title>
        Edit Playlist
      </template>
      <template #default="{ item }">
        <div class="mb-3">
          <label class="form-label">Name</label>
          <input v-model="item.name" class="form-control" type="text">
        </div>
        <div class="mb-3">
          <label class="form-label">Comment</label>
          <textarea v-model="item.comment" class="form-control" />
        </div>
        <div class="mb-3">
          <label class="form-label">Public</label>
          <SwitchInput v-model="item.isPublic" />
        </div>
      </template>
    </EditModal>
  </ContentLoader>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import EditModal from '@/shared/components/EditModal.vue'
  import { usePlaylistStore } from '@/library/playlist/store'
  import SwitchInput from '@/shared/components/SwitchInput.vue'
  import { formatDuration } from '@/shared/utils'
  import { usePlayerStore } from '@/player/store'
  import { useFavouriteStore } from '@/library/favourite/store'
  import OverflowFade from '@/shared/components/OverflowFade.vue'

  export default defineComponent({
    components: {
      PageBanner,
      OverflowFade,
      SwitchInput,
      TrackList,
      EditModal,
    },
    props: {
      id: { type: String, required: true }
    },
    setup() {
      return {
        playlistStore: usePlaylistStore(),
        playerStore: usePlayerStore(),
        favouriteStore: useFavouriteStore(),
        formatDuration,
      }
    },
    data() {
      return {
        playlist: null as any,
        showEditModal: false,
      }
    },
    computed: {
      isCurrentPlaylist(): boolean {
        const tracks = this.playlist?.tracks?.filter((track: any) => track.url && !track.isUnavailable) || []
        const queue = this.playerStore.queue || []
        const trackIds = new Set(tracks.map((track: any) => track.id))
        return tracks.length > 0 && queue.length === tracks.length && queue.every(track => trackIds.has(track.id))
      },
      isCurrentPlaylistPlaying(): boolean {
        return this.isCurrentPlaylist && this.playerStore.isPlaying
      },
      isRandomTrackFavourite(): boolean {
        const track = this.playlist?.tracks[0]
        return Boolean(track && this.favouriteStore.tracks[track.id])
      },
      bannerImage(): string | undefined {
        return this.playlist?.image || this.playlist?.tracks?.[0]?.image
      },
    },
    watch: {
      id: {
        immediate: true,
        handler(value: string) {
          this.playlist = null
          this.$api.getPlaylist(value).then(playlist => {
            this.playlist = playlist
          })
        }
      }
    },
    methods: {
      playOrPause() {
        if (this.isCurrentPlaylist) return this.playerStore.playPause()
        return this.id === 'random' ? this.playRandomNow() : this.playNow()
      },
      playNow() {
        return this.playerStore.playNow(this.playlist.tracks)
      },
      playRandomNow() {
        const tracks = this.playlist?.tracks?.filter((track: any) => track.url && !track.isUnavailable) || []
        if (tracks.length === 0) return
        this.playerStore.setShuffle(false)
        return this.playerStore.playTrackList(tracks, 0)
      },
      shuffleNow() {
        return this.playerStore.shuffleNow(this.playlist.tracks)
      },
      toggleRandomTrackFavourite() {
        const track = this.playlist?.tracks[0]
        if (track && !track.isStream) return this.favouriteStore.toggle('track', track.id)
      },
      removeTrack(index: number) {
        this.playlist.tracks.splice(index, 1)
        return this.playlistStore.removeTrack(this.id, index)
      },
      updatePlaylist(value: any) {
        this.playlist = value
        return this.playlistStore.update(this.playlist)
      },
      deletePlaylist() {
        return this.playlistStore.delete(this.id).then(() => {
          this.$router.replace({ name: 'playlists' })
        })
      },
    }
  })
</script>
<style scoped>
  .random-playlist-banner { align-items: flex-start; z-index: 10; overflow: visible; }
  .random-playlist-banner :deep(.banner-copy) { width: 100%; }
  .random-playlist-content { display: flex; align-items: center; min-height: 184px; margin-top: 12px; }
  .random-playlist-artwork { position: absolute; z-index: 1; top: 0; right: 0; height: 100%; width: auto; aspect-ratio: 1; overflow: hidden; border-radius: 16px; }
  .random-playlist-artwork::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(17, 27, 53, .98) 0%, rgba(17, 27, 53, .82) 20%, rgba(17, 27, 53, .34) 56%, transparent 100%); pointer-events: none; }
  .random-playlist-artwork img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .random-playlist-artwork-tint { position: absolute; inset: 0; background: var(--app-accent); opacity: var(--app-artwork-tint-opacity); mix-blend-mode: color; pointer-events: none; transition: opacity .2s ease; }
  .random-playlist-artwork:hover .random-playlist-artwork-tint { opacity: 0; }
  .random-playlist-details { position: relative; z-index: 3; min-width: 0; padding-right: min(26vw, 270px); }
  @media (max-width: 575px) {
    .random-playlist-content { min-height: 132px; align-items: flex-start; }
    .random-playlist-details { padding-right: 112px; }
    .random-playlist-details .text-nowrap { white-space: normal !important; }
  }
</style>
