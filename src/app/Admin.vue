<template>
  <section class="admin-page">
    <PageBanner :title="$t('settings')" :eyebrow="$t('configuration')" />
    <div class="admin-settings">
      <div class="settings-navigation" role="group" :aria-label="$t('settings')">
        <button
          v-for="section in sections"
          :key="section.id"
          type="button"
          class="settings-section-button"
          :class="{ selected: activeSection.id === section.id }"
          :aria-pressed="activeSection.id === section.id"
          :disabled="section.id === 'users' && !canManageUsers"
          @click="activeSection = section"
        >
          <Icon :icon="section.icon" />
          <span class="settings-section-copy">
            <span class="settings-section-label">{{ $t(section.id) }}</span>
            <span class="settings-section-description">
              {{ $t(section.id === 'users' ? usersDescription : section.description) }}
            </span>
          </span>
        </button>
      </div>
      <section class="settings-panel" aria-labelledby="settings-section-title">
        <h2 id="settings-section-title" class="settings-panel-title">
          <Icon :icon="activeSection.icon" /> {{ $t(activeSection.id) }}
        </h2>
        <div v-if="activeSection.id === 'appearance'">
          <section aria-labelledby="colours-title">
            <h3 id="colours-title" class="h5">
              {{ $t('colours') }}
            </h3>
            <div class="colour-picker-row">
              <label for="accent-colour">{{ $t('accentColour') }}</label>
              <input id="accent-colour" v-model="accentColor" type="color" :aria-label="$t('chooseInterfaceAccentColour')" @input="applyAccentColor()">
            </div>
            <div class="colour-picker-row">
              <label for="background-colour">{{ $t('backgroundColour') }}</label>
              <input id="background-colour" v-model="backgroundColor" type="color" :aria-label="$t('chooseInterfaceBackgroundColour')" @input="applyBackgroundColor()">
            </div>
            <div class="colour-picker-row">
              <label for="font-colour">{{ $t('fontColour') }}</label>
              <input id="font-colour" v-model="fontColor" type="color" :aria-label="$t('chooseInterfaceFontColour')" @input="applyFontColor()">
            </div>
            <label class="artwork-tint-option">
              <input v-model="tintAlbumArt" type="checkbox" @change="applyArtworkTint()">
              <span>{{ $t('tintAlbumArtWithAccentColour') }}</span>
            </label>
            <div v-if="tintAlbumArt" class="artwork-tint-control">
              <div class="d-flex align-items-center justify-content-between">
                <label for="artwork-tint-amount">{{ $t('tintAmount') }}</label>
                <output>{{ tintAmount }}%</output>
              </div>
              <input
                id="artwork-tint-amount"
                v-model.number="tintAmount"
                class="artwork-tint-slider"
                type="range"
                min="0"
                max="100"
                step="1"
                :style="{ '--tint-level': `${tintAmount}%` }"
                @input="applyArtworkTint()"
              >
            </div>
            <button class="btn btn-primary mt-3" type="button" @click="resetColours">
              {{ $t('resetColours') }}
            </button>
          </section>
          <hr class="my-4">
          <section aria-labelledby="effects-title">
            <h3 id="effects-title" class="h5">
              {{ $t('effects') }}
            </h3>
            <div class="d-flex align-items-center justify-content-between gap-3">
              <label id="show-banner-glow-label" for="show-banner-glow">{{ $t('showBannerGlow') }}</label>
              <LibraryViewToggle id="show-banner-glow" v-model="showBannerGlow" aria-labelledby="show-banner-glow-label" borderless hide-label />
            </div>
          </section>
        </div>
        <LanguageSelect v-else-if="activeSection.id === 'language'" />
        <div v-else-if="activeSection.id === 'playback'" class="d-flex align-items-center justify-content-between gap-3">
          <label for="show-other-playback">{{ $t('showOtherPlayback') }}</label>
          <LibraryViewToggle id="show-other-playback" v-model="activity.showOtherPlayback" borderless hide-label />
        </div>
        <template v-else-if="activeSection.id === 'server'">
          <div class="d-flex flex-wrap gap-2">
            <a class="btn btn-outline-secondary" :href="store.server || undefined" target="_blank" rel="noopener noreferrer">
              {{ $t('server') }} <Icon icon="link" />
            </a>
            <button class="btn btn-outline-secondary" :disabled="store.isScanning" @click="scan">
              {{ $t(store.isScanning ? 'scanning' : 'scanMediaFolders') }}
            </button>
          </div>
        </template>
        <About v-else-if="activeSection.id === 'about'" />
        <Users v-else-if="canManageUsers" @unsupported="store.userManagementUnsupported = true" />
      </section>
    </div>
  </section>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import About from './About.vue'
  import Users from './Users.vue'
  import { useAuth } from '@/auth/service'
  import { UnsupportedOperationError } from '@/shared/api'
  import appearance from './appearance'
  import LanguageSelect from '@/shared/components/LanguageSelect.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import LibraryViewToggle from '@/library/LibraryViewToggle.vue'
  import { useMainStore } from '@/shared/store'
  import { getPreference, setPreference } from '@/shared/preferences'
  import { usePlaybackActivity } from '@/shared/playbackActivity'
  import { sleep } from '@/shared/utils'

  const sections = [
    { id: 'appearance', icon: 'display', description: 'settingsAppearanceDescription' },
    { id: 'language', icon: 'translate', description: 'settingsLanguageDescription' },
    { id: 'playback', icon: 'headphones', description: 'settingsPlaybackDescription' },
    { id: 'server', icon: 'server', description: 'settingsServerDescription' },
    { id: 'users', icon: 'person', description: 'settingsUsersDescription' },
    { id: 'about', icon: 'link', description: 'settingsAboutDescription' },
  ]

  export default defineComponent({
    components: { About, LanguageSelect, LibraryViewToggle, PageBanner, Users },
    mixins: [appearance],
    setup() {
      return { store: useMainStore(), auth: useAuth(), activity: usePlaybackActivity() }
    },
    data() {
      return { sections, activeSection: sections[0] }
    },
    computed: {
      showBannerGlow: {
        get: () => getPreference('ui.showWaveform') !== 'false',
        set: (enabled: boolean) => setPreference('ui.showWaveform', String(enabled)),
      },
      canManageUsers() {
        return this.store.isAdmin && !this.store.userManagementUnsupported
      },
      usersDescription() {
        if (this.store.userManagementUnsupported) return 'settingsUsersUnsupported'
        return this.store.isAdmin ? 'settingsUsersDescription' : 'settingsUsersAdminRequired'
      },
    },
    watch: {
      canManageUsers(canManageUsers: boolean) {
        if (!canManageUsers && this.activeSection.id === 'users') {
          this.activeSection = sections[0]
        }
      },
      'store.isAdmin': {
        immediate: true,
        async handler(isAdmin: boolean) {
          if (!isAdmin || this.store.userManagementUnsupported) return
          if (this.auth.serverInfo?.name?.toLowerCase() === 'gonic') {
            this.store.userManagementUnsupported = true
            return
          }
          const username = this.store.username
          try {
            await this.$api.getUsers()
          } catch (error) {
            if (error instanceof UnsupportedOperationError && username === this.store.username) {
              this.store.userManagementUnsupported = true
            }
          }
        },
      },
    },
    methods: {
      async scan() {
        if (this.store.isScanning) {
          return
        }
        this.store.isScanning = true
        try {
          await this.$api.scan()
          let scanning = false
          do {
            await sleep(1000)
            scanning = await this.$api.getScanStatus()
          } while (scanning)
        } finally {
          this.store.isScanning = false
        }
      },
    },
  })
</script>
<style scoped>
  .admin-settings {
    display: grid;
    grid-template-columns: minmax(10rem, 1fr) minmax(0, 2.2fr);
    gap: 1.25rem;
    align-items: start;
  }
  .settings-navigation, .settings-panel {
    min-width: 0;
    border: 1px solid rgba(176, 190, 232, .13);
    border-radius: 1rem;
    background: var(--app-background-surface);
  }
  .settings-navigation { display: grid; row-gap: .65rem; padding: .6rem; }
  .settings-section-button {
    position: relative;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: .85rem;
    padding: .9rem;
    border: 1px solid transparent;
    border-radius: .75rem;
    text-align: start;
    color: inherit;
    background: transparent;
  }
  .settings-section-button:not(:last-child)::after {
    content: '';
    position: absolute;
    inset-inline: .6rem;
    bottom: -.375rem;
    border-bottom: 1px solid rgba(176, 190, 232, .12);
    pointer-events: none;
  }
  .settings-section-button .icon {
    flex-shrink: 0;
    width: 1.6rem;
    height: 1.6rem;
  }
  .settings-section-copy { display: grid; gap: .15rem; }
  .settings-section-label { font-weight: 600; }
  .settings-section-description { font-size: .8rem; line-height: 1.35; opacity: .72; }
  .settings-section-button:hover:not(:disabled) { background: rgba(var(--app-accent-rgb), .15); }
  .settings-section-button:disabled { opacity: .45; cursor: default; }
  .settings-section-button.selected {
    border-color: rgba(var(--app-accent-rgb), .55);
    background: rgba(var(--app-accent-rgb), .32);
  }
  .settings-panel { padding: 1.25rem; overflow-wrap: anywhere; }
  .settings-panel-title {
    display: flex;
    align-items: center;
    gap: .65rem;
    font-size: 1.5rem;
    border-bottom: 1px solid rgba(176, 190, 232, .15);
    padding-bottom: 1rem;
    margin-bottom: 1rem;
  }
  .settings-panel-title .icon {
    flex-shrink: 0;
    width: 1.85rem;
    height: 1.85rem;
  }
  @media (max-width: 767px) {
    .admin-settings { grid-template-columns: minmax(0, 1fr); }
    .settings-navigation { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .settings-section-button { overflow-wrap: anywhere; padding: .65rem; }
  }
  .colour-picker-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding: .35rem 0; }
  .colour-picker-row label { margin: 0; color: #e1e6f7; }
  .colour-picker-row input[type="color"] {
    appearance: none;
    width: 30px;
    height: 30px;
    flex: 0 0 30px;
    padding: 2px;
    border: 1px solid rgba(220, 228, 255, .2);
    border-radius: 50%;
    background: transparent;
    cursor: pointer;
  }
  .colour-picker-row input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; }
  .colour-picker-row input[type="color"]::-webkit-color-swatch { border: 0; border-radius: 50%; }
  .colour-picker-row input[type="color"]::-moz-color-swatch { border: 0; border-radius: 50%; }
  .artwork-tint-option { display: flex; align-items: center; gap: .55rem; margin: .35rem 0 0; color: #e1e6f7; cursor: pointer; }
  .artwork-tint-option input { accent-color: var(--app-accent); }
  .artwork-tint-control { margin-top: .35rem; color: #d2daef; }
  .artwork-tint-control label { margin: 0; }
  .artwork-tint-control output { color: #fff; font-variant-numeric: tabular-nums; }
  .artwork-tint-slider { display: block; width: 100%; height: 16px; margin: .3rem 0 0; appearance: none; -webkit-appearance: none; border: 0; background: linear-gradient(to right, var(--app-accent) 0, var(--app-accent) var(--tint-level), rgba(210,219,245,.24) var(--tint-level), rgba(210,219,245,.24) 100%) center / 100% 3px no-repeat; cursor: pointer; }
  .artwork-tint-slider::-webkit-slider-thumb { width: 10px; height: 10px; appearance: none; -webkit-appearance: none; border: 0; border-radius: 50%; background: white; box-shadow: 0 1px 5px #090c20; }
  .artwork-tint-slider::-moz-range-thumb { width: 10px; height: 10px; border: 0; border-radius: 50%; background: white; box-shadow: 0 1px 5px #090c20; }
</style>
