<template>
  <div class="d-flex align-items-center mb-2">
    <SearchForm class="top-nav-search flex-grow-1 flex-md-grow-0 me-2" />

    <button :aria-label="$t('openMenu')" class="btn navbar-toggler text-white d-md-none me-2" @click="store.showMenu">
      <Icon icon="nav" />
    </button>

    <div class="d-none d-md-block ms-auto">
      <span v-if="store.isScanning" class="spinner-border me-2" :title="$t('scanning')" />
    </div>

    <template v-if="store.username">
      <Dropdown variant="link" align="end" no-caret toggle-class="px-0">
        <template #button-content>
          <Avatar :src="avatarUrl" role="img" :aria-label="store.username">
            <Icon icon="person" />
          </Avatar>
        </template>
        <div class="px-3 py-1">
          {{ email || store.username }}
        </div>
        <hr class="dropdown-divider">
        <DropdownItem @click="logout">
          {{ $t('logOut') }}
        </DropdownItem>
      </Dropdown>
    </template>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import SearchForm from '@/library/search/SearchForm.vue'
  import { useMainStore } from '@/shared/store'
  import { useAuth } from '@/auth/service'

  export default defineComponent({
    components: {
      SearchForm,
    },
    setup() {
      return {
        store: useMainStore(),
        auth: useAuth(),
      }
    },
    data() {
      return { email: '' }
    },
    computed: {
      avatarUrl() {
        return this.store.username ? this.$api.getAvatarUrl(this.store.username) : undefined
      },
    },
    watch: {
      'store.username': {
        immediate: true,
        async handler(username: string | null) {
          this.email = ''
          this.store.isAdmin = false
          this.store.userManagementUnsupported = false
          if (username) {
            const user = await this.$api.getUser(username).catch(() => undefined)
            if (username === this.store.username) {
              this.email = user?.email || ''
              this.store.isAdmin = user?.adminRole === true
            }
          }
        },
      },
    },
    methods: {
      async logout() {
        await this.auth.logout()
        this.$router.go(0)
      }
    }
  })
</script>
<style scoped>
  .top-nav-search {
    width: 330px;
    min-width: 0;
    margin-inline-start: var(--discover-inline-padding, 0px);
  }
</style>
