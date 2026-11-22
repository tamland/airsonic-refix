<template>
  <div class="album-carousel" :class="{'is-carousel': carousel}" :style="carousel ? {'--album-carousel-card-size': carouselTileSize} : undefined">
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
      <Tiles square :allow-h-scroll="carousel || allowHScroll">
        <Tile
          v-for="(item, displayIndex) in carouselItems" :key="carousel ? `${displayIndex}-${item.id}` : item.id"
          class="album-tile"
          :to="{name: 'album', params: { id: item.id } }"
          :title="item.name"
          :image="item.image"
          :draggable="!carousel && !allowHScroll" @dragstart="dragstart(item.id, $event)"
        >
          <template #text>
            <slot name="text" v-bind="item">
              <template v-for="(artist, index) in item.artists" :key="artist.id || artist.name">
                <span v-if="index > 0" class="text-muted">, </span>
                <span class="text-muted">
                  {{ artist.name }}
                </span>
              </template>
            </slot>
          </template>
          <template #context-menu>
            <DropdownItem icon="play" @click="playNow(item.id)">
              Play
            </DropdownItem>
            <DropdownItem icon="plus" @click="playNext(item.id)">
              Play next
            </DropdownItem>
            <DropdownItem icon="plus" @click="playLater(item.id)">
              Add to queue
            </DropdownItem>
            <DropdownItem
              :icon="favourites[item.id] ? 'heart-fill' : 'heart'"
              @click="toggleFavourite(item.id)"
            >
              Favourite
            </DropdownItem>
          </template>
        </Tile>
      </Tiles>
    </div>
    <button
      v-if="carousel && canScrollBack"
      class="album-carousel-arrow album-carousel-back"
      type="button"
      aria-label="Previous albums"
      @click="scrollCarousel(-1)"
    >
      <Icon icon="chevron-right" />
    </button>
    <button
      v-if="carousel && canScrollForward"
      class="album-carousel-arrow album-carousel-forward"
      type="button"
      aria-label="More albums"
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
        return 7
      },
      carouselItems(): any[] {
        if (!this.carousel || this.items.length === 0) return this.items
        return Array.from({ length: this.carouselCopies }, () => this.items).flat()
      },
    },
    watch: {
      items() {
        this.$nextTick(() => {
          this.updateCarouselControls()
          this.$nextTick(this.centerInitialAlbum)
        })
      }
    },
    mounted() {
      this.$nextTick(() => {
        this.updateCarouselControls()
        this.$nextTick(() => {
          if (!this.restoreCarouselPosition()) this.centerInitialAlbum()
        })
      })
      window.addEventListener('resize', this.updateCarouselControls)
    },
    activated() {
      this.$nextTick(() => {
        this.updateCarouselControls()
        if (!this.initialPositioned && !this.restoreCarouselPosition()) this.centerInitialAlbum()
      })
    },
    beforeUnmount() {
      this.saveCarouselPosition()
      window.cancelAnimationFrame(this.momentumFrame)
      window.cancelAnimationFrame(this.scrollAnimationFrame)
      this.stopCarouselDrag()
      window.removeEventListener('resize', this.updateCarouselControls)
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
        const sidePadding = Math.max(0, (viewport.clientWidth - tile.offsetWidth) / 2)
        const tiles = Array.from(grid!.querySelectorAll<HTMLElement>('.tile.album-tile'))
        const currentIndex = Math.round((viewport.scrollLeft + viewport.clientWidth / 2 - sidePadding - tile.offsetWidth / 2) / stride)
        const nextTile = tiles[currentIndex + direction]
        if (!nextTile) return
        const targetScroll = sidePadding + (currentIndex + direction) * stride + tile.offsetWidth / 2 - viewport.clientWidth / 2
        this.queueCarouselScroll(targetScroll - (this.scrollTarget ?? viewport.scrollLeft))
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
        this.scrollTarget = (this.scrollTarget ?? viewport.scrollLeft) + delta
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
        if (!viewport || !this.carousel) return
        const grid = viewport.querySelector('.tiles')
        if (!grid) return
        const pageGap = viewport.clientWidth <= 442 ? 8 : 12
        const carouselGap = parseFloat(window.getComputedStyle(grid).columnGap) || 0
        const minWidth = Math.min(viewport.clientWidth / 3, 200)
        const columns = Math.max(1, Math.floor((viewport.clientWidth + pageGap) / (minWidth + pageGap)))
        const width = (viewport.clientWidth - pageGap * (columns - 1)) / columns
        const cardWidth = `${width}px`
        if (this.carouselTileSize !== cardWidth) this.carouselTileSize = cardWidth

        const firstTile = grid.querySelector<HTMLElement>('.tile.album-tile')
        const stride = firstTile
          ? firstTile.offsetWidth + carouselGap
          : width + carouselGap
        const cycleWidth = this.items.length * stride
        const lowerWrapPoint = cycleWidth * 2
        const upperWrapPoint = cycleWidth * (this.carouselCopies - 2)
        const wrapDistance = cycleWidth * Math.floor(this.carouselCopies / 2)
        if (this.initialPositioned && this.items.length > 0 && viewport.scrollLeft < lowerWrapPoint) {
          viewport.scrollLeft += wrapDistance
          if (this.scrollTarget !== null) this.scrollTarget += wrapDistance
        } else if (this.initialPositioned && this.items.length > 0 && viewport.scrollLeft > upperWrapPoint) {
          viewport.scrollLeft -= wrapDistance
          if (this.scrollTarget !== null) this.scrollTarget -= wrapDistance
        }

        this.canScrollBack = this.carousel ? this.items.length > 1 : viewport.scrollLeft > 2
        this.canScrollForward = this.carousel
          ? this.items.length > 1
          : viewport.scrollLeft + viewport.clientWidth < viewport.scrollWidth - 2
        this.updateCoverFlowTiles(viewport, width, carouselGap)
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
        viewport.scrollLeft = cycleWidth * Math.floor(this.carouselCopies / 2) + cycleOffset
        this.initialPositioned = true
        this.updateCarouselControls()
        return true
      },
      centerInitialAlbum() {
        if (!this.carousel || this.initialPositioned || this.items.length === 0) return
        const viewport = this.$refs.carouselViewport as HTMLElement
        const grid = viewport?.querySelector('.tiles')
        if (!viewport || !grid) return

        const cardWidth = parseFloat(this.carouselTileSize)
        const gap = parseFloat(window.getComputedStyle(grid).columnGap) || 0
        const sidePadding = Math.max(0, (viewport.clientWidth - cardWidth) / 2)
        const index = Math.floor(this.carouselCopies / 2) * this.items.length + Math.min(2, this.items.length - 1)
        const center = sidePadding + index * (cardWidth + gap) + cardWidth / 2
        viewport.scrollLeft = Math.max(0, center - viewport.clientWidth / 2)
        this.initialPositioned = true
        this.updateCarouselControls()
      },
      updateCoverFlowTiles(viewport: HTMLElement, cardWidth: number, gap: number) {
        const tiles = viewport.querySelectorAll<HTMLElement>('.tile.album-tile')
        const center = viewport.scrollLeft + viewport.clientWidth / 2
        const sidePadding = Math.max(0, (viewport.clientWidth - cardWidth) / 2)
        const stride = cardWidth + gap

        tiles.forEach((tile, index) => {
          const tileCenter = sidePadding + index * stride + cardWidth / 2
          const offset = (tileCenter - center) / stride
          const distance = Math.abs(offset)
          const scale = Math.max(0.58, 1.1 - distance * 0.09)
          const depth = Math.max(-140, 65 - distance * 95)
          const opacity = Math.max(0.18, 1 - Math.max(0, distance - 1.2) * 0.4)
          const compression = Math.min(360, Math.max(0, distance - 1) * 90)
          const horizontalOffset = -Math.sign(offset) * compression

          tile.style.setProperty('--coverflow-angle', '0deg')
          tile.style.setProperty('--coverflow-x', `${horizontalOffset}px`)
          tile.style.setProperty('--coverflow-scale', String(scale))
          tile.style.setProperty('--coverflow-depth', `${depth}px`)
          tile.style.setProperty('--coverflow-opacity', String(opacity))
          tile.style.zIndex = String(Math.round(100 - distance * 10))
        })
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
  .album-carousel { position: relative; min-width: 0; }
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
  .album-carousel-viewport::-webkit-scrollbar { display: none; }
  .album-carousel.is-carousel .tiles-hs {
    grid-template-columns: none;
    grid-auto-flow: column;
    grid-auto-columns: var(--album-carousel-card-size, 200px);
    overflow: visible;
    gap: 0;
    transform-style: preserve-3d;
  }
  .album-carousel.is-carousel .album-carousel-viewport {
    padding: 22px calc((100% - var(--album-carousel-card-size, 200px)) / 2) 54px;
    perspective: 1100px;
    perspective-origin: center 42%;
    background: linear-gradient(180deg, transparent 68%, rgba(225, 232, 255, .045) 82%, transparent 100%);
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%);
  }
  .album-carousel.is-carousel .tile.album-tile {
    overflow: visible;
    opacity: var(--coverflow-opacity, 1);
    transform: perspective(1100px) translateX(var(--coverflow-x, 0px)) translateZ(var(--coverflow-depth, 0px)) rotateY(var(--coverflow-angle, 0deg)) scale(var(--coverflow-scale, 1));
    transform-origin: center center;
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
    transform: perspective(1100px) translateX(var(--coverflow-x, 0px)) translateZ(calc(var(--coverflow-depth, 0px) + 20px)) rotateY(var(--coverflow-angle, 0deg)) scale(var(--coverflow-scale, 1));
    box-shadow: 0 15px 28px rgba(3, 8, 22, .4);
  }
  .album-carousel-arrow {
    position: absolute;
    z-index: 3;
    top: 50%;
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    margin-top: -21px;
    padding: 0;
    border: 1px solid rgba(220, 228, 255, .15);
    border-radius: 50%;
    color: #fff;
    background: rgba(34, 46, 76, .86);
    box-shadow: 0 4px 16px rgba(3, 8, 22, .32), inset 0 1px 0 rgba(255,255,255,.1);
    backdrop-filter: blur(12px);
    transition: transform .18s ease, background .18s ease;
  }
  .album-carousel-arrow:hover { transform: scale(1.06); background: rgba(74, 82, 139, .95); }
  .album-carousel-arrow .icon { width: 20px; height: 20px; }
  .album-carousel-back { left: 8px; }
  .album-carousel-back .icon { transform: rotate(180deg); }
  .album-carousel-forward { right: 8px; }
  @media (max-width: 767px) {
    .album-carousel.is-carousel .tiles-hs { grid-auto-columns: var(--album-carousel-card-size, 200px); gap: 0; }
    .album-carousel-arrow { width: 36px; height: 36px; margin-top: -18px; }
    .album-carousel-back { left: 4px; }
    .album-carousel-forward { right: 4px; }
  }
</style>
