<template>
  <div v-if="album">
    <PageBanner class="artwork-banner" :title="album.name" :eyebrow="$t('album')">
      <div class="artwork-banner-content">
        <div v-if="album.image" class="artwork-banner-artwork">
          <img :src="album.image" :alt="album.name">
          <span class="artwork-banner-artwork-tint" />
        </div>
        <div class="artwork-banner-details">
          <h2 v-if="album.artists.some(artist => artist.name)" class="album-artists">
            <span v-for="(artist, index) in album.artists" :key="artist.id || index">
              <span v-if="index > 0">, </span>
              <router-link v-if="artist.id" :to="{name: 'artist', params: { id: artist.id }}">
                {{ artist.name }}
              </router-link>
              <span v-else>{{ artist.name }}</span>
            </span>
          </h2>

          <div class="d-flex flex-wrap align-items-center gap-2">
            <div v-if="album.genres.length" class="d-flex flex-wrap gap-2 w-100">
              <router-link
                v-for="{ name: genre } in album.genres"
                :key="genre"
                class="artwork-banner-pill artwork-banner-genre"
                :to="{name: 'genre', params: { id: genre }}"
              >
                {{ genre }}
              </router-link>
            </div>
            <span v-if="album.year" class="artwork-banner-pill">{{ $t('releaseYear', { value: String(album.year) }) }}</span>
            <span v-if="dateAdded" class="artwork-banner-pill">{{ $t('addedToLibrary', { value: dateAdded }) }}</span>
            <span v-if="albumDuration" class="artwork-banner-pill">{{ $t('length', { value: albumDuration }) }}</span>
            <span v-for="format in audioFormats" :key="format.suffix" class="artwork-banner-pill">
              <Icon :icon="format.icon" />
              <span>{{ format.suffix.toUpperCase() }}<template v-if="format.bitrate"> · {{ $t('bitrate', { bitrate: format.bitrate }) }}</template></span>
            </span>
          </div>

          <div v-if="album.lastFmUrl || album.musicBrainzUrl" class="d-flex gap-2 mt-2">
            <ExternalLink v-if="album.lastFmUrl" :href="album.lastFmUrl" class="btn btn-link p-0" title="Last.fm">
              <IconLastFm />
            </ExternalLink>
            <ExternalLink v-if="album.musicBrainzUrl" :href="album.musicBrainzUrl" class="btn btn-link p-0" title="MusicBrainz">
              <IconMusicBrainz />
            </ExternalLink>
          </div>

          <OverflowFade v-if="album.description" class="mt-3">
            {{ album.description }}
          </OverflowFade>

          <div class="banner-actions text-nowrap">
            <b-button variant="primary" class="me-2" @click="playNow">
              <Icon icon="play" /> {{ $t('play') }}
            </b-button>
            <b-button variant="transparent" class="me-2" :title="$t('shuffle')" @click="shuffleNow">
              <Icon icon="shuffle" />
            </b-button>
            <b-button variant="transparent" class="me-2" :title="$t('favourite')" @click="toggleFavourite">
              <Icon :icon="isFavourite ? 'heart-fill' : 'heart'" />
            </b-button>
            <OverflowMenu variant="transparent">
              <DropdownItem icon="plus" @click="setNextInQueue">
                {{ $t('playNext') }}
              </DropdownItem>
              <DropdownItem icon="plus" @click="addToQueue">
                {{ $t('addToQueue') }}
              </DropdownItem>
            </OverflowMenu>
          </div>
        </div>
      </div>
    </PageBanner>
    <div class="row">
      <div class="col">
        <TrackList :tracks="tracks" show-disc-headings show-format no-album />
      </div>
    </div>
  </div>
  <div v-else-if="loadFailed" class="py-3">
    <p role="alert">
      {{ $t('couldNotLoadThisAlbum') }}
    </p>
    <b-button variant="primary" @click="loadAlbum">
      {{ $t('retry') }}
    </b-button>
  </div>
  <div v-else class="d-flex justify-content-center py-3" role="status">
    <span class="spinner-border" aria-hidden="true" />
    <span class="visually-hidden">{{ $t('loadingAlbum') }}</span>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import { Album, Track } from '@/shared/api'
  import { formatDuration } from '@/shared/utils'
  import { useFavouriteStore } from '@/library/favourite/store'
  import IconLastFm from '@/shared/components/IconLastFm.vue'
  import IconMusicBrainz from '@/shared/components/IconMusicBrainz.vue'
  import OverflowFade from '@/shared/components/OverflowFade.vue'
  import { usePlayerStore } from '@/player/store'

  import { audioFormatIcon, formatAddedDate } from '@/shared/bannerMetadata'

  export default defineComponent({
    name: 'AlbumDetails',
    components: {
      PageBanner,
      OverflowFade,
      IconMusicBrainz,
      IconLastFm,
      TrackList,
    },
    props: {
      id: { type: String, required: true }
    },
    setup() {
      return {
        favouriteStore: useFavouriteStore(),
        playerStore: usePlayerStore(),
      }
    },
    data() {
      return {
        album: null as null | Album,
        loadFailed: false,
      }
    },
    computed: {
      albumDuration(): string {
        const duration = this.album?.duration
        if (duration && Number.isFinite(duration) && duration > 0) return formatDuration(duration)

        const tracks = this.album?.tracks
        if (!tracks?.length || !tracks.every(track => Number.isFinite(track.duration) && track.duration > 0)) return ''

        return formatDuration(tracks.reduce((total, track) => total + track.duration, 0))
      },
      dateAdded(): string {
        return formatAddedDate(this.album?.createdAt)
      },
      tracks(): Track[] {
        return [...(this.album?.tracks ?? [])].sort((a, b) => (a.discNumber ?? 1) - (b.discNumber ?? 1))
      },
      audioFormats() {
        const bitratesByFormat = new Map<string, number[]>()
        for (const track of this.tracks) {
          const suffix = track.suffix?.trim().toLowerCase().replace(/^\./, '')
          if (!suffix) continue

          const bitrates = bitratesByFormat.get(suffix) ?? []
          if (track.bitRate && track.bitRate > 0) bitrates.push(track.bitRate)
          bitratesByFormat.set(suffix, bitrates)
        }
        return Array.from(bitratesByFormat, ([suffix, bitrates]) => {
          const min = Math.min(...bitrates)
          const max = Math.max(...bitrates)
          return {
            suffix,
            icon: audioFormatIcon(suffix),
            bitrate: bitrates.length ? (min === max ? String(min) : `${min}–${max}`) : '',
          }
        })
      },
      isFavourite(): boolean {
        return !!this.favouriteStore.albums[this.id]
      },
    },
    created() {
      this.loadAlbum()
    },
    methods: {
      async loadAlbum() {
        this.loadFailed = false
        try {
          this.album = await this.$api.getAlbumDetails(this.id)
        } catch {
          this.loadFailed = true
          return
        }
        this.$api.enrichAlbum(this.album).then(album => {
          this.album = album
        }).catch(() => {
          // Optional metadata can be unavailable while library tracks remain playable.
        })
      },
      playNow() {
        return this.playerStore.playNow(this.tracks)
      },
      shuffleNow() {
        return this.playerStore.shuffleNow(this.tracks)
      },
      setNextInQueue() {
        if (this.album) {
          return this.playerStore.setNextInQueue(this.tracks)
        }
      },
      addToQueue() {
        if (this.album) {
          return this.playerStore.addToQueue(this.tracks)
        }
      },
      toggleFavourite() {
        return this.favouriteStore.toggle('album', this.id)
      },
    }
  })
</script>
<style scoped src="@/shared/components/artwork-banner.css"></style>
