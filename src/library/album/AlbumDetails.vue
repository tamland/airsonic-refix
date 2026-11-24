<template>
  <div v-if="album">
    <PageBanner class="album-banner" :title="album.name" eyebrow="ALBUM">
      <div class="album-banner-content">
        <div v-if="album.image" class="album-banner-artwork">
          <img :src="album.image" :alt="album.name">
          <span class="album-banner-artwork-tint" />
        </div>
        <div class="album-banner-details">
          <div class="d-flex flex-wrap align-items-center">
            <div>
              by
              <span v-for="(artist, index) in album.artists" :key="artist.id || index">
                <span v-if="index > 0">, </span>
                <router-link v-if="artist.id" :to="{name: 'artist', params: { id: artist.id }}">
                  {{ artist.name }}
                </router-link>
                <span v-else>{{ artist.name }}</span>
              </span>
            </div>

            <template v-if="album.year">
              <span class="mx-2">•</span> {{ album.year }}
            </template>

            <template v-if="album.genres.length">
              <span class="mx-2">•</span>
              <span v-for="({ name: genre }, index) in album.genres" :key="genre">
                <span v-if="index > 0">, </span>
                <router-link :to="{name: 'genre', params: { id: genre }}">
                  {{ genre }}
                </router-link>
              </span>
            </template>

            <template v-if="album.lastFmUrl || album.musicBrainzUrl">
              <span class="mx-2">•</span>
              <div class="d-flex flex-nowrap">
                <ExternalLink v-if="album.lastFmUrl" :href="album.lastFmUrl" class="btn btn-link p-0 me-2" title="Last.fm">
                  <IconLastFm />
                </ExternalLink>
                <ExternalLink v-if="album.musicBrainzUrl" :href="album.musicBrainzUrl" class="btn btn-link me-2 p-0" title="MusicBrainz">
                  <IconMusicBrainz />
                </ExternalLink>
              </div>
            </template>
          </div>

          <OverflowFade v-if="album.description" class="mt-3">
            {{ album.description }}
          </OverflowFade>

          <div class="banner-actions text-nowrap mt-3">
            <b-button variant="primary" class="me-2" @click="playNow">
              <Icon icon="play" /> Play
            </b-button>
            <b-button variant="transparent" class="me-2" title="Shuffle" @click="shuffleNow">
              <Icon icon="shuffle" />
            </b-button>
            <b-button variant="transparent" class="me-2" title="Favourite" @click="toggleFavourite">
              <Icon :icon="isFavourite ? 'heart-fill' : 'heart'" />
            </b-button>
            <OverflowMenu variant="transparent">
              <DropdownItem icon="plus" @click="setNextInQueue">
                Play next
              </DropdownItem>
              <DropdownItem icon="plus" @click="addToQueue">
                Add to queue
              </DropdownItem>
            </OverflowMenu>
          </div>
        </div>
      </div>
    </PageBanner>
    <div class="row">
      <div class="col">
        <TrackList :tracks="tracks" show-disc-headings no-album />
      </div>
    </div>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import { Album, Track } from '@/shared/api'
  import { useFavouriteStore } from '@/library/favourite/store'
  import IconLastFm from '@/shared/components/IconLastFm.vue'
  import IconMusicBrainz from '@/shared/components/IconMusicBrainz.vue'
  import OverflowFade from '@/shared/components/OverflowFade.vue'
  import { usePlayerStore } from '@/player/store'

  export default defineComponent({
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
      }
    },
    computed: {
      tracks(): Track[] {
        return [...(this.album?.tracks ?? [])].sort((a, b) => (a.discNumber ?? 1) - (b.discNumber ?? 1))
      },
      isFavourite(): boolean {
        return !!this.favouriteStore.albums[this.id]
      },
    },
    async created() {
      this.album = await this.$api.getAlbumDetails(this.id)
    },
    methods: {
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
<style scoped>
  .album-banner { align-items: flex-start; }
  .album-banner :deep(.banner-copy) { width: 100%; }
  .album-banner-content { display: flex; align-items: center; min-height: 184px; margin-top: 12px; }
  .album-banner-artwork { position: absolute; z-index: 1; top: 0; right: 0; height: 100%; width: auto; aspect-ratio: 1; overflow: hidden; border-radius: 16px; }
  .album-banner-artwork::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(17, 27, 53, .98) 0%, rgba(17, 27, 53, .82) 20%, rgba(17, 27, 53, .34) 56%, transparent 100%); pointer-events: none; }
  .album-banner-artwork img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .album-banner-artwork-tint { position: absolute; inset: 0; background: var(--app-accent); opacity: var(--app-artwork-tint-opacity); mix-blend-mode: color; pointer-events: none; transition: opacity .2s ease; }
  .album-banner-artwork:hover .album-banner-artwork-tint { opacity: 0; }
  .album-banner-details { position: relative; z-index: 2; min-width: 0; padding-right: min(26vw, 270px); }
  @media (max-width: 575px) {
    .album-banner-content { min-height: 132px; align-items: flex-start; }
    .album-banner-details { padding-right: 112px; }
  }
</style>
