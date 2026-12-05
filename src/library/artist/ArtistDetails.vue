<template>
  <ContentLoader v-slot :loading="item == null">
    <PageBanner class="artwork-banner" :title="item.name" :eyebrow="$t('artist')">
      <div class="artwork-banner-content">
        <div v-if="item.image" class="artwork-banner-artwork">
          <img :src="item.image" :alt="item.name">
          <span class="artwork-banner-artwork-tint" />
        </div>
        <div class="artwork-banner-details">
          <div class="d-flex flex-wrap align-items-center gap-2">
            <div v-if="item.genres.length" class="d-flex flex-wrap gap-2 w-100">
              <router-link
                v-for="{ name: genre } in item.genres"
                :key="genre"
                class="artwork-banner-pill artwork-banner-genre"
                :to="{name: 'genre', params: { id: genre }}"
              >
                {{ genre }}
              </router-link>
            </div>
            <span class="artwork-banner-pill">{{ $tc('albumCount', item.albumCount) }}</span>
            <span class="artwork-banner-pill">{{ $tc('trackCount', item.trackCount) }}</span>
          </div>

          <div v-if="item.lastFmUrl || item.musicBrainzUrl" class="d-flex gap-2 mt-2">
            <ExternalLink v-if="item.lastFmUrl" :href="item.lastFmUrl" class="btn btn-link p-0" title="Last.fm">
              <IconLastFm />
            </ExternalLink>
            <ExternalLink v-if="item.musicBrainzUrl" :href="item.musicBrainzUrl" class="btn btn-link p-0" title="MusicBrainz">
              <IconMusicBrainz />
            </ExternalLink>
          </div>

          <OverflowFade v-if="item.description" class="mt-3">
            {{ item.description }}
          </OverflowFade>

          <div class="banner-actions text-nowrap">
            <b-button variant="primary" :disabled="item.topTracks.length === 0" class="me-2" @click="playNow">
              <Icon icon="play" /> {{ $t('play') }}
            </b-button>
            <b-button variant="transparent" :disabled="item.topTracks.length === 0" class="me-2" :title="$t('shuffle')" @click="shuffleNow">
              <Icon icon="shuffle" />
            </b-button>
            <b-button variant="transparent" class="me-2" :title="$t('favourite')" @click="toggleFavourite">
              <Icon :icon="isFavourite ? 'heart-fill' : 'heart'" />
            </b-button>
          </div>
        </div>
      </div>
    </PageBanner>

    <template v-if="item.topTracks.length > 0">
      <div class="d-flex justify-content-between mt-5 mb-2">
        <h3 class="my-0">
          {{ $t('topTracks') }}
        </h3>
        <router-link :to="{name: 'artist-tracks', params: { id }}">
          {{ $t('viewAll') }}
        </router-link>
      </div>
      <TrackList :tracks="item.topTracks" no-artist />
    </template>

    <section v-for="{ releaseType, albums } in albumSections" :key="releaseType" class="album-timeline mt-5">
      <h3 class="mb-3">
        {{ formatReleaseType(releaseType) }}
      </h3>
      <AlbumList :items="albums" hide-artist>
        <template #tile-heading="{ item: album, index }">
          <div class="album-timeline-date">
            <h4 v-if="index === 0 || releaseYear(album) !== releaseYear(albums[index - 1])">
              {{ releaseYear(album) || $t('unknownYear') }}
            </h4>
          </div>
        </template>
      </AlbumList>
    </section>

    <template v-if="item.similarArtist.length > 0">
      <h3 class="mt-5">
        {{ $t('similarArtists') }}
      </h3>
      <ArtistList :items="item.similarArtist" />
    </template>
  </ContentLoader>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import AlbumList from '@/library/album/AlbumList.vue'
  import ArtistList from '@/library/artist/ArtistList.vue'
  import TrackList from '@/library/track/TrackList.vue'
  import { useFavouriteStore } from '@/library/favourite/store'
  import OverflowFade from '@/shared/components/OverflowFade.vue'
  import { Album } from '@/shared/api'
  import { groupBy, orderBy } from 'lodash-es'
  import IconLastFm from '@/shared/components/IconLastFm.vue'
  import IconMusicBrainz from '@/shared/components/IconMusicBrainz.vue'
  import { usePlayerStore } from '@/player/store'

  export default defineComponent({
    components: {
      PageBanner,
      IconMusicBrainz,
      IconLastFm,
      AlbumList,
      ArtistList,
      OverflowFade,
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
        item: null as any,
      }
    },
    computed: {
      isFavourite(): boolean {
        return !!this.favouriteStore.artists[this.id]
      },
      albumSections(): { releaseType: string, albums: Album[] }[] {
        const albums: Album[] = this.item?.albums ?? []
        const grouped = groupBy(albums, album => album.releaseType || 'ALBUM')
        const groupOrder = ['ALBUM', 'EP', 'SINGLE']
        const groups = Object.entries(grouped).sort(([aType], [bType]) => {
          const [a, b] = [groupOrder.indexOf(aType), groupOrder.indexOf(bType)]
          if (a === -1 && b === -1) return 0
          if (a === -1) return 1
          if (b === -1) return -1
          return a - b
        })
        return groups.map(([releaseType, albums]) => ({
          releaseType,
          albums: orderBy(albums, [album => this.releaseYear(album) || Infinity, 'name']),
        }))
      },
    },
    watch: {
      id: {
        immediate: true,
        async handler(value: string) {
          this.item = null
          this.item = await this.$api.getArtistDetails(value)
        }
      }
    },
    methods: {
      releaseYear(album: Album) {
        return album.year > 0 ? album.year : 0
      },
      formatReleaseType(value: string) {
        switch (value.toUpperCase()) {
        case 'ALBUM': return this.$t('albums')
        case 'EP': return this.$t('eps')
        case 'SINGLE': return this.$t('singles')
        case 'COMPILATION': return this.$t('compilations')
        default: return value
        }
      },
      playNow() {
        return this.playerStore.playNow(this.item.topTracks)
      },
      shuffleNow() {
        return this.playerStore.shuffleNow(this.item.topTracks)
      },
      toggleFavourite() {
        return this.favouriteStore.toggle('artist', this.id)
      },
    }
  })
</script>
<style scoped src="@/shared/components/artwork-banner.css"></style>
<style scoped>
  .album-timeline :deep(.tiles) {
    row-gap: 1.5rem;
  }

  .album-timeline-date {
    min-height: 1.875rem;
    margin-bottom: 0.75rem;
    padding-bottom: 0.375rem;
    border-bottom: 2px solid var(--bs-border-color);
  }

  .album-timeline-date h4 {
    margin: 0;
    overflow: hidden;
    font-size: 1rem;
    font-variant-numeric: tabular-nums;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .album-timeline :deep(.tile-carousel-viewport) {
    overflow: visible;
    cursor: auto;
  }
</style>
