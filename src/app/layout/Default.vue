<template>
  <div>
    <div class="min-vh-100 d-flex">
      <Sidebar />
      <main class="container-fluid py-2 app-main">
        <TopNav />
        <div class="page-content">
          <slot />
        </div>
      </main>
    </div>
    <DuplicatePlaylistTrackModal />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import appearance from '@/app/appearance'
  import TopNav from '@/app/TopNav.vue'
  import Sidebar from '@/app/Sidebar.vue'
  import DuplicatePlaylistTrackModal from '@/library/playlist/DuplicatePlaylistTrackModal.vue'

  export default defineComponent({
    components: {
      TopNav,
      Sidebar,
      DuplicatePlaylistTrackModal,
    },
    mixins: [appearance],
  })
</script>
<style scoped>
  .app-main {
    margin-bottom: 80px;
    overflow-x: hidden;
    min-width: 0;
    padding-left: 1.5rem !important;
    padding-right: 1.5rem !important;
    background: radial-gradient(ellipse at 72% -10%, rgba(var(--app-background-rgb), .62) 0, transparent 43%), var(--app-background);
  }
  .app-main:has(.alphabet-index) { overflow-x: clip; }
  .app-main:has(.collection-page) { --discover-inline-padding: 16px; }
  @media (max-width: 767px) {
    .app-main {
      padding-left: 1rem !important;
      padding-right: 1rem !important;
    }
    .app-main:has(.collection-page) { --discover-inline-padding: 0px; }
  }
  @media (max-width: 991px) {
    .app-main {
      --player-clearance: 128px;
      margin-bottom: var(--player-clearance);
    }
  }
</style>
