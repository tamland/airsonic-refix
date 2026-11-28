import { defineComponent } from 'vue'
import { getPreference, setPreference } from '@/shared/preferences'

export default defineComponent({
  data() {
    return {
      accentColor: '#6265f5',
      backgroundColor: '#10182b',
      fontColor: '#ffffff',
      tintAlbumArt: false,
      tintAmount: 56,
    }
  },
  created() {
    const savedAccent = getPreference('ui.accentColor')
    const savedFont = getPreference('ui.fontColor')
    if (savedFont && /^#[0-9a-f]{6}$/i.test(savedFont)) {
      this.fontColor = savedFont
    }
    const savedBackground = getPreference('ui.backgroundColor')
    const savedTintAmount = Number(getPreference('ui.artworkTintAmount'))
    this.tintAlbumArt = getPreference('ui.tintAlbumArt') === 'true'
    if (Number.isFinite(savedTintAmount) && getPreference('ui.artworkTintAmount') !== null) {
      this.tintAmount = Math.min(100, Math.max(0, savedTintAmount))
    }
    if (savedAccent && /^#[0-9a-f]{6}$/i.test(savedAccent)) {
      this.accentColor = savedAccent
    }
    if (savedBackground && /^#[0-9a-f]{6}$/i.test(savedBackground)) {
      this.backgroundColor = savedBackground
    }
    this.applyAccentColor(false)
    this.applyBackgroundColor(false)
    this.applyFontColor(false)
    this.applyArtworkTint(false)
  },
  methods: {
    applyAccentColor(persist = true) {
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
      if (persist) setPreference('ui.accentColor', this.accentColor)
    },
    applyBackgroundColor(persist = true) {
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
      if (persist) setPreference('ui.backgroundColor', this.backgroundColor)
    },
    applyFontColor(persist = true) {
      document.documentElement.style.setProperty('--app-text', this.fontColor)
      if (persist) setPreference('ui.fontColor', this.fontColor)
    },
    applyArtworkTint(persist = true) {
      document.documentElement.style.setProperty('--app-artwork-tint-opacity', this.tintAlbumArt ? String(this.tintAmount / 100) : '0')
      if (persist) setPreference('ui.tintAlbumArt', String(this.tintAlbumArt))
      if (persist) setPreference('ui.artworkTintAmount', String(this.tintAmount))
    },
    resetColours() {
      this.accentColor = '#6265f5'
      this.backgroundColor = '#10182b'
      this.fontColor = '#ffffff'
      this.applyFontColor()
      this.tintAlbumArt = false
      this.tintAmount = 56
      this.applyAccentColor()
      this.applyBackgroundColor()
      this.applyArtworkTint()
    },
  },
})
