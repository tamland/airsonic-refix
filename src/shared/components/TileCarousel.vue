<template>
  <div class="tile-carousel" :class="{'is-carousel': carousel, 'tile-carousel-list-view': listView}" :style="carousel ? {'--tile-carousel-card-size': carouselTileSize, '--tile-carousel-edge': carouselEdgeSize} : undefined">
    <div
      ref="carouselViewport"
      class="tile-carousel-viewport"
      :class="{'is-pointer-dragging': isDragging, 'is-static': isStatic}"
      @scroll="updateCarouselControls"
      @mousedown="startCarouselDrag"
      @click.capture="suppressDraggedClick"
      @dragstart="preventNativeDragForCarousel"
      @wheel="handleCarouselWheel"
    >
      <Tiles square :allow-h-scroll="carousel || allowHScroll" :list-view="listView">
        <div
          v-for="index in placeholdersPerSide"
          :key="`placeholder-before-${index}`"
          class="tile-carousel-placeholder"
          aria-hidden="true"
        />
        <div
          v-for="(item, displayIndex) in carouselItems"
          :key="carousel ? `${displayIndex}-${item.id}` : item.id"
          :class="{ 'tile-carousel-cell': $slots['tile-heading'] }"
          class="tile-carousel-item"
        >
          <slot name="tile-heading" :item="item" :index="displayIndex" />
          <slot :item="item" />
        </div>
        <div
          v-for="index in placeholdersPerSide"
          :key="`placeholder-after-${index}`"
          class="tile-carousel-placeholder"
          aria-hidden="true"
        />
      </Tiles>
    </div>
    <button
      v-if="carousel && !isStatic && canScrollBack"
      class="nav-pill-neutral tile-carousel-arrow tile-carousel-back"
      type="button"
      :aria-label="previousLabel"
      @click="scrollCarousel(-1)"
    >
      <Icon icon="chevron-right" />
    </button>
    <button
      v-if="carousel && !isStatic && canScrollForward"
      class="nav-pill-neutral tile-carousel-arrow tile-carousel-forward"
      type="button"
      :aria-label="nextLabel"
      @click="scrollCarousel(1)"
    >
      <Icon icon="chevron-right" />
    </button>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  const carouselPositions = new Map<string, number>()

  export default defineComponent({
    props: {
      items: { type: Array, required: true },
      allowHScroll: { type: Boolean, default: false },
      carousel: { type: Boolean, default: false },
      loop: { type: Boolean, default: true },
      fillEmptySlots: { type: Boolean, default: false },
      listView: { type: Boolean, default: false },
      previousLabel: { type: String, required: true },
      nextLabel: { type: String, required: true },
      positionKey: { type: String, default: '' },
    },
    data() {
      return {
        canScrollBack: false,
        canScrollForward: false,
        initialPositioned: false,
        carouselColumns: 0,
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
      isStatic(): boolean {
        return this.carousel && this.fillEmptySlots && this.items.length <= this.carouselColumns
      },
      placeholdersPerSide(): number {
        return this.isStatic ? Math.ceil((this.carouselColumns - this.items.length) / 2) + 2 : 0
      },
      carouselCopies(): number {
        return this.loop && !this.isStatic ? 7 : 1
      },
      carouselItems(): any[] {
        if (!this.carousel || this.carouselCopies === 1 || this.items.length === 0) return this.items
        return Array.from({ length: this.carouselCopies }, () => this.items).flat()
      },
    },
    watch: {
      isStatic(isStatic: boolean) {
        this.initialPositioned = false
        if (isStatic) {
          this.stopCarouselDrag()
          window.cancelAnimationFrame(this.momentumFrame)
          window.cancelAnimationFrame(this.scrollAnimationFrame)
          this.scrollAnimationFrame = 0
          this.scrollTarget = null
          const viewport = this.$refs.carouselViewport as HTMLElement
          viewport.scrollLeft = 0
        } else {
          this.$nextTick(this.positionInitialTile)
        }
      },
      items() {
        this.$nextTick(() => {
          this.updateCarouselControls()
          this.$nextTick(this.positionInitialTile)
        })
      }
    },
    mounted() {
      this.$nextTick(() => {
        this.updateCarouselControls()
        this.$nextTick(() => {
          if (!this.restoreCarouselPosition()) this.positionInitialTile()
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
        if (!this.initialPositioned && !this.restoreCarouselPosition()) this.positionInitialTile()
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
        const tile = grid?.querySelector<HTMLElement>('.tile')
        if (!tile) return
        const gap = parseFloat(window.getComputedStyle(grid!).columnGap) || 0
        const stride = tile.offsetWidth + gap
        const scroll = this.scrollTarget ?? viewport.scrollLeft
        const targetScroll = (Math.round(scroll / stride) + direction) * stride
        this.queueCarouselScroll(targetScroll - scroll)
      },
      handleCarouselWheel(event: WheelEvent) {
        if (!this.carousel || this.isStatic || !event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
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
        const isMobile = window.matchMedia('(max-width: 767px)').matches
        const edge = Math.min(viewport.clientWidth * 0.18, 150)
        const carouselEdge = isMobile ? edge + (viewport.clientWidth - 2 * edge) * 0.1 : edge
        const frontWidth = viewport.clientWidth - 2 * carouselEdge
        const minWidth = Math.min(frontWidth / 3, 200)
        const columns = isMobile
          ? 1
          : Math.max(1, Math.floor((frontWidth + carouselGap) / (minWidth + carouselGap)))
        const width = Math.floor((frontWidth - carouselGap * (columns - 1)) / columns)
        this.carouselColumns = columns
        this.carouselTileSize = `${width}px`
        this.carouselEdgeSize = `${carouselEdge}px`
        if (this.isStatic) {
          this.$nextTick(() => {
            if (!this.isStatic) return
            const tiles = grid.querySelectorAll<HTMLElement>('.tile, .tile-carousel-placeholder')
            const stride = width + carouselGap
            tiles.forEach((tile, index) => {
              const offset = (index - (tiles.length - 1) / 2) * stride
              this.applyCoverflow(tile, offset, width, frontWidth, stride)
            })
          })
          return
        }

        const firstTile = grid.querySelector<HTMLElement>('.tile')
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
        grid.querySelectorAll<HTMLElement>('.tile').forEach((tile, index) => {
          const offset = carouselEdge + index * (width + carouselGap) + width / 2 - center
          this.applyCoverflow(tile, offset, width, frontWidth, width + carouselGap)
        })
        this.saveCarouselPosition()
      },
      applyCoverflow(tile: HTMLElement, offset: number, width: number, frontWidth: number, stride: number) {
        const distance = Math.max(0, (Math.abs(offset) - (frontWidth - width) / 2) / stride)
        const shift = -Math.sign(offset) * Math.min(width * 1.5, distance * width * 0.48)
        tile.style.setProperty('--coverflow-x', shift + 'px')
        tile.style.setProperty('--coverflow-depth', Math.max(-140, -95 * distance) + 'px')
        tile.style.setProperty('--coverflow-scale', String(Math.max(0.58, 1 - distance * 0.09)))
        tile.style.zIndex = String(Math.round(100 - distance * 10))
      },
      saveCarouselPosition() {
        if (!this.carousel || !this.positionKey || !this.initialPositioned) return
        const viewport = this.$refs.carouselViewport as HTMLElement
        const tile = viewport?.querySelector<HTMLElement>('.tile')
        if (!viewport || !tile || viewport.clientWidth === 0 || tile.offsetWidth === 0) return
        const grid = viewport.querySelector('.tiles')
        const gap = parseFloat(window.getComputedStyle(grid!).columnGap) || 0
        const position = viewport.scrollLeft / (tile.offsetWidth + gap)
        if (Number.isFinite(position)) carouselPositions.set(this.positionKey, position)
      },
      restoreCarouselPosition(): boolean {
        if (!this.carousel || this.isStatic || !this.positionKey || !carouselPositions.has(this.positionKey)) return false
        const viewport = this.$refs.carouselViewport as HTMLElement
        const tile = viewport?.querySelector<HTMLElement>('.tile')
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
      positionInitialTile() {
        if (!this.carousel || this.isStatic || this.initialPositioned || this.items.length === 0) return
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
        if (!this.carousel || this.isStatic || event.button !== 0 || (event.target as HTMLElement).closest('button')) return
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
    }
  })
</script>
<style>
  .tile-carousel-item:not(.tile-carousel-cell) { display: contents; }
  .tile-carousel-cell { min-width: 0; }
  .tile-carousel { position: relative; min-width: 0; }
  .tile-carousel.is-carousel {
    --tile-carousel-padding-top: 22px;
    --tile-carousel-padding-bottom: 54px;
  }
  .tile-carousel-viewport {
    overflow-x: auto;
    scrollbar-width: none;
    scroll-behavior: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
    touch-action: pan-x pan-y;
    cursor: grab;
  }
  .tile-carousel-viewport.is-pointer-dragging { cursor: grabbing; scroll-behavior: auto; user-select: none; }
  .tile-carousel-list-view .tile-carousel-viewport { overflow: visible; cursor: auto; }
  .tile-carousel-viewport::-webkit-scrollbar { display: none; }
  .tile-carousel.is-carousel .tiles-hs {
    grid-template-columns: none;
    grid-auto-flow: column;
    grid-auto-columns: var(--tile-carousel-card-size, 200px);
    overflow: visible;
  }
  .tile-carousel.is-carousel .tile-carousel-viewport {
    padding: var(--tile-carousel-padding-top) var(--tile-carousel-edge) var(--tile-carousel-padding-bottom);
    background: linear-gradient(180deg, transparent 68%, rgba(225, 232, 255, .045) 82%, transparent 100%);
    mask-image: linear-gradient(90deg, transparent, #000 var(--tile-carousel-edge), #000 calc(100% - var(--tile-carousel-edge)), transparent);
  }
  .tile-carousel.is-carousel .tile-carousel-viewport.is-static {
    overflow: clip;
    cursor: auto;
    mask-image: none;
  }
  .tile-carousel.is-carousel .is-static .tiles-hs {
    position: relative;
    left: 50%;
    width: max-content;
    translate: -50%;
  }
  .tile-carousel-placeholder {
    aspect-ratio: 1;
    border: 1px solid rgba(255, 255, 255, .07);
    border-radius: 16px;
    background: var(--app-background-surface);
  }
  .tile-carousel.is-carousel :is(.tile, .tile-carousel-placeholder) {
    overflow: visible;
    transform: perspective(1100px) translateX(var(--coverflow-x, 0px)) translateZ(var(--coverflow-depth, 0px)) scale(var(--coverflow-scale, 1));
    transition: box-shadow .28s ease;
  }
  .tile-carousel.is-carousel .tile .tile-img {
    overflow: hidden;
    border-radius: 16px;
    -webkit-box-reflect: below 5px linear-gradient(to bottom, rgba(255, 255, 255, .1) 0%, rgba(255, 255, 255, .045) 12%, rgba(255, 255, 255, .012) 26%, transparent 41%);
  }
  .tile-carousel.is-carousel .tile .card-body {
    border-radius: 0 0 16px 16px;
  }
  .tile-carousel.is-carousel .tile:hover {
    box-shadow: 0 15px 28px rgba(3, 8, 22, .4);
  }
  .tile-carousel .tile-carousel-arrow {
    position: absolute;
    z-index: 3;
    top: calc(50% + (var(--tile-carousel-padding-top) - var(--tile-carousel-padding-bottom)) / 2);
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    transform: translateY(-50%);
    padding: 0;
  }
  .tile-carousel-arrow .icon { width: 20px; height: 20px; }
  .tile-carousel-back { left: 8px; }
  .tile-carousel-back .icon { transform: rotate(180deg); }
  .tile-carousel-forward { right: 8px; }
  @media (max-width: 767px) {
    .tile-carousel .tile-carousel-arrow { width: 36px; height: 36px; }
    .tile-carousel-back { left: 4px; }
    .tile-carousel-forward { right: 4px; }
  }
</style>
