<template>
  <div class="tile card">
    <ContextMenu class="tile-context" :enabled="!!$slots['context-menu']">
      <div class="tile-img">
        <img v-if="image" :src="image">
        <img v-else src="@/shared/assets/fallback.svg">
      </div>
      <div class="card-body">
        <div class="text-truncate fw-bold">
          <slot name="title">
            {{ title }}
          </slot>
        </div>
        <div class="text-truncate text-muted">
          <slot name="text">
            {{ text }}
          </slot>
        </div>
      </div>
      <router-link class="tile-link-overlay" :to="to" :aria-label="title || 'Open item'" />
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
      title: { type: String, default: '' },
      text: { type: String, default: '' },
      to: { type: [String, Object], required: true },
    },
  })
</script>
<style>
  .tile.card {
    position: relative;
    overflow: hidden;
    isolation: isolate;
    color: #f4f6ff;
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
  .tile.album-tile .tile-img::after {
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
  .tile.album-tile:hover .tile-img::after { opacity: 0; }
  .tile-context { position: relative; display: block; }
  .tile-link-overlay { position: absolute; z-index: 3; inset: 0; border-radius: inherit; }
  .tile .tile-img img { transition: transform .35s ease; }
  .tile:hover .tile-img img { transform: scale(1.035); }
  .tile .card-body {
    position: relative;
    padding: .85rem .9rem 1rem;
    background: linear-gradient(180deg, rgba(255,255,255,.025), rgba(12,20,39,.28));
  }
  .tile .card-body .text-muted { color: #aeb9d9 !important; }
  .tile.album-tile .card-body {
    position: absolute;
    z-index: 2;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 2rem .85rem .75rem;
    color: #fff;
    background: linear-gradient(180deg, transparent 0%, rgba(7, 11, 24, .48) 22%, rgba(7, 11, 24, .82) 55%, rgba(7, 11, 24, .97) 100%);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .tile.album-tile .card-body .fw-bold { font-size: .93rem; font-weight: 600 !important; }
  .tile.album-tile .card-body .text-muted { color: rgba(239, 242, 255, .82) !important; font-size: .77rem; }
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
</style>
