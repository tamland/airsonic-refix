<template>
  <form class="music-search" @submit.prevent="search">
    <Icon class="search-icon" icon="search" />
    <input
      ref="searchInput"
      v-model="query"
      class="form-control" type="search"
      :placeholder="$t('searchYourMusic')">
    <button
      v-if="query"
      class="clear-search" type="button"
      :aria-label="$t('clear')"
      @click="clearSearch">
      <Icon icon="x" />
    </button>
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
      clearSearch(): void {
        this.query = ''
        const input = this.$refs.searchInput as HTMLInputElement
        input.focus()
      },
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
    padding-right: 2.75rem;
    border: 1px solid rgba(220, 228, 255, .08);
    border-radius: 24px;
    color: #eef1ff;
    background: rgba(206, 218, 255, .1);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.045);
  }
  .music-search .form-control::placeholder { color: #b7c1df; }
  .music-search .form-control:focus { border-color: rgba(160, 173, 255, .45); background: rgba(206, 218, 255, .14); box-shadow: 0 0 0 3px rgba(var(--app-accent-rgb), .15); }
  .search-icon { position: absolute; z-index: 2; left: 1rem; top: 50%; transform: translateY(-50%); color: #b7c1df; }
  .form-control::-webkit-search-cancel-button { display: none; }
  .clear-search {
    position: absolute;
    top: 50%;
    right: .375rem;
    transform: translateY(-50%);
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: #b7c1df;
    font-size: 1.25rem;
  }
  .clear-search:hover,
  .clear-search:focus-visible {
    background: rgba(206, 218, 255, .14);
    color: #eef1ff;
  }
</style>
