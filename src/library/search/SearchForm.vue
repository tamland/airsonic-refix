<template>
  <form class="music-search" @submit.prevent="search">
    <Icon class="search-icon" icon="search" />
    <input
      v-model="query"
      class="form-control" type="search"
      :placeholder="$t('searchYourMusic')">
  </form>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  export default defineComponent({
    data() {
      return {
        query: ''
      }
    },
    methods: {
      search(): void {
        this.$router.push({ name: 'search', query: { query: this.query } })
      }
    }
  })
</script>
<style scoped>
  .music-search { position: relative; min-width: 220px; }
  .music-search .form-control {
    min-height: 42px;
    padding-left: 2.8rem;
    border: 1px solid rgba(220, 228, 255, .08);
    border-radius: 24px;
    color: #eef1ff;
    background: rgba(206, 218, 255, .1);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.045);
  }
  .music-search .form-control::placeholder { color: #b7c1df; }
  .music-search .form-control:focus { border-color: rgba(160, 173, 255, .45); background: rgba(206, 218, 255, .14); box-shadow: 0 0 0 3px rgba(var(--app-accent-rgb), .15); }
  .search-icon { position: absolute; z-index: 2; left: 1rem; top: 50%; transform: translateY(-50%); color: #b7c1df; }
</style>
