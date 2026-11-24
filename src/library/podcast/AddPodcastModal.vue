<template>
  <b-modal :visible="visible" :title="$t('addPodcast')" :ok-title="$t('add')" @ok="confirm" @change="change">
    <div class="mb-3">
      <label class="form-label">{{ $t('url') }}</label>
      <input v-model="url" class="form-control" type="text" :class="{'is-invalid': hasError}">
      <div class="invalid-feedback">
        {{ $t('required') }}
      </div>
    </div>
  </b-modal>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  export default defineComponent({
    props: {
      visible: { type: Boolean, required: true },
    },
    emits: ['confirm', 'update:visible'],
    data() {
      return {
        url: '',
        hasError: false,
      }
    },
    methods: {
      confirm(event: any) {
        if (this.url.length === 0) {
          this.hasError = true
          event.preventDefault()
          return
        }
        this.$emit('confirm', this.url)
      },
      change() {
        this.hasError = false
        this.url = ''
        this.$emit('update:visible', false)
      },
    }
  })
</script>
