<template>
  <BModal
    :model-value="modalVisible"
    :ok-title="$t('ok')"
    :cancel-title="$t('cancel')"
    :header-close-label="$t('close')"
    v-bind="$attrs"
    centered
    ok-only
    header-class="app-modal-header"
    header-close-class="app-modal-close"
    header-close-variant="transparent"
    footer-class="app-modal-footer"
    ok-class="app-modal-action"
    @update:model-value="updateVisible"
    @ok="$emit('ok', $event)"
  >
    <template v-if="$slots.title" #title>
      <slot name="title" />
    </template>
    <template #header-close>
      <Icon icon="x" />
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
