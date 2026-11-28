<template>
  <div class="tile card" :class="{'tile-tinted': tintArtwork, 'tile-caption-overlay': overlayCaption}">
    <ContextMenu class="tile-context" :enabled="!!$slots['context-menu']">
      <div class="tile-img">
        <slot name="artwork">
          <img v-if="image" :src="image">
          <img v-else src="@/shared/assets/fallback.svg">
        </slot>
      </div>
      <div class="card-body">
        <div class="text-truncate fw-bold">
          <slot name="title">
            {{ title }}
          </slot>
        </div>
        <div class="text-truncate tile-caption-text">
          <slot name="text">
            {{ text }}
          </slot>
        </div>
      </div>
      <router-link v-if="to" class="tile-link-overlay" :to="to" :aria-label="title || $t('openItem')" />
      <button v-else type="button" class="tile-link-overlay tile-action-overlay" :aria-label="title" @click="$emit('activate')" />
      <div v-if="$slots.actions" class="tile-actions">
        <slot name="actions" />
      </div>
      <template #context-menu>
        <slot name="context-menu" />
      </template>
    </ContextMenu>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  export default defineComponent({
    props: {
      image: { type: String, default: '' },
      overlayCaption: { type: Boolean, default: false },
      tintArtwork: { type: Boolean, default: false },
      title: { type: String, default: '' },
      text: { type: String, default: '' },
      to: { type: [String, Object], default: null },
    },
    emits: ['activate'],
  })
</script>
<style>
  .tile.card {
    position: relative;
    overflow: hidden;
    isolation: isolate;
    background: linear-gradient(145deg, rgba(255, 255, 255, .105), rgba(255, 255, 255, .035));
    border: 0;
    border-radius: 16px;
    box-shadow: 0 8px 24px rgba(3, 8, 22, .22);
    backdrop-filter: blur(18px) saturate(135%);
    -webkit-backdrop-filter: blur(18px) saturate(135%);
    transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
  }
  .tile.card:hover {
    transform: translateY(-3px);
    box-shadow: 0 14px 30px rgba(3, 8, 22, .35);
  }
  .tile .tile-img {
    position: relative;
    overflow: hidden;
    background: rgba(255, 255, 255, .035);
  }
  .tile.tile-tinted .tile-img::after {
    content: '';
    position: absolute;
    z-index: 1;
    inset: 0;
    background: var(--app-accent);
    opacity: var(--app-artwork-tint-opacity);
    mix-blend-mode: color;
    pointer-events: none;
    transition: opacity .2s ease;
  }
  .tile.tile-tinted:hover .tile-img::after { opacity: 0; }
  .tile-context { position: relative; display: block; }
  .tile-link-overlay { position: absolute; z-index: 3; inset: 0; border-radius: inherit; }
  .tile-action-overlay { border: 0; background: transparent; }
  .tile-action-overlay:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; }
  .tile-actions { position: relative; z-index: 4; margin-inline-start: auto; }
  .tile .tile-img img { transition: transform .35s ease; }
  .tile:hover .tile-img img { transform: scale(1.035); }
  .tile .card-body {
    position: relative;
    padding: .85rem .9rem 1rem;
    background: linear-gradient(180deg, rgba(255,255,255,.025), rgba(12,20,39,.28));
  }
  .tile.tile-caption-overlay .card-body {
    position: absolute;
    z-index: 2;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 2rem .85rem .75rem;
    background: linear-gradient(180deg, transparent 0%, rgba(7, 11, 24, .48) 22%, rgba(7, 11, 24, .82) 55%, rgba(7, 11, 24, .97) 100%);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .tile.tile-caption-overlay .card-body .fw-bold { font-size: .93rem; font-weight: 600 !important; }
  .tile.tile-caption-overlay .tile-caption-text { font-size: .77rem; }
  .tile-img {
    position: relative;
    width: 100%;

    & img {
      position: absolute;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .tiles-list .tile.card {
    overflow: visible;
    border-radius: .5rem;
    box-shadow: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .tiles-list .tile.card:hover,
  .tiles-list .tile.card:focus-within {
    transform: none;
    background: var(--app-background-surface);
  }
  .tiles-list .tile.card:has(.dropdown-menu.show) { z-index: 5; }
  .tiles-list .tile-context {
    display: flex;
    align-items: center;
    gap: .75rem;
    padding: .375rem .625rem;
    border-radius: inherit;
  }
  .tiles-list .tile .tile-img {
    flex: 0 0 2.75rem;
    width: 2.75rem;
    height: 2.75rem;
    padding-bottom: 0;
    border-radius: .25rem;
  }
  .tiles-list .tile .card-body {
    position: static;
    min-width: 0;
    padding: 0;
    background: none;
  }
  .tiles-list .tile .dropdown-menu {
    --context-menu-max-left: max(0px, 100% - var(--bs-dropdown-min-width));
    max-width: 100%;
  }
</style>
