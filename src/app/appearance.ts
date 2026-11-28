import { defineComponent } from 'vue'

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
    const savedAccent = localStorage.getItem('ui.accentColor')
    const savedFont = localStorage.getItem('ui.fontColor')
    if (savedFont && /^#[0-9a-f]{6}$/i.test(savedFont)) {
      this.fontColor = savedFont
    }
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
    this.applyFontColor()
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
    applyFontColor() {
      document.documentElement.style.setProperty('--app-text', this.fontColor)
      localStorage.setItem('ui.fontColor', this.fontColor)
    },
    applyArtworkTint() {
      document.documentElement.style.setProperty('--app-artwork-tint-opacity', this.tintAlbumArt ? String(this.tintAmount / 100) : '0')
      localStorage.setItem('ui.tintAlbumArt', String(this.tintAlbumArt))
      localStorage.setItem('ui.artworkTintAmount', String(this.tintAmount))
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
