<template>
  <div class="album-carousel" :class="{'is-carousel': carousel, 'album-list-view': listView}" :style="carousel ? {'--album-carousel-card-size': carouselTileSize, '--album-carousel-edge': carouselEdgeSize} : undefined">
    <div
      ref="carouselViewport"
      class="album-carousel-viewport"
      :class="{'is-pointer-dragging': isDragging}"
      @scroll="updateCarouselControls"
      @mousedown="startCarouselDrag"
      @click.capture="suppressDraggedClick"
      @dragstart="preventNativeDragForCarousel"
      @wheel="handleCarouselWheel"
    >
      <Tiles square :allow-h-scroll="carousel || allowHScroll" :list-view="listView">
        <div
          v-for="(item, displayIndex) in carouselItems"
          :key="carousel ? `${displayIndex}-${item.id}` : item.id"
          :class="{ 'album-list-cell': $slots['tile-heading'] }"
          class="album-list-tile-wrapper"
        >
          <slot name="tile-heading" :item="item" :index="displayIndex" />
          <Tile
            class="album-tile"
            overlay-caption
            tint-artwork
            :to="{name: 'album', params: { id: item.id } }"
            :title="item.name"
            :image="item.image"
            :draggable="!carousel && !allowHScroll" @dragstart="dragstart(item.id, $event)"
          >
            <template #text>
              <slot name="text" v-bind="item">
                <template v-if="!hideArtist">
                  <template v-for="(artist, index) in item.artists" :key="artist.id || artist.name">
                    <span v-if="index > 0" class="text-muted">, </span>
                    <span class="text-muted">
                      {{ artist.name }}
                    </span>
                  </template>
                </template>
              </slot>
            </template>
            <template #context-menu>
              <DropdownItem icon="play" @click="playNow(item.id)">
                {{ $t('play') }}
              </DropdownItem>
              <DropdownItem icon="plus" @click="playNext(item.id)">
                {{ $t('playNext') }}
              </DropdownItem>
              <DropdownItem icon="plus" @click="playLater(item.id)">
                {{ $t('addToQueue') }}
              </DropdownItem>
              <DropdownItem
                :icon="favourites[item.id] ? 'heart-fill' : 'heart'"
                @click="toggleFavourite(item.id)"
              >
                {{ $t('favourite') }}
              </DropdownItem>
            </template>
          </Tile>
        </div>
      </Tiles>
    </div>
    <button
      v-if="carousel && canScrollBack"
      class="nav-pill-neutral album-carousel-arrow album-carousel-back"
      type="button"
      :aria-label="$t('previousAlbums')"
      @click="scrollCarousel(-1)"
    >
      <Icon icon="chevron-right" />
    </button>
    <button
      v-if="carousel && canScrollForward"
      class="nav-pill-neutral album-carousel-arrow album-carousel-forward"
      type="button"
      :aria-label="$t('moreAlbums')"
      @click="scrollCarousel(1)"
    >
      <Icon icon="chevron-right" />
    </button>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { useFavouriteStore } from '@/library/favourite/store'
  import { usePlayerStore } from '@/player/store'

  const carouselPositions = new Map<string, number>()

  export default defineComponent({
    props: {
      items: { type: Array, required: true },
      allowHScroll: { type: Boolean, default: false },
      carousel: { type: Boolean, default: false },
      loop: { type: Boolean, default: true },
      listView: { type: Boolean, default: false },
      hideArtist: { type: Boolean, default: false },
      positionKey: { type: String, default: '' },
    },
    setup() {
      return {
        favouriteStore: useFavouriteStore(),
        playerStore: usePlayerStore(),
      }
    },
    data() {
      return {
        canScrollBack: false,
        canScrollForward: false,
        initialPositioned: false,
        carouselTileSize: '200px',
        carouselEdgeSize: '0px',
        carouselResizeObserver: null as ResizeObserver | null,
        dragStartX: 0,
        dragScrollLeft: 0,
        dragVelocity: 0,
        lastDragX: 0,
        lastDragTime: 0,
        momentumFrame: 0,
        momentumLastTime: 0,
        scrollTarget: null as number | null,
        scrollAnimationFrame: 0,
        scrollAnimationTime: 0,
        pointerDown: false,
        isDragging: false,
        suppressClick: false,
      }
    },
    computed: {
      favourites(): any {
        return this.favouriteStore.albums
      },
      carouselCopies(): number {
        return this.loop ? 7 : 1
      },
      carouselItems(): any[] {
        if (!this.carousel || !this.loop || this.items.length === 0) return this.items
        return Array.from({ length: this.carouselCopies }, () => this.items).flat()
      },
    },
    watch: {
      items() {
        this.$nextTick(() => {
          this.updateCarouselControls()
          this.$nextTick(this.positionInitialAlbum)
        })
      }
    },
    mounted() {
      this.$nextTick(() => {
        this.updateCarouselControls()
        this.$nextTick(() => {
          if (!this.restoreCarouselPosition()) this.positionInitialAlbum()
        })
      })
      if (this.carousel) {
        this.carouselResizeObserver = new ResizeObserver(this.updateCarouselControls)
        this.carouselResizeObserver.observe(this.$refs.carouselViewport as HTMLElement)
      }
    },
    activated() {
      this.$nextTick(() => {
        this.updateCarouselControls()
        if (!this.initialPositioned && !this.restoreCarouselPosition()) this.positionInitialAlbum()
      })
    },
    beforeUnmount() {
      this.saveCarouselPosition()
      window.cancelAnimationFrame(this.momentumFrame)
      window.cancelAnimationFrame(this.scrollAnimationFrame)
      this.stopCarouselDrag()
      this.carouselResizeObserver?.disconnect()
    },
    methods: {
      scrollCarousel(direction: number) {
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport) return
        const grid = viewport.querySelector('.tiles')
        const tile = grid?.querySelector<HTMLElement>('.tile.album-tile')
        if (!tile) return
        const gap = parseFloat(window.getComputedStyle(grid!).columnGap) || 0
        const stride = tile.offsetWidth + gap
        const scroll = this.scrollTarget ?? viewport.scrollLeft
        const targetScroll = (Math.round(scroll / stride) + direction) * stride
        this.queueCarouselScroll(targetScroll - scroll)
      },
      handleCarouselWheel(event: WheelEvent) {
        if (!this.carousel || !event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport) return
        event.preventDefault()
        const multiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? viewport.clientWidth
            : 1
        this.queueCarouselScroll(event.deltaY * multiplier)
      },
      queueCarouselScroll(delta: number) {
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport) return
        const target = (this.scrollTarget ?? viewport.scrollLeft) + delta
        this.scrollTarget = this.loop
          ? target
          : Math.min(Math.max(0, target), viewport.scrollWidth - viewport.clientWidth)
        if (!this.scrollAnimationFrame) {
          this.scrollAnimationTime = performance.now()
          this.scrollAnimationFrame = window.requestAnimationFrame(this.animateCarouselScroll)
        }
      },
      animateCarouselScroll(now: number) {
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport || this.scrollTarget === null) {
          this.scrollAnimationFrame = 0
          return
        }

        const elapsed = Math.min(48, now - this.scrollAnimationTime)
        this.scrollAnimationTime = now
        const remaining = this.scrollTarget - viewport.scrollLeft
        if (Math.abs(remaining) < 0.35) {
          viewport.scrollLeft = this.scrollTarget
          this.scrollTarget = null
          this.scrollAnimationFrame = 0
          return
        }

        viewport.scrollLeft += remaining * (1 - Math.exp(-elapsed / 180))
        this.scrollAnimationFrame = window.requestAnimationFrame(this.animateCarouselScroll)
      },
      updateCarouselControls() {
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport || !this.carousel || viewport.clientWidth === 0) return
        const grid = viewport.querySelector('.tiles')
        if (!grid) return
        const carouselGap = parseFloat(window.getComputedStyle(grid).columnGap) || 0
        const edge = Math.min(viewport.clientWidth * 0.18, 150)
        const frontWidth = viewport.clientWidth - 2 * edge
        const minWidth = Math.min(frontWidth / 3, 200)
        const columns = Math.max(1, Math.floor((frontWidth + carouselGap) / (minWidth + carouselGap)))
        const width = Math.floor((frontWidth - carouselGap * (columns - 1)) / columns)
        this.carouselTileSize = `${width}px`
        this.carouselEdgeSize = `${edge}px`

        const firstTile = grid.querySelector<HTMLElement>('.tile.album-tile')
        const stride = firstTile
          ? firstTile.offsetWidth + carouselGap
          : width + carouselGap
        const cycleWidth = this.items.length * stride
        const lowerWrapPoint = cycleWidth * 2
        const upperWrapPoint = cycleWidth * (this.carouselCopies - 2)
        const wrapDistance = cycleWidth * Math.floor(this.carouselCopies / 2)
        const canWrap = this.loop && this.initialPositioned && this.items.length > 0
        if (canWrap && viewport.scrollLeft < lowerWrapPoint) {
          viewport.scrollLeft += wrapDistance
          if (this.scrollTarget !== null) this.scrollTarget += wrapDistance
        } else if (canWrap && viewport.scrollLeft > upperWrapPoint) {
          viewport.scrollLeft -= wrapDistance
          if (this.scrollTarget !== null) this.scrollTarget -= wrapDistance
        }

        this.canScrollBack = this.loop ? this.items.length > 1 : viewport.scrollLeft > 2
        this.canScrollForward = this.loop
          ? this.items.length > 1
          : viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - 2
        const center = viewport.scrollLeft + viewport.clientWidth / 2
        grid.querySelectorAll<HTMLElement>('.tile.album-tile').forEach((tile, index) => {
          const offset = edge + index * (width + carouselGap) + width / 2 - center
          const distance = Math.max(0, (Math.abs(offset) - (frontWidth - width) / 2) / (width + carouselGap))
          const shift = -Math.sign(offset) * Math.min(width * 1.5, distance * width * 0.48)
          tile.style.setProperty('--coverflow-x', shift + 'px')
          tile.style.setProperty('--coverflow-depth', Math.max(-140, -95 * distance) + 'px')
          tile.style.setProperty('--coverflow-scale', String(Math.max(0.58, 1 - distance * 0.09)))
          tile.style.zIndex = String(Math.round(100 - distance * 10))
        })
        this.saveCarouselPosition()
      },
      saveCarouselPosition() {
        if (!this.carousel || !this.positionKey || !this.initialPositioned) return
        const viewport = this.$refs.carouselViewport as HTMLElement
        const tile = viewport?.querySelector<HTMLElement>('.tile.album-tile')
        if (!viewport || !tile || viewport.clientWidth === 0 || tile.offsetWidth === 0) return
        const grid = viewport.querySelector('.tiles')
        const gap = parseFloat(window.getComputedStyle(grid!).columnGap) || 0
        const position = viewport.scrollLeft / (tile.offsetWidth + gap)
        if (Number.isFinite(position)) carouselPositions.set(this.positionKey, position)
      },
      restoreCarouselPosition(): boolean {
        if (!this.carousel || !this.positionKey || !carouselPositions.has(this.positionKey)) return false
        const viewport = this.$refs.carouselViewport as HTMLElement
        const tile = viewport?.querySelector<HTMLElement>('.tile.album-tile')
        if (!viewport || !tile) return false
        const grid = viewport.querySelector('.tiles')
        const gap = parseFloat(window.getComputedStyle(grid!).columnGap) || 0
        const stride = tile.offsetWidth + gap
        const cycleWidth = this.items.length * stride
        const savedScroll = carouselPositions.get(this.positionKey)! * stride
        if (!Number.isFinite(savedScroll) || cycleWidth <= 0) return false
        const cycleOffset = ((savedScroll % cycleWidth) + cycleWidth) % cycleWidth
        viewport.scrollLeft = this.loop
          ? cycleWidth * Math.floor(this.carouselCopies / 2) + cycleOffset
          : savedScroll
        this.initialPositioned = true
        this.updateCarouselControls()
        return true
      },
      positionInitialAlbum() {
        if (!this.carousel || this.initialPositioned || this.items.length === 0) return
        const viewport = this.$refs.carouselViewport as HTMLElement
        const grid = viewport?.querySelector('.tiles')
        if (!viewport || !grid) return

        const cardWidth = parseFloat(this.carouselTileSize)
        const gap = parseFloat(window.getComputedStyle(grid).columnGap) || 0
        const index = Math.floor(this.carouselCopies / 2) * this.items.length
        viewport.scrollLeft = index * (cardWidth + gap)
        this.initialPositioned = true
        this.updateCarouselControls()
      },
      startCarouselDrag(event: MouseEvent) {
        if (!this.carousel || event.button !== 0 || (event.target as HTMLElement).closest('button')) return
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport) return

        this.pointerDown = true
        this.isDragging = false
        window.cancelAnimationFrame(this.momentumFrame)
        window.cancelAnimationFrame(this.scrollAnimationFrame)
        this.scrollAnimationFrame = 0
        this.scrollTarget = null
        this.dragVelocity = 0
        this.dragStartX = event.clientX
        this.dragScrollLeft = viewport.scrollLeft
        this.lastDragX = event.clientX
        this.lastDragTime = performance.now()
        window.addEventListener('mousemove', this.moveCarouselDrag)
        window.addEventListener('mouseup', this.stopCarouselDrag, { once: true })
      },
      moveCarouselDrag(event: MouseEvent) {
        if (!this.pointerDown) return
        const distance = event.clientX - this.dragStartX
        if (!this.isDragging && Math.abs(distance) > 5) {
          this.isDragging = true
          this.suppressClick = true
        }
        if (!this.isDragging) return

        event.preventDefault()
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport) return

        const now = performance.now()
        const elapsed = Math.max(1, now - this.lastDragTime)
        const instantVelocity = (this.lastDragX - event.clientX) / elapsed
        this.dragVelocity = this.dragVelocity * 0.65 + instantVelocity * 0.35
        this.lastDragX = event.clientX
        this.lastDragTime = now
        viewport.scrollLeft = this.dragScrollLeft - distance
      },
      stopCarouselDrag(event?: MouseEvent) {
        window.removeEventListener('mousemove', this.moveCarouselDrag)
        window.removeEventListener('mouseup', this.stopCarouselDrag)
        const shouldGlide = Boolean(event && this.isDragging)
        this.pointerDown = false
        this.isDragging = false
        if (shouldGlide && Math.abs(this.dragVelocity) > 0.04) {
          this.momentumLastTime = performance.now()
          this.momentumFrame = window.requestAnimationFrame(this.animateCarouselMomentum)
        }
        if (this.suppressClick) {
          window.setTimeout(() => { this.suppressClick = false }, 0)
        }
      },
      animateCarouselMomentum(now: number) {
        const viewport = this.$refs.carouselViewport as HTMLElement
        if (!viewport || Math.abs(this.dragVelocity) <= 0.025) {
          this.dragVelocity = 0
          return
        }

        const elapsed = Math.min(32, now - this.momentumLastTime)
        this.momentumLastTime = now
        viewport.scrollLeft += this.dragVelocity * elapsed
        this.dragVelocity *= Math.pow(0.94, elapsed / 16.67)
        this.momentumFrame = window.requestAnimationFrame(this.animateCarouselMomentum)
      },
      suppressDraggedClick(event: MouseEvent) {
        if (!this.suppressClick) return
        event.preventDefault()
        event.stopPropagation()
      },
      preventNativeDragForCarousel(event: DragEvent) {
        if (this.carousel) event.preventDefault()
      },
      async playNow(id: string) {
        const album = await this.$api.getAlbumDetails(id)
        return this.playerStore.playTrackList(album.tracks!)
      },
      async playNext(id: string) {
        const album = await this.$api.getAlbumDetails(id)
        return this.playerStore.setNextInQueue(album.tracks!)
      },
      async playLater(id: string) {
        const album = await this.$api.getAlbumDetails(id)
        return this.playerStore.addToQueue(album.tracks!)
      },
      toggleFavourite(id: string) {
        return this.favouriteStore.toggle('album', id)
      },
      dragstart(id: string, event: any) {
        event.dataTransfer.setData('application/x-album-id', id)
      },
    }
  })
</script>
<style>
  .album-list-tile-wrapper:not(.album-list-cell) { display: contents; }
  .album-list-cell { min-width: 0; }
  .album-carousel { position: relative; min-width: 0; }
  .album-carousel.is-carousel {
    --album-carousel-padding-top: 22px;
    --album-carousel-padding-bottom: 54px;
  }
  .album-carousel-viewport {
    overflow-x: auto;
    scrollbar-width: none;
    scroll-behavior: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
    touch-action: pan-x pan-y;
    cursor: grab;
  }
  .album-carousel-viewport.is-pointer-dragging { cursor: grabbing; scroll-behavior: auto; user-select: none; }
  .album-list-view .album-carousel-viewport { overflow: visible; cursor: auto; }
  .album-carousel-viewport::-webkit-scrollbar { display: none; }
  .album-carousel.is-carousel .tiles-hs {
    grid-template-columns: none;
    grid-auto-flow: column;
    grid-auto-columns: var(--album-carousel-card-size, 200px);
    overflow: visible;
  }
  .album-carousel.is-carousel .album-carousel-viewport {
    padding: var(--album-carousel-padding-top) var(--album-carousel-edge) var(--album-carousel-padding-bottom);
    background: linear-gradient(180deg, transparent 68%, rgba(225, 232, 255, .045) 82%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent, #000 var(--album-carousel-edge), #000 calc(100% - var(--album-carousel-edge)), transparent);
  }
  .album-carousel.is-carousel .tile.album-tile {
    overflow: visible;
    transform: perspective(1100px) translateX(var(--coverflow-x, 0px)) translateZ(var(--coverflow-depth, 0px)) scale(var(--coverflow-scale, 1));
    transition: box-shadow .28s ease;
  }
  .album-carousel.is-carousel .tile.album-tile .tile-img {
    overflow: hidden;
    border-radius: 16px;
    -webkit-box-reflect: below 5px linear-gradient(to bottom, rgba(255, 255, 255, .1) 0%, rgba(255, 255, 255, .045) 12%, rgba(255, 255, 255, .012) 26%, transparent 41%);
  }
  .album-carousel.is-carousel .tile.album-tile .card-body {
    border-radius: 0 0 16px 16px;
  }
  .album-carousel.is-carousel .tile.album-tile:hover {
    box-shadow: 0 15px 28px rgba(3, 8, 22, .4);
  }
  .album-carousel .album-carousel-arrow {
    position: absolute;
    z-index: 3;
    top: calc(50% + (var(--album-carousel-padding-top) - var(--album-carousel-padding-bottom)) / 2);
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    transform: translateY(-50%);
    padding: 0;
  }
  .album-carousel-arrow .icon { width: 20px; height: 20px; }
  .album-carousel-back { left: 8px; }
  .album-carousel-back .icon { transform: rotate(180deg); }
  .album-carousel-forward { right: 8px; }
  @media (max-width: 767px) {
    .album-carousel .album-carousel-arrow { width: 36px; height: 36px; }
    .album-carousel-back { left: 4px; }
    .album-carousel-forward { right: 4px; }
  }
</style>
