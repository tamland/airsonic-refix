<template>
  <div class="sidebar-container elevated">
    <div class="sidebar-fixed d-none d-md-block">
      <SidebarNav />
    </div>
    <div
      class="offcanvas offcanvas-start d-md-none"
      tabindex="-1"
      :class="store.menuVisible ? 'showing': 'hiding'"
      @click="store.hideMenu"
    >
      <div class="offcanvas-body p-0">
        <SidebarNav />
      </div>
    </div>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import SidebarNav from './SidebarNav.vue'
  import { useMainStore } from '@/shared/store'

  export default defineComponent({
    components: {
      SidebarNav,
    },
    setup() {
      return {
        store: useMainStore(),
      }
    },
  })
</script>
<style>
  .sidebar-container {
    background: linear-gradient(180deg, var(--app-background), var(--app-background-surface));
    border-right: 1px solid rgba(176, 190, 232, .1);
    flex: 0 0 226px;
  }
  .sidebar-container .nav {
    padding: 0.5rem 0.75rem;
  }
  .sidebar-primary-nav {
    margin: 0 .45rem .75rem;
    padding-bottom: .7rem;
    border-bottom: 1px solid rgba(176, 190, 232, .16);
  }
  .sidebar-primary-nav .nav-link { padding-left: .4rem; padding-right: .4rem; }
  .sidebar-library-nav .nav-link { padding-left: .85rem; padding-right: .85rem; }

  .sidebar-container .sidebar-fixed {
    padding-bottom: 100px;
    width: 226px;
    position: sticky;
    top: 0;
    height: 100dvh;
    overflow-y: auto;
  }

  .sidebar-container :is(.sidebar-fixed, .offcanvas-body) {
    --sidebar-scroll-thumb: color-mix(in srgb, var(--app-accent-soft) 55%, transparent);
    scrollbar-width: thin;
    scrollbar-color: var(--sidebar-scroll-thumb) transparent;
  }

  @supports not (scrollbar-color: red transparent) {
    .sidebar-container :is(.sidebar-fixed, .offcanvas-body)::-webkit-scrollbar {
      width: 5px;
    }

    .sidebar-container :is(.sidebar-fixed, .offcanvas-body)::-webkit-scrollbar-track {
      background: transparent;
    }

    .sidebar-container :is(.sidebar-fixed, .offcanvas-body)::-webkit-scrollbar-thumb {
      background: linear-gradient(90deg, rgba(255, 255, 255, .36), var(--sidebar-scroll-thumb));
      border-radius: 999px;
    }
  }

  .sidebar-container .sidebar-brand {
    padding: 1rem .7rem 1.5rem;
  }

  .sidebar-container .sidebar-heading {
    margin-top: 1.25em;
    padding: 0.5rem 1rem;
    font-weight: bold;
    text-transform: uppercase;
    display: block;
  }

  .sidebar-container .nav-link {
    width: calc(100%);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    border-radius: 12px;
    padding: .7rem .85rem;
    color: #b9c3e5;
    font-size: .92rem;
  }

  .sidebar-container a.nav-link .icon {
    margin-right: 0.85rem;
    width: 1.15em;
    height: 1.15em;
    color: #aab7e8;
    filter: drop-shadow(0 1px 5px rgba(136, 151, 255, .25));
  }

  .sidebar-container .nav-link:not(.router-link-active) .icon {
    color: #aab7e8;
  }
  .sidebar-container .nav-link:hover {
    color: inherit;
    background-color: rgba(255, 255, 255, 0.045);
  }
  .sidebar-container .nav-link.router-link-active {
    color: white;
    border: 1px solid rgba(var(--app-accent-rgb), .38);
    background: linear-gradient(120deg, rgba(var(--app-accent-rgb), .4), rgba(var(--app-accent-rgb), .18));
    box-shadow: 0 4px 14px rgba(var(--app-accent-rgb), .13), inset 0 1px 0 rgba(255,255,255,.17);
    backdrop-filter: blur(14px) saturate(145%);
    -webkit-backdrop-filter: blur(14px) saturate(145%);
  }
  .sidebar-container .nav-link.router-link-active:hover {
    color: white;
  }
  @media (max-width: 767px) {
    .sidebar-container { flex: 0 0 auto; }
    .sidebar-container .offcanvas { bottom: 80px; }
  }
  @media (max-width: 575px) {
    .sidebar-container .offcanvas { bottom: 128px; }
  }
</style>
