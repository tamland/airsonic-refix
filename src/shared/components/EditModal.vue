<template>
  <b-modal
    ok-title="Save"
    :visible="visible"
    :centered="centered"
    :cancel-class="hideCancel ? 'd-none' : undefined"
    :modal-class="pill ? 'playlist-edit-modal' : undefined"
    :ok-class="pill ? 'playlist-edit-save' : undefined"
    @ok="confirm"
    @change="change"
  >
    <template #modal-header>
      <div :class="{'playlist-edit-header': pill}">
        <h5 class="modal-title">
          <slot name="title" :item="copy">
            {{ title }}
          </slot>
        </h5>
        <button v-if="pill" type="button" class="btn btn-transparent playlist-edit-close" aria-label="Close" @click="change">
          <Icon icon="x" />
        </button>
        <button v-else class="btn-close" @click="change" />
      </div>
    </template>
    <template v-if="visible">
      <slot :item="copy" />
    </template>
  </b-modal>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'

  export default defineComponent({
    props: {
      item: { type: Object, default: null },
      visible: { type: Boolean, required: true },
      title: { type: String, default: '' },
      centered: { type: Boolean, default: false },
      hideCancel: { type: Boolean, default: false },
      pill: { type: Boolean, default: false },
    },
    emits: ['confirm', 'update:visible'],
    data() {
      return {
        copy: null,
      }
    },
    watch: {
      item: {
        immediate: true,
        handler(value: any) {
          this.copy = { ...value }
        }
      }
    },
    methods: {
      confirm() {
        this.$emit('confirm', this.copy)
      },
      change() {
        this.$emit('update:visible', false)
      },
    }
  })
</script>
<style>
  .playlist-edit-header { position: relative; display: flex; align-items: center; width: 100%; padding-right: 42px; }
  .playlist-edit-header .playlist-edit-close { position: absolute; top: 50%; right: 0; transform: translateY(-50%); }
  .playlist-edit-save { border-radius: 999px !important; padding-inline: 1.25rem; }
  .playlist-edit-close { display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0; border: 1px solid rgba(218, 227, 255, .13) !important; border-radius: 999px !important; background: linear-gradient(145deg, rgba(224, 232, 255, .13), rgba(184, 199, 238, .055)) !important; box-shadow: inset 0 1px 0 rgba(255,255,255,.09), 0 4px 12px rgba(4,9,24,.12); backdrop-filter: blur(12px) saturate(135%); }
  .playlist-edit-close:hover { border-color: rgba(224, 232, 255, .25) !important; color: #fff !important; }
</style>
