<template>
  <td>
    <slot />
    <button>
      <Icon class="icon" :icon="active ? 'pause' :'play'" />
      <span class="number">{{ value || '-' }}</span>
    </button>
  </td>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  export default defineComponent({
    props: {
      active: { type: Boolean, default: false },
      value: { type: [Number, String], default: null },
    },
  })
</script>
