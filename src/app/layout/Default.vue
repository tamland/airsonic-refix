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
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import TopNav from '@/app/TopNav.vue'
  import Sidebar from '@/app/Sidebar.vue'

  export default defineComponent({
    components: {
      TopNav,
      Sidebar,
    },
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
  @media (max-width: 767px) {
    .app-main { padding-left: 1rem !important; padding-right: 1rem !important; }
  }
</style>
