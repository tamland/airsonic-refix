<template>
  <td class="text-center" @click.stop="">
    <OverflowMenu>
      <DropdownItem v-if="!track.isUnavailable" icon="plus" @click="setNextInQueue()">
        {{ $t('playNext') }}
      </DropdownItem>
      <DropdownItem v-if="!track.isUnavailable" icon="plus" @click="addToQueue()">
        {{ $t('addToQueue') }}
      </DropdownItem>
      <DropdownItem v-if="!track.isStream" icon="plus" @click="showPlaylistSelect = true">
        {{ $t('addToPlaylist') }}
      </DropdownItem>
      <DropdownItem v-if="!track.isStream" :icon="isFavourite ? 'heart-fill' : 'heart'" @click="toggleFavourite()">
        {{ $t('favourite') }}
      </DropdownItem>
      <slot name="download">
        <DropdownItem v-if="!track.isStream" icon="download" @click="download()">
          {{ $t('download') }}
        </DropdownItem>
      </slot>
      <slot :item="track" />
    </OverflowMenu>

    <b-modal v-model="showPlaylistSelect" :title="$t('addToPlaylist')" no-footer>
      <div class="list-group list-group-flush">
        <button
          v-for="item in playlistStore.playlists" :key="item.id"
          type="button" class="list-group-item list-group-item-action text-truncate"
          @click="addToPlaylist(item.id)"
        >
          {{ item.name }}
        </button>
      </div>
    </b-modal>
  </td>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { useFavouriteStore } from '@/library/favourite/store'
  import { usePlaylistStore } from '@/library/playlist/store'
  import { usePlayerStore } from '@/player/store'
  import { Track } from '@/shared/api'

  export default defineComponent({
    props: {
      track: { type: Object, required: true },
    },
    setup() {
      return {
        favouriteStore: useFavouriteStore(),
        playlistStore: usePlaylistStore(),
        playerStore: usePlayerStore(),
      }
    },
    data() {
      return {
        showPlaylistSelect: false,
      }
    },
    computed: {
      isFavourite(): boolean {
        return !!this.favouriteStore.tracks[this.track.id]
      },
    },
    methods: {
      toggleFavourite() {
        return this.favouriteStore.toggle('track', this.track.id)
      },
      download() {
        window.location.href = this.$api.getDownloadUrl(this.track.id)
      },
      setNextInQueue() {
        return this.playerStore.setNextInQueue([this.track as Track])
      },
      addToQueue() {
        return this.playerStore.addToQueue([this.track as Track])
      },
      addToPlaylist(playlistId: string) {
        this.showPlaylistSelect = false
        return this.playlistStore.addTracks(playlistId, [this.track.id])
      },
    }
  })
</script>
