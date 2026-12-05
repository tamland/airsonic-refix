<template>
  <div class="player">
    <div class="player-bar">
      <div class="track-info">
        <component
          :is="track && track.albumId ? 'router-link' : 'div'"
          :to="track && track.albumId ? { name: 'album', params: { id: track.albumId } } : undefined"
          class="artwork-link"
        >
          <img v-if="track && track.image" class="track-artwork" :src="track.image" :alt="track.album || track.title">
          <img v-else class="track-artwork" src="@/shared/assets/fallback.svg" :alt="$t('albumArtwork')">
        </component>
        <div class="track-copy">
          <template v-if="track">
            <div class="track-title text-truncate">
              {{ streamTitle || track.title }}
            </div>
            <div class="track-artist text-truncate">
              <template v-if="track.artists.length > 0">
                <span v-for="(artist, index) in track.artists" :key="artist.id || index">
                  <span v-if="index > 0">, </span>
                  <router-link v-if="artist.id" :to="{name: 'artist', params: { id: artist.id }}">{{ artist.name }}</router-link>
                  <span v-else>{{ artist.name }}</span>
                </span>
              </template>
              <span v-else-if="track.album">{{ track.album }}</span>
            </div>
          </template>
          <template v-else>
            <div class="track-title text-truncate">
              {{ $t('nothingPlaying') }}
            </div>
            <div class="track-artist text-truncate">
              {{ $t('chooseATrackToStartListening') }}
            </div>
          </template>
        </div>
      </div>

      <div class="playback-center">
        <div v-if="track?.isStream" class="timeline stream-timeline">
          <span>{{ $t('live') }}</span>
          <span class="time-label">{{ currentTime }}</span>
        </div>
        <div v-else class="timeline">
          <span class="time-label">{{ currentTime }}</span>
          <ProgressBar />
          <span class="time-label">{{ durationLabel }}</span>
        </div>
        <div class="transport-controls">
          <b-button :title="$t('shuffle')" variant="transparent" :disabled="!track?.url" :class="{ 'control-active': shuffleActive }" @click="toggleShuffle">
            <Icon icon="shuffle" />
          </b-button>
          <b-button :title="$t('previous')" variant="transparent" :disabled="!track?.url" @click="previous">
            <Icon icon="skip-start" />
          </b-button>
          <b-button :title="isPlaying ? $t('pause') : $t('play')" aria-keyshortcuts="Space" variant="transparent" class="btn-play" @click="playPause">
            <Icon :icon="isPlaying ? 'pause' : 'play'" />
          </b-button>
          <b-button :title="$t('next')" variant="transparent" :disabled="!track?.url" @click="next">
            <Icon icon="skip-end" />
          </b-button>
          <b-button :title="$t('repeat')" variant="transparent" :disabled="!track?.url" :class="{ 'control-active': repeatActive }" @click="toggleRepeat">
            <Icon icon="repeat" />
          </b-button>
        </div>
      </div>

      <div class="player-extras">
        <b-button
          v-if="track?.url"
          :title="isFavourite ? $t('removeFromFavourites') : $t('addToFavourites')"
          :aria-label="isFavourite ? $t('removeFromFavourites') : $t('addToFavourites')"
          variant="transparent"
          class="favourite-button"
          :class="{ 'is-favourite': isFavourite }"
          :disabled="track.isStream"
          @click="toggleFavourite"
        >
          <Icon :icon="isFavourite ? 'heart-fill' : 'heart'" />
        </b-button>
        <div class="volume-control">
          <button
            class="volume-mute-button"
            type="button"
            :title="isMuted ? $t('unmute') : $t('mute')"
            :aria-label="isMuted ? $t('unmute') : $t('mute')"
            @click="toggleMute"
          >
            <Icon class="volume-icon" :icon="isMuted ? 'mute' : 'volume'" />
          </button>
          <input
            class="volume-range"
            type="range"
            min="0"
            max="1"
            step="0.01"
            :value="volume"
            :style="{ '--volume-level': `${volume * 100}%` }"
            :aria-label="$t('volume')"
            @input="setVolumeInput"
          >
        </div>
        <div
          class="airplay-control"
          :tabindex="airPlayUnavailableReason ? 0 : undefined"
          @mouseenter="showAirPlayUnavailableTooltip"
          @mouseleave="hideAirPlayTooltip"
          @focus.self="showAirPlayUnavailableTooltip"
          @blur.self="hideAirPlayTooltip"
          @keydown.esc="hideAirPlayTooltip"
        >
          <b-button
            aria-label="AirPlay"
            :disabled="!!airPlayUnavailableReason"
            variant="transparent"
            class="airplay-button"
            :class="{
              'airplay-unavailable': !!airPlayUnavailableReason,
              'control-active': playerStore.airPlayActive,
            }"
            @click="playerStore.showAirPlayPicker()"
          >
            <Icon icon="airplay" />
          </b-button>
          <div class="airplay-status" role="status">
            <span v-if="showAirPlayTooltip && airPlayUnavailableReason">{{ airPlayUnavailableReason }}</span>
          </div>
        </div>
        <router-link :to="{ name: 'queue' }" class="btn btn-transparent queue-button" :title="$t('queue')">
          <Icon icon="list" />
        </router-link>
      </div>
    </div>
    <slot />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { useEventListener } from '@vueuse/core'
  import ProgressBar from '@/player/ProgressBar.vue'
  import { useFavouriteStore } from '@/library/favourite/store'
  import { formatArtists, formatDuration } from '@/shared/utils'
  import { usePlayerStore } from '@/player/store'

  export default defineComponent({
    components: {
      ProgressBar,
    },
    setup() {
      const playerStore = usePlayerStore()

      useEventListener(document, 'keydown', (event) => {
        if (event.key !== ' ' || event.defaultPrevented || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || !playerStore.track?.url) return

        const target = event.target
        if (target instanceof Element && (
          (target instanceof HTMLElement && target.isContentEditable) ||
          target.closest('input, textarea, select, button, summary, [role="button"], [role="slider"], [role="menuitem"]')
        )) return

        event.preventDefault()
        if (!event.repeat) return playerStore.playPause()
      })

      return {
        favouriteStore: useFavouriteStore(),
        playerStore,
      }
    },
    data() {
      return {
        lastVolume: 1,
        showAirPlayTooltip: false,
        airPlayTooltipTimer: undefined as number | undefined,
      }
    },
    computed: {
      airPlayUnavailableReason() {
        if (!this.playerStore.supportsAirPlay) return this.$t('airPlayUnavailable')
        return this.track?.url ? '' : this.$t('airPlayChooseTrack')
      },
      isPlaying() {
        return this.playerStore.isPlaying
      },
      volume() {
        return this.playerStore.volume
      },
      isMuted() {
        return this.playerStore.volume <= 0.0
      },
      repeatActive(): boolean {
        return this.playerStore.repeat
      },
      shuffleActive(): boolean {
        return this.playerStore.shuffle
      },
      currentTime(): string {
        if (this.track?.isStream) return formatDuration(this.playerStore.currentTime)
        return formatDuration(this.playerStore.duration * this.playerStore.progress)
      },
      durationLabel(): string {
        return formatDuration(this.playerStore.duration)
      },
      isFavourite(): boolean {
        return !!this.track && !!this.favouriteStore.tracks[this.track.id]
      },
      track() {
        return this.playerStore.track
      },
      streamTitle() {
        return this.playerStore.streamTitle
      },
      documentTitle(): string {
        return [
          this.streamTitle || this.track?.title,
          formatArtists(this.track?.artists || []) || this.track?.album,
          this.$t('appName')
        ].filter(x => !!x).join(' • ')
      }
    },
    watch: {
      airPlayUnavailableReason() {
        this.hideAirPlayTooltip()
      },
      documentTitle: {
        immediate: true,
        handler(value: string) {
          document.title = value
        }
      }
    },
    created() {
      if (this.volume > 0) this.lastVolume = this.volume
    },
    beforeUnmount() {
      window.clearTimeout(this.airPlayTooltipTimer)
    },
    methods: {
      showAirPlayUnavailableTooltip() {
        if (!this.airPlayUnavailableReason) return
        window.clearTimeout(this.airPlayTooltipTimer)
        this.showAirPlayTooltip = true
        this.airPlayTooltipTimer = window.setTimeout(this.hideAirPlayTooltip, 3000)
      },
      hideAirPlayTooltip() {
        window.clearTimeout(this.airPlayTooltipTimer)
        this.airPlayTooltipTimer = undefined
        this.showAirPlayTooltip = false
      },
      async playPause() {
        if (!this.track?.url) {
          await this.playerStore.loadQueue()
          if (!this.playerStore.track?.url) return
        }
        return this.playerStore.playPause()
      },
      next() {
        return this.playerStore.next()
      },
      previous() {
        return this.playerStore.previous()
      },
      setVolume(volume: any) {
        const value = parseFloat(volume)
        if (value > 0) this.lastVolume = value
        return this.playerStore.setVolume(value)
      },
      setVolumeInput(event: Event) {
        return this.setVolume((event.target as HTMLInputElement).value)
      },
      toggleMute() {
        if (this.isMuted) {
          return this.setVolume(this.lastVolume || 1)
        }
        this.lastVolume = this.volume
        return this.setVolume(0)
      },
      toggleRepeat() {
        return this.playerStore.toggleRepeat()
      },
      toggleShuffle() {
        return this.playerStore.toggleShuffle()
      },
      toggleFavourite() {
        return this.favouriteStore.toggle('track', this.track!.id)
      },
    }
  })
</script>
<style>
  .player {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    height: auto;
    max-height: 112px;
    z-index: 1030;
    transition: max-height 0.5s;
    overflow: visible;
    padding: 0 10px;
  }
  .player-bar {
    min-height: 84px;
    display: grid;
    grid-template-columns: minmax(180px, 1fr) minmax(360px, 1.65fr) minmax(180px, 1fr);
    align-items: center;
    gap: 20px;
    padding: 10px 20px 10px 12px;
    border: 1px solid rgba(218, 226, 255, .16);
    border-radius: 18px 18px 0 0;
    color: #f4f6ff;
    background: rgba(var(--app-background-rgb), .8);
    -webkit-backdrop-filter: blur(24px) saturate(145%);
    backdrop-filter: blur(24px) saturate(145%);
    box-shadow: 0 -10px 36px rgba(4, 9, 24, .38), inset 0 1px 0 rgba(255, 255, 255, .1);
  }
  .track-info { display: flex; align-items: center; min-width: 0; gap: 12px; }
  .artwork-link { display: block; position: relative; flex: 0 0 64px; line-height: 0; overflow: hidden; border-radius: 10px; }
  .artwork-link::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: var(--app-accent); opacity: var(--app-artwork-tint-opacity); mix-blend-mode: color; pointer-events: none; }
  .artwork-link:hover::after { opacity: 0; }
  .track-artwork { display: block; width: 64px; height: 64px; object-fit: cover; border-radius: 10px; box-shadow: 0 3px 12px #05091670; }
  .track-copy { min-width: 0; }
  .track-title { color: #fff; font-size: .94rem; font-weight: 650; letter-spacing: -.015em; }
  .track-artist { color: #b8c2df; font-size: .78rem; margin-top: 2px; }
  .track-artist a { color: inherit; }
  .track-artist a:hover { color: white; }
  .playback-center { min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .timeline { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .stream-timeline { justify-content: center; color: #d4dbf0; font-size: .86rem; }
  .time-label { min-width: 36px; color: #d4dbf0; font-size: .86rem; font-weight: 550; font-variant-numeric: tabular-nums; text-align: center; }
  .timeline .vue-slider { padding: 10px 0 !important; margin: 0 !important; }
  .timeline .vue-slider-rail { background: rgba(210, 219, 245, .24) !important; border-radius: 5px !important; }
  .timeline .vue-slider-process { background: linear-gradient(90deg, var(--app-accent), var(--app-accent-soft)) !important; border-radius: 5px !important; }
  .timeline .vue-slider-dot-handle { background: white !important; box-shadow: 0 1px 5px #090c20 !important; }
  .timeline .vue-slider-dot-handle::after { display: none !important; }
  .timeline .vue-slider-dot-tooltip { display: none !important; }
  .transport-controls { display: flex; align-items: center; justify-content: center; gap: 5px; }
  .transport-controls .btn { color: #cbd3ed; padding: 5px 9px; line-height: 1; }
  .transport-controls .btn:hover { color: white; }
  .transport-controls .icon { width: 18px; height: 18px; }
  .transport-controls .control-active { color: var(--app-accent-soft); }
  .transport-controls .btn-play { display: inline-flex; align-items: center; justify-content: center; width: 42px; height: 42px; margin: 0 5px; border-radius: 50%; color: #fff; background: rgba(226, 231, 255, .18); }
  .transport-controls .btn-play .icon { width: 20px; height: 20px; }
  .player-extras { display: flex; align-items: center; justify-content: flex-end; gap: 15px; }
  .favourite-button { color: #d1d8ee; padding: 8px; line-height: 1; }
  .favourite-button:hover, .favourite-button.is-favourite { color: #f2a9d4; }
  .favourite-button .icon { width: 19px; height: 19px; }
  .volume-control { display: flex; align-items: center; gap: 12px; color: #dce3f7; }
  .volume-mute-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 40px;
    padding: 0;
    border: 0;
    border-radius: 0;
    color: #f0f3ff;
    background: transparent;
    transition: color .18s ease;
  }
  .volume-mute-button:hover { color: #fff; }
  .volume-icon { width: 23px; height: 23px; }
  .volume-range {
    width: clamp(92px, 10vw, 150px);
    height: 20px;
    margin: 0;
    padding: 0;
    appearance: none;
    -webkit-appearance: none;
    border: 0;
    border-radius: 999px;
    outline: none;
    cursor: pointer;
    background: linear-gradient(to right, #e3e8f8 0, #e3e8f8 var(--volume-level), rgba(210, 219, 245, .23) var(--volume-level), rgba(210, 219, 245, .23) 100%);
    background-size: 100% 3px;
    background-repeat: no-repeat;
    background-position: center;
  }
  .volume-range::-webkit-slider-thumb {
    width: 11px;
    height: 11px;
    appearance: none;
    -webkit-appearance: none;
    border: 0;
    border-radius: 50%;
    background: white;
    box-shadow: 0 1px 5px #090c20;
  }
  .volume-range::-moz-range-thumb {
    width: 11px;
    height: 11px;
    border: 0;
    border-radius: 50%;
    background: white;
    box-shadow: 0 1px 5px #090c20;
  }
  .volume-range:focus-visible { outline: 2px solid #9c8aff; outline-offset: 4px; }
  .airplay-button, .queue-button { color: #cbd3ed; padding: 8px; }
  .airplay-button:hover, .queue-button:hover { color: white; }
  .airplay-button.control-active { color: var(--app-accent-soft); }
  .airplay-button.airplay-unavailable .icon { color: #808080; }
  .airplay-control { position: relative; }
  .airplay-status {
    position: absolute;
    pointer-events: none;
    right: 0;
    bottom: calc(100% + 6px);
    z-index: 1;
    width: max-content;
    max-width: min(220px, 60vw);
  }
  .airplay-status span {
    display: block;
    padding: 8px 12px;
    border: 1px solid rgba(218, 226, 255, .16);
    border-radius: 8px;
    background: rgb(var(--app-background-rgb));
    font-size: .85rem;
  }
  @media (max-width: 991px) {
    .player { padding: 0; max-height: none; }
    .player-bar { grid-template-columns: minmax(0, 1fr) auto; gap: 1px 8px; padding: 8px 12px; min-height: 76px; border-radius: 14px 14px 0 0; }
    .track-info { gap: 8px; }
    .artwork-link, .track-artwork { width: 48px; height: 48px; flex-basis: 48px; }
    .playback-center { grid-column: 1 / -1; grid-row: 2; }
    .transport-controls { gap: 0; }
    .transport-controls .btn { padding: 5px 6px; }
    .transport-controls .btn-play { width: 38px; height: 38px; }
    .player-extras { gap: 4px; }
    .volume-control { gap: 5px; }
    .volume-mute-button { width: 36px; }
    .volume-range { width: clamp(54px, 7vw, 82px); }
    .queue-button { display: none; }
  }
  @media (max-width: 575px) {
    .player-bar { padding: 7px 9px 9px; }
    .track-title { font-size: .84rem; }
    .track-artist { font-size: .72rem; }
    .track-artwork, .artwork-link { width: 42px; height: 42px; flex-basis: 42px; }
    .timeline { gap: 6px; }
    .time-label { min-width: 30px; font-size: .74rem; }
    .volume-control { gap: 3px; }
    .volume-mute-button { width: 30px; }
    .volume-range { width: 54px; }
  }
  .icon {
    vertical-align: middle;
  }
  .transport-controls .btn-play .icon {
    display: block;
  }
  .btn-play {
    --bs-btn-font-size: 1.5rem;
  }
</style>
