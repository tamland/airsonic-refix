<template>
  <div>
    <p v-if="loading" role="status">
      {{ $t('loadingUsers') }}
    </p>
    <div v-else-if="loadFailed" class="mb-3">
      <p role="alert">
        {{ $t('loadUsersFailed') }}
      </p>
      <button type="button" class="btn btn-outline-secondary" @click="loadUsers">
        {{ $t('retryUsers') }}
      </button>
    </div>
    <div v-else-if="users.length" class="table-responsive">
      <table class="table">
        <thead>
          <tr>
            <th scope="col">
              {{ $t('username') }}
            </th>
            <th scope="col">
              {{ $t('email') }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in users" :key="user.username">
            <td>{{ user.username }}</td>
            <td>{{ user.email }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else>
      {{ $t('noUsers') }}
    </p>

    <form class="border-top pt-3" @submit.prevent="addUser">
      <h3 class="h5">
        {{ $t('addUser') }}
      </h3>
      <fieldset :disabled="saving">
        <div class="mb-3">
          <label for="new-username" class="form-label">{{ $t('username') }}</label>
          <input id="new-username" v-model.trim="username" class="form-control" required autocomplete="off">
        </div>
        <div class="mb-3">
          <label for="new-email" class="form-label">{{ $t('email') }}</label>
          <input id="new-email" v-model.trim="email" type="email" class="form-control" required autocomplete="off">
        </div>
        <div class="mb-3">
          <label for="new-password" class="form-label">{{ $t('password') }}</label>
          <input id="new-password" v-model="password" type="password" class="form-control" required autocomplete="new-password">
        </div>
        <button type="submit" class="btn btn-primary" :disabled="!username || loading">
          {{ $t(saving ? 'addingUser' : 'addUser') }}
        </button>
      </fieldset>
      <p v-if="saveFailed" class="mt-2" role="alert">
        {{ $t('addUserFailed') }}
      </p>
      <p v-else-if="saved" class="mt-2" role="status">
        {{ $t('userAdded') }}
      </p>
    </form>
  </div>
</template>

<script lang="ts">
  import { defineComponent } from 'vue'
  import type { ServerUser } from '@/shared/api'
  import { UnsupportedOperationError } from '@/shared/api'

  export default defineComponent({
    emits: ['unsupported'],
    data() {
      return {
        users: [] as ServerUser[],
        username: '',
        email: '',
        password: '',
        loading: true,
        loadFailed: false,
        saving: false,
        saveFailed: false,
        saved: false,
      }
    },
    mounted() {
      this.loadUsers()
    },
    methods: {
      async loadUsers() {
        this.loading = true
        this.loadFailed = false
        try {
          this.users = await this.$api.getUsers()
        } catch (error) {
          if (error instanceof UnsupportedOperationError) this.$emit('unsupported')
          this.loadFailed = true
        } finally {
          this.loading = false
        }
      },
      async addUser() {
        if (this.saving || this.loading || !this.username) return

        this.saving = true
        this.saveFailed = false
        this.saved = false
        try {
          await this.$api.createUser(this.username, this.email, this.password)
          this.username = ''
          this.email = ''
          this.password = ''
          this.saved = true
          await this.loadUsers()
        } catch (error) {
          if (error instanceof UnsupportedOperationError) this.$emit('unsupported')
          this.saveFailed = true
        } finally {
          this.saving = false
        }
      },
    },
  })
</script>
