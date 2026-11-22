<template>
  <BModal
    :model-value="modalVisible"
    v-bind="$attrs"
    @update:model-value="updateVisible"
    @ok="$emit('ok', $event)"
  >
    <template v-if="$slots['modal-header']" #header="slotProps">
      <slot name="modal-header" v-bind="slotProps" />
    </template>
    <template v-if="$slots['modal-ok']" #ok="slotProps">
      <slot name="modal-ok" v-bind="slotProps" />
    </template>
    <slot />
  </BModal>
</template>
<script lang="ts">
  import { computed, defineComponent } from 'vue'
  import { BModal } from 'bootstrap-vue-next'

  export default defineComponent({
    components: { BModal },
    inheritAttrs: false,
    props: {
      visible: { type: Boolean, default: undefined },
      modelValue: { type: Boolean, default: undefined },
    },
    emits: ['change', 'ok', 'update:visible', 'update:modelValue'],
    setup(props, { emit }) {
      const modalVisible = computed(() => props.visible ?? props.modelValue ?? false)

      function updateVisible(value: boolean) {
        emit('update:visible', value)
        emit('update:modelValue', value)
        emit('change', value)
      }

      return { modalVisible, updateVisible }
    }
  })
</script>
