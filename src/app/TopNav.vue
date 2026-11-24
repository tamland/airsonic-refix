<template>
  <div class="d-flex align-items-center mb-2">
    <SearchForm class="top-nav-search flex-grow-1 flex-md-grow-0 me-2" />

    <button :aria-label="$t('openMenu')" class="btn navbar-toggler text-white d-md-none me-2" @click="store.showMenu">
      <Icon icon="nav" />
    </button>

    <div class="d-none d-md-block ms-auto">
      <span v-if="isScanning" class="spinner-border me-2" :title="$t('scanning')" />
    </div>

    <template v-if="store.username">
      <Dropdown variant="link" align="end" no-caret toggle-class="px-0">
        <template #button-content>
          <Avatar :src="avatarUrl" role="img" :aria-label="store.username">
            <Icon icon="person" />
          </Avatar>
        </template>
        <div class="px-3 py-1">
          {{ store.username }}
        </div>
        <li><LanguageSelect class="px-3 py-2" /></li>
        <button class="dropdown-item d-flex align-items-center justify-content-between" @click.stop="showColourOptions = !showColourOptions">
          <span>{{ $t('colours') }}</span>
          <Icon :icon="showColourOptions ? 'chevron-right' : 'chevron-right'" :class="{'colour-menu-open': showColourOptions}" />
        </button>
        <div v-if="showColourOptions" class="colour-options px-3 py-2">
          <div class="colour-picker-row">
            <label for="accent-colour">{{ $t('accentColour') }}</label>
            <input id="accent-colour" v-model="accentColor" type="color" :aria-label="$t('chooseInterfaceAccentColour')" @input="applyAccentColor">
          </div>
          <div class="colour-picker-row">
            <label for="background-colour">{{ $t('backgroundColour') }}</label>
            <input id="background-colour" v-model="backgroundColor" type="color" :aria-label="$t('chooseInterfaceBackgroundColour')" @input="applyBackgroundColor">
          </div>
          <label class="artwork-tint-option">
            <input v-model="tintAlbumArt" type="checkbox" @change="applyArtworkTint">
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
              @input="applyArtworkTint"
            >
          </div>
          <button class="colour-reset" type="button" @click.stop="resetColours">
            {{ $t('resetColours') }}
          </button>
        </div>
        <hr class="dropdown-divider">
        <DropdownItem :href="store.server" target="_blank" rel="noopener noreferrer">
          {{ $t('server') }} <Icon icon="link" />
        </DropdownItem>
        <DropdownItem @click="scan">
          {{ $t('scanMediaFolders') }}
        </DropdownItem>
        <DropdownItem @click="showAboutModal = true">
          {{ $t('about') }}
        </DropdownItem>
        <hr class="dropdown-divider">
        <DropdownItem @click="logout">
          {{ $t('logOut') }}
        </DropdownItem>
      </Dropdown>
    </template>
    <About :visible="showAboutModal" @close="showAboutModal = false" />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import About from './About.vue'
  import LanguageSelect from '@/shared/components/LanguageSelect.vue'
  import SearchForm from '@/library/search/SearchForm.vue'
  import { useMainStore } from '@/shared/store'
  import { useAuth } from '@/auth/service'
  import { sleep } from '@/shared/utils'

  export default defineComponent({
    components: {
      About,
      LanguageSelect,
      SearchForm,
    },
    setup() {
      return {
        store: useMainStore(),
        auth: useAuth(),
      }
    },
    data() {
      return {
        isScanning: false,
        showAboutModal: false,
        showColourOptions: false,
        accentColor: '#6265f5',
        backgroundColor: '#10182b',
        tintAlbumArt: false,
        tintAmount: 56,
      }
    },
    computed: {
      avatarUrl() {
        return this.store.username ? this.$api.getAvatarUrl(this.store.username) : undefined
      },
    },
    created() {
      const savedAccent = localStorage.getItem('ui.accentColor')
      const savedBackground = localStorage.getItem('ui.backgroundColor')
      const savedTintAmount = Number(localStorage.getItem('ui.artworkTintAmount'))
      this.tintAlbumArt = localStorage.getItem('ui.tintAlbumArt') === 'true'
      if (Number.isFinite(savedTintAmount) && localStorage.getItem('ui.artworkTintAmount') !== null) {
        this.tintAmount = Math.min(100, Math.max(0, savedTintAmount))
      }
      if (savedAccent && /^#[0-9a-f]{6}$/i.test(savedAccent)) {
        this.accentColor = savedAccent
      }
      if (savedBackground && /^#[0-9a-f]{6}$/i.test(savedBackground)) {
        this.backgroundColor = savedBackground
      }
      this.applyAccentColor()
      this.applyBackgroundColor()
      this.applyArtworkTint()
    },
    methods: {
      applyAccentColor() {
        const color = this.accentColor.slice(1)
        const channels = [0, 2, 4].map(index => parseInt(color.slice(index, index + 2), 16))
        const toHex = (values: number[]) => `#${values.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`
        const lighten = (amount: number) => toHex(channels.map(value => value + (255 - value) * amount))
        const darken = (amount: number) => toHex(channels.map(value => value * (1 - amount)))
        const root = document.documentElement
        root.style.setProperty('--app-accent', this.accentColor)
        root.style.setProperty('--app-accent-dark', darken(0.2))
        root.style.setProperty('--app-accent-soft', lighten(0.28))
        root.style.setProperty('--app-accent-rgb', channels.join(', '))
        root.style.setProperty('--bs-primary', this.accentColor)
        root.style.setProperty('--bs-primary-rgb', channels.join(', '))
        localStorage.setItem('ui.accentColor', this.accentColor)
      },
      applyBackgroundColor() {
        const color = this.backgroundColor.slice(1)
        const channels = [0, 2, 4].map(index => parseInt(color.slice(index, index + 2), 16))
        const toHex = (values: number[]) => `#${values.map(value => Math.round(value).toString(16).padStart(2, '0')).join('')}`
        const lighten = (amount: number) => toHex(channels.map(value => value + (255 - value) * amount))
        const root = document.documentElement
        root.style.setProperty('--app-background', this.backgroundColor)
        root.style.setProperty('--app-background-surface', lighten(0.06))
        root.style.setProperty('--app-background-raised', lighten(0.11))
        root.style.setProperty('--app-background-rgb', channels.join(', '))
        root.style.setProperty('--bs-body-bg', this.backgroundColor)
        localStorage.setItem('ui.backgroundColor', this.backgroundColor)
      },
      applyArtworkTint() {
        document.documentElement.style.setProperty('--app-artwork-tint-opacity', this.tintAlbumArt ? String(this.tintAmount / 100) : '0')
        localStorage.setItem('ui.tintAlbumArt', String(this.tintAlbumArt))
        localStorage.setItem('ui.artworkTintAmount', String(this.tintAmount))
      },
      resetColours() {
        this.accentColor = '#6265f5'
        this.backgroundColor = '#10182b'
        this.tintAlbumArt = false
        this.tintAmount = 56
        this.applyAccentColor()
        this.applyBackgroundColor()
        this.applyArtworkTint()
      },
      async scan() {
        if (this.isScanning) {
          return
        }
        this.isScanning = true
        try {
          await this.$api.scan()
          let scanning = false
          do {
            await sleep(1000)
            scanning = await this.$api.getScanStatus()
          } while (scanning)
        } finally {
          this.isScanning = false
        }
      },
      logout() {
        this.auth.logout()
        this.$router.go(0)
      }
    }
  })
</script>
<style scoped>
  .top-nav-search {
    width: 330px;
    min-width: 0;
    margin-inline-start: var(--discover-inline-padding, 0px);
  }
  .colour-options { min-width: 230px; border-top: 1px solid rgba(220, 228, 255, .1); border-bottom: 1px solid rgba(220, 228, 255, .1); }
  .colour-picker-row { display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding: .35rem 0; }
  .colour-picker-row label { margin: 0; color: #e1e6f7; font-size: .82rem; }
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
  .artwork-tint-option { display: flex; align-items: center; gap: .55rem; margin: .35rem 0 0; color: #e1e6f7; font-size: .8rem; cursor: pointer; }
  .artwork-tint-option input { accent-color: var(--app-accent); }
  .artwork-tint-control { margin-top: .35rem; color: #d2daef; font-size: .76rem; }
  .artwork-tint-control label { margin: 0; }
  .artwork-tint-control output { color: #fff; font-variant-numeric: tabular-nums; }
  .artwork-tint-slider { display: block; width: 100%; height: 16px; margin: .3rem 0 0; appearance: none; -webkit-appearance: none; border: 0; background: linear-gradient(to right, var(--app-accent) 0, var(--app-accent) var(--tint-level), rgba(210,219,245,.24) var(--tint-level), rgba(210,219,245,.24) 100%) center / 100% 3px no-repeat; cursor: pointer; }
  .artwork-tint-slider::-webkit-slider-thumb { width: 10px; height: 10px; appearance: none; -webkit-appearance: none; border: 0; border-radius: 50%; background: white; box-shadow: 0 1px 5px #090c20; }
  .artwork-tint-slider::-moz-range-thumb { width: 10px; height: 10px; border: 0; border-radius: 50%; background: white; box-shadow: 0 1px 5px #090c20; }
  .colour-reset { width: 100%; margin-top: .45rem; padding: .4rem 0 0; border: 0; border-top: 1px solid rgba(220, 228, 255, .1); color: #cbd3eb; background: transparent; text-align: left; font-size: .8rem; }
  .colour-reset:hover { color: white; }
  .colour-menu-open { transform: rotate(90deg); }
</style>
