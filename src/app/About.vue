<template>
  <b-modal size="lg" :title="$t('about')" no-footer :visible="visible" @change="$emit('close')">
    <div style="width: 200px" class="mx-auto mb-3">
      <Logo />
    </div>
    <div class="text-center">
      <ExternalLink :href="url">
        GitHub <Icon icon="link" />
      </ExternalLink>
      <p>
        {{ $t('licensedUnderTheAgplv3License') }}
      </p>
      <div>{{ $t('build') }} {{ build }}</div>
      <div>{{ $t('buildDate') }} {{ buildDate }}</div>

      <div class="mt-4">
        <div>{{ $t('serverName') }} {{ auth.serverInfo?.name }}</div>
        <div>{{ $t('serverVersion') }} {{ auth.serverInfo?.version }}</div>
        <div>
          {{ $t('serverUrl') }}
          <ExternalLink :href="auth.server">
            {{ auth.server }}
          </ExternalLink>
        </div>
        <div>{{ $t('opensubsonic') }} {{ auth.serverInfo?.openSubsonic ? $t('yes') : $t('no') }}</div>
        <div v-if="auth.serverInfo?.openSubsonic">
          {{ $t('opensubsonicExtensions') }} {{ auth.serverInfo?.extensions?.join(", ") }}
        </div>
      </div>
    </div>
  </b-modal>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import Logo from './Logo.vue'
  import { useAuth } from '@/auth/service'

  export default defineComponent({
    components: {
      Logo,
    },
    props: {
      visible: { type: Boolean, required: true },
    },
    emits: ['close'],
    setup() {
      return {
        auth: useAuth()
      }
    },
    computed: {
      build: () => import.meta.env.VITE_BUILD,
      buildDate: () => import.meta.env.VITE_BUILD_DATE,
      url: () => 'https://github.com/tamland/airsonic-refix'
    },
  })
</script>
