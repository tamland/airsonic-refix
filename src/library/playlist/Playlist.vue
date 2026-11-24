<template>
  <ContentLoader v-slot :loading="playlist == null">
    <PageBanner
      class="artwork-banner"
      :title="id === 'random' ? $t('random') : playlist.name"
      :eyebrow="id === 'random' ? $t('randomPlaylist') : $t('playlist')"
    >
      <div class="artwork-banner-content">
        <div v-if="bannerImage" class="artwork-banner-artwork">
          <img :src="bannerImage" :alt="playlist.name">
          <span class="artwork-banner-artwork-tint" />
        </div>
        <div class="artwork-banner-details artwork-banner-details-bottom">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <span class="artwork-banner-pill">{{ $tc('trackCount', playlist.trackCount) }}</span>
            <span class="artwork-banner-pill">{{ formatDuration(playlist.duration) }}</span>
            <span v-if="playlist.isPublic" class="artwork-banner-pill">{{ $t('public') }}</span>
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
          <div class="banner-actions text-nowrap">
            <b-button variant="primary" :disabled="playlist.tracks.length === 0" class="me-2" @click.stop="playOrPause">
              <Icon :icon="isCurrentPlaylistPlaying ? 'pause' : 'play'" /> {{ isCurrentPlaylistPlaying ? $t('pause') : $t('play') }}
            </b-button>
            <b-button variant="transparent" class="me-2" :disabled="playlist.tracks.length === 0" :title="$t('shuffle')" @click="shuffleNow">
              <Icon icon="shuffle" />
            </b-button>
            <b-button
              v-if="id === 'random' && playlist.tracks[0]"
              variant="transparent"
              :disabled="playlist.tracks[0].isStream"
              :title="isRandomTrackFavourite ? $t('removeFromFavourites') : $t('addToFavourites')"
              @click="toggleRandomTrackFavourite"
            >
              <Icon :icon="isRandomTrackFavourite ? 'heart-fill' : 'heart'" />
            </b-button>
            <OverflowMenu v-if="id !== 'random'" variant="transparent" class="ms-auto">
              <DropdownItem icon="edit" :disabled="playlist.isReadOnly" @click="showEditModal = true">
                {{ $t('edit') }}
              </DropdownItem>
              <hr class="dropdown-divider">
              <DropdownItem icon="x" variant="danger" :disabled="playlist.isReadOnly" @click="deletePlaylist()">
                {{ $t('delete') }}
              </DropdownItem>
            </OverflowMenu>
          </div>
        </div>
      </div>
    </PageBanner>
    <TrackList v-if="playlist.tracks.length > 0" :tracks="playlist.tracks" class="mt-3">
      <template #context-menu="{index}">
        <hr class="dropdown-divider">
        <DropdownItem icon="x" variant="danger" :disabled="playlist.isReadOnly" @click="removeTrack(index)">
          {{ $t('remove') }}
        </DropdownItem>
      </template>
    </TrackList>
    <EmptyIndicator v-else icon="playlist" :label="$t('thisPlaylistIsEmpty')" />
    <EditModal v-model:visible="showEditModal" :item="playlist" @confirm="updatePlaylist">
      <template #title>
        {{ $t('editPlaylist') }}
      </template>
      <template #default="{ item }">
        <div class="mb-3">
          <label class="form-label">{{ $t('name') }}</label>
          <input v-model="item.name" class="form-control" type="text">
        </div>
        <div class="mb-3">
          <label class="form-label">{{ $t('comment') }}</label>
          <textarea v-model="item.comment" class="form-control" />
        </div>
        <div class="mb-3">
          <label class="form-label">{{ $t('public') }}</label>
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
      async playOrPause() {
        if (this.isCurrentPlaylistPlaying) return this.playerStore.pause()
        const playlistTracks: import('@/shared/api').Track[] = this.playlist.tracks
        const tracks = this.id === 'random'
          ? playlistTracks.filter(track => track.url && !track.isUnavailable)
          : playlistTracks
        if (tracks.length === 0) return
        if (this.isCurrentPlaylist) {
          await this.playerStore.resume()
        } else {
          await this.playerStore.playNow(tracks)
        }
        return this.$router.push({ name: 'queue' })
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
          this.$router.replace({ name: 'playlists-default' })
        })
      },
    }
  })
</script>
<style scoped src="@/shared/components/artwork-banner.css"></style>
