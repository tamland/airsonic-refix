<template>
  <div>
    <div v-if="loading" class="d-flex justify-content-center">
      <span class="spinner-border" />
    </div>
    <slot v-else />
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  export default defineComponent({
    props: {
      loading: { type: Boolean, default: false },
    },
  })
</script>
