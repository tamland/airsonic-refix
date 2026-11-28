<template>
  <div class="discover-home">
    <ContentLoader :loading="loading">
      <PageBanner
        :title="greeting"
        :eyebrow="$t('whereWordsFailMusicSpeaks')"
        large
      >
        <div v-if="libraryCounts" class="d-flex flex-wrap gap-2 mt-3">
          <span class="artwork-banner-pill">
            <Icon icon="artist" aria-hidden="true" /> {{ $tc('artistCount', libraryCounts.artists) }}
          </span>
          <span class="artwork-banner-pill">
            <Icon icon="album" aria-hidden="true" /> {{ $tc('albumCount', libraryCounts.albums) }}
          </span>
          <span class="artwork-banner-pill">
            <Icon icon="song" aria-hidden="true" /> {{ $tc('trackCount', libraryCounts.tracks) }}
          </span>
        </div>
        <template v-if="listeners.length" #aside>
          <section class="listening-now" aria-labelledby="listening-now-heading">
            <header class="listening-now-header">
              <h2 id="listening-now-heading">
                <Icon icon="headphones" aria-hidden="true" />
                {{ $t('listeningNow') }}
              </h2>
              <span class="artwork-banner-pill">{{ $t('listenersOnline', {count: listeners.length}) }}</span>
            </header>
            <div
              ref="listenerViewport"
              class="listener-viewport"
              :class="{'listener-viewport-looping': listeners.length > 1, 'listener-viewport-dragging': draggingListeners}"
              @wheel="scrollListenersWithWheel"
              @pointerdown="startListenerDrag"
              @pointermove="moveListenerDrag"
              @pointerup="endListenerDrag"
              @pointerleave="endListenerDrag"
              @pointercancel="endListenerDrag"
              @lostpointercapture="endListenerDrag"
              @click.capture="preventListenerDragClick"
              @dragstart.prevent
            >
              <ul
                v-for="copy in (listeners.length > 1 ? 2 : 1)"
                :key="copy"
                class="listening-now-list"
                :aria-hidden="copy === 2 ? 'true' : undefined"
              >
                <li v-for="listener in listeners" :key="listener.username.toLowerCase()">
                  <div class="listener-name listener-label" :title="listener.username">
                    {{ listener.username }}
                  </div>
                  <div class="listener-track">
                    <div v-if="listener.coverArt" class="listener-artwork">
                      <img :src="$api.getCoverArtUrlForId(listener.coverArt)" alt="" loading="lazy">
                      <span class="artwork-banner-artwork-tint" aria-hidden="true" />
                    </div>
                    <Icon v-else class="listener-artwork" icon="album" aria-hidden="true" />
                    <div>
                      <router-link
                        v-if="listener.album && listener.albumId"
                        class="listener-label"
                        :title="listener.album"
                        :to="{name: 'album', params: {id: listener.albumId}}"
                        :tabindex="copy === 2 ? -1 : undefined"
                      >
                        {{ listener.album }}
                      </router-link>
                      <span v-else-if="listener.album" class="listener-label" :title="listener.album">
                        {{ listener.album }}
                      </span>
                      <router-link
                        v-if="listener.artist && listener.artistId"
                        class="listener-artist listener-label"
                        :title="listener.artist"
                        :to="{name: 'artist', params: {id: listener.artistId}}"
                        :tabindex="copy === 2 ? -1 : undefined"
                      >
                        {{ listener.artist }}
                      </router-link>
                      <div v-else-if="listener.artist" class="listener-artist listener-label" :title="listener.artist">
                        {{ listener.artist }}
                      </div>
                      <div class="listener-title">
                        <img class="listener-playback" src="./playback-bars.gif" alt="" width="14" height="14">
                        <router-link
                          v-if="listener.id"
                          class="listener-label"
                          :title="listener.title"
                          :to="{name: 'track', params: {id: listener.id}}"
                          :tabindex="copy === 2 ? -1 : undefined"
                        >
                          {{ listener.title }}
                        </router-link>
                        <span v-else class="listener-label" :title="listener.title">
                          {{ listener.title }}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
          </section>
        </template>
      </PageBanner>

      <section v-if="result['recently-added'].length" class="home-section">
        <div class="section-heading">
          <h2>{{ $t('newestAlbums') }}</h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'recently-added'}}">
            <Icon icon="album" aria-hidden="true" /> {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['recently-added']" carousel position-key="newest" />
      </section>

      <section v-if="result['recently-played'].length" class="home-section">
        <div class="section-heading">
          <h2 class="section-title-capitalized">
            {{ $t('recentlyPlayed') }}
          </h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'recently-played'}}">
            <Icon icon="album" aria-hidden="true" /> {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['recently-played']" carousel position-key="recently-played" />
      </section>

      <section v-if="albumsPlayedByOthers.length" class="home-section">
        <div class="section-heading">
          <h2>{{ $t('playedByOthersInPastHour') }}</h2>
        </div>
        <AlbumList :items="albumsPlayedByOthers" carousel :loop="false" position-key="played-by-others" />
      </section>

      <section v-if="result['most-played'].length" class="home-section">
        <div class="section-heading">
          <h2 class="section-title-capitalized">
            {{ $t('mostPlayed') }}
          </h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'most-played'}}">
            <Icon icon="album" aria-hidden="true" /> {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['most-played']" carousel position-key="most-played" />
      </section>

      <section v-if="result.genres.length" class="home-section genre-section">
        <div class="section-heading">
          <h2>{{ $t('browseByGenre') }}</h2>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <router-link
            v-for="genre in result.genres"
            :key="genre.id"
            class="nav-pill-neutral"
            :to="{name: 'genre', params: {id: genre.id}}"
          >
            <Icon icon="stack" aria-hidden="true" /> {{ genre.name }}
          </router-link>
        </div>
      </section>

      <section v-if="result.random.length" class="home-section random-albums-section">
        <div class="section-heading">
          <h2>{{ $t('randomAlbums') }}</h2>
          <router-link class="nav-pill-neutral" :to="{name: 'albums', params: {sort: 'random'}}">
            <Icon icon="album" aria-hidden="true" /> {{ $t('seeAll') }} <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result.random" carousel position-key="random" />
      </section>

      <EmptyIndicator v-if="empty" />
    </ContentLoader>
  </div>
</template>

<script lang="ts">
  import { computed, defineComponent, ref, watch } from 'vue'
  import { useRafFn } from '@vueuse/core'
  import AlbumList from '@/library/album/AlbumList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Album, GenreSummary } from '@/shared/api'
  import { usePlaybackActivity } from '@/shared/playbackActivity'
  import { useApi } from '@/shared'
  import { orderBy, uniqBy } from 'lodash-es'

  export default defineComponent({
    components: { AlbumList, PageBanner },
    setup() {
      const api = useApi()
      const activity = usePlaybackActivity()
      const albumsPlayedByOthers = ref<Album[]>([])
      const listeners = computed(() => {
        const playing = activity.otherEntries.filter(entry => !entry.state || entry.state === 'playing')
        return uniqBy(orderBy(playing, 'minutesAgo'), entry => entry.username.toLowerCase())
      })
      const listenerViewport = ref<HTMLDivElement | null>(null)
      const draggingListeners = ref(false)
      let drag: { pointerId: number; y: number } | undefined
      let suppressDragClick = false
      let pendingScroll = 0

      function scrollListeners(viewport: HTMLElement, pixels: number) {
        const loopHeight = viewport.firstElementChild?.getBoundingClientRect().height
        if (!loopHeight || viewport.scrollHeight <= viewport.clientHeight) return
        viewport.scrollTop = ((viewport.scrollTop + pixels) % loopHeight + loopHeight) % loopHeight
      }

      useRafFn(({ delta }) => {
        const viewport = listenerViewport.value
        if (!viewport?.isConnected || listeners.value.length < 2 || drag || viewport.matches(':hover')) return

        pendingScroll += Math.min(delta, 50) * 0.01
        const pixels = Math.trunc(pendingScroll)
        if (pixels) {
          pendingScroll -= pixels
          scrollListeners(viewport, pixels)
        }
        // Native scroll offsets may round to whole pixels. Draw the remainder between steps.
        viewport.style.setProperty('--listener-scroll-offset', `${-pendingScroll}px`)
      })

      function scrollListenersWithWheel(event: WheelEvent) {
        const viewport = listenerViewport.value
        const mode = event.deltaMode
        const delta = event.deltaY
        if (!viewport || event.ctrlKey || !delta || viewport.scrollHeight <= viewport.clientHeight) return
        event.preventDefault()
        const unit = mode === 1 ? 16 : mode === 2 ? viewport.clientHeight : 1
        scrollListeners(viewport, delta * unit)
      }

      function startListenerDrag(event: PointerEvent) {
        suppressDragClick = false
        const viewport = listenerViewport.value
        if (event.pointerType !== 'mouse' || event.button !== 0 || !viewport || viewport.scrollHeight <= viewport.clientHeight) return
        drag = { pointerId: event.pointerId, y: event.clientY }
      }

      function moveListenerDrag(event: PointerEvent) {
        const viewport = listenerViewport.value
        if (!viewport || drag?.pointerId !== event.pointerId) return
        const pixels = drag.y - event.clientY
        if (!draggingListeners.value) {
          if (Math.abs(pixels) < 4) return
          viewport.setPointerCapture(event.pointerId)
          draggingListeners.value = true
          suppressDragClick = true
        }
        drag.y = event.clientY
        scrollListeners(viewport, pixels)
      }

      function endListenerDrag(event: PointerEvent) {
        if (drag?.pointerId !== event.pointerId) return
        if (event.type === 'pointerleave' && draggingListeners.value) return
        drag = undefined
        draggingListeners.value = false
      }

      function preventListenerDragClick(event: MouseEvent) {
        if (event.detail && suppressDragClick) {
          event.preventDefault()
          event.stopPropagation()
          suppressDragClick = false
        }
      }

      const albumIds = computed(() => JSON.stringify([...new Set(activity.otherEntries
        .filter(entry => entry.albumId && entry.minutesAgo >= 0 && entry.minutesAgo < 60)
        .map(entry => entry.albumId))].sort()))

      watch(albumIds, async(ids, _, onCleanup) => {
        if (ids === '[]') {
          albumsPlayedByOthers.value = []
          return
        }
        let current = true
        onCleanup(() => { current = false })
        try {
          const albums = await api.getAlbumsPlayedByOthers(18, activity.otherEntries)
          if (current) albumsPlayedByOthers.value = albums
        } catch {
          // Keep the previous albums if the refresh fails.
        }
      }, { immediate: true })
      return {
        albumsPlayedByOthers,
        listeners,
        listenerViewport,
        draggingListeners,
        scrollListenersWithWheel,
        startListenerDrag,
        moveListenerDrag,
        endListenerDrag,
        preventListenerDragClick,
      }
    },
    data() {
      return {
        loading: true as boolean,
        libraryCounts: null as { artists: number; albums: number; tracks: number } | null,
        result: {
          'recently-added': [] as Album[],
          'recently-played': [] as Album[],
          'most-played': [] as Album[],
          random: [] as Album[],
          genres: [] as GenreSummary[],
        }
      }
    },
    computed: {
      empty(): boolean {
        return !this.albumsPlayedByOthers.length && Object.values(this.result).every(items => items.length === 0)
      },
      greeting(): string {
        const hour = new Date().getHours()
        if (hour >= 5 && hour < 12) return this.$t('goodMorning')
        if (hour >= 12 && hour < 17) return this.$t('goodAfternoon')
        return this.$t('goodEvening')
      }
    },
    created() {
      Promise.all([this.$api.getArtists(), this.$api.getAlbumAndTrackCounts()])
        .then(([artists, counts]) => { this.libraryCounts = { artists: artists.length, ...counts } })
        .catch(() => { this.libraryCounts = null })
      const size = 18
      this.$api.getAlbums('recently-added', size).then(result => { this.result['recently-added'] = result })
      this.$api.getAlbums('recently-played', size).then(result => { this.result['recently-played'] = result; this.loading = false })
      this.$api.getAlbums('most-played', size).then(result => { this.result['most-played'] = result })
      this.$api.getAlbums('random', size).then(result => { this.result.random = result })
      this.$api.getGenres().then(result => { this.result.genres = orderBy(result, 'albumCount', 'desc') })
    },
  })
</script>

<style scoped src="@/shared/components/artwork-banner.css"></style>
<style scoped>
  .listening-now {
    padding: 12px 16px;
    border: 1px solid color-mix(in srgb, var(--app-accent-soft) 28%, transparent);
    border-radius: 14px;
    background: color-mix(in srgb, var(--app-background) 78%, transparent);
    overflow-wrap: anywhere;
  }
  .listening-now-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .listening-now-header h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }
  .listening-now-header h2 svg { flex: none; font-size: 1.5rem; color: var(--app-accent-soft); }
  .listener-viewport { --listener-row-height: 116px; margin-top: 8px; }
  .listener-viewport-looping {
    max-height: var(--listener-row-height);
    overflow-y: auto;
    scrollbar-width: none;
    cursor: grab;
    user-select: none;
  }
  .listener-viewport-dragging, .listener-viewport-dragging a { cursor: grabbing; }
  .listening-now-list { list-style: none; padding: 0; margin: 0; }
  .listener-viewport-looping .listening-now-list { translate: 0 var(--listener-scroll-offset, 0px); }
  .listening-now-list li {
    display: grid;
    row-gap: 4px;
    align-content: center;
    min-height: var(--listener-row-height);
    padding: 8px 0;
    border-top: 1px solid rgba(197, 201, 234, .14);
  }
  .listener-viewport:has(:focus-visible) { max-height: none; overflow: visible; }
  .listener-viewport:has(:focus-visible) .listening-now-list { translate: none; }
  .listener-viewport:has(:focus-visible) .listening-now-list[aria-hidden='true'] { display: none; }
  .listener-name { font-size: .9rem; font-weight: 600; }
  .listener-track { display: flex; align-items: center; gap: 10px; font-size: .85rem; }
  .listener-track > div { min-width: 0; }
  .listener-artwork {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    width: 72px;
    height: 72px;
    flex: none;
    border-radius: 6px;
    background: var(--app-background-raised);
  }
  .listener-artwork img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .listener-artist { color: #c5c9ea; }
  .listener-label {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  a.listener-label { color: inherit; }
  a.listener-artist { color: #c5c9ea; }
  .listener-title { display: flex; align-items: baseline; gap: 6px; font-size: .8rem; margin-top: 2px; }
  .listener-playback { flex: none; align-self: center; }
  @media (prefers-reduced-motion: reduce) {
    .listener-viewport { max-height: none; overflow: visible; cursor: auto; user-select: auto; }
    .listener-viewport-looping .listening-now-list { translate: none; }
    .listening-now-list[aria-hidden='true'], .listener-playback { display: none; }
  }
</style>
<style lang="scss">
  .discover-home { padding: 8px var(--discover-inline-padding, 0px) 30px; color: #f6f7ff; }
  .home-section { margin: 0 0 26px; }
  .section-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 10px; }
  .genre-section .section-heading { margin-bottom: 32px; }
  .genre-section + .random-albums-section { padding-top: 16px; }
  .section-heading h2 { font-size: 1.75rem; font-weight: 600; letter-spacing: -.03em; margin: 0; color: #f5f6ff; }
  .section-title-capitalized:lang(en) { text-transform: capitalize; }
  .discover-home a.nav-pill-neutral { display: inline-flex; align-items: center; gap: .35rem; }
  .section-heading > a { white-space: nowrap; }
  @media (max-width: 767px) {
    .discover-home { padding-bottom: 24px; }
  }
</style>
