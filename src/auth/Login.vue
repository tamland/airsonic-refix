<template>
  <div class="login-panel">
    <div v-if="!displayForm" class="text-center">
      <span class="spinner-border" />
    </div>
    <div v-else class="card login-card">
      <fieldset :disabled="busy">
        <div class="card-body">
          <form @submit.prevent="login">
            <div class="d-flex mb-4">
              <Logo class="mx-auto" />
            </div>
            <div v-if="!config.serverUrl" class="mb-3">
              <label class="form-label">{{ $t('server') }}</label>
              <input v-model="server" name="server" type="text"
                     class="form-control" :class="{'is-invalid': hasError}">
            </div>
            <div class="mb-3">
              <label class="form-label">{{ $t('username') }}</label>
              <input v-model="username" name="username" type="text"
                     class="form-control" :class="{'is-invalid': hasError}">
            </div>
            <div class="mb-3">
              <label for="login-password" class="form-label">{{ $t('password') }}</label>
              <div class="password-field position-relative">
                <input id="login-password" v-model="password" name="password"
                       :type="passwordVisible ? 'text' : 'password'" autocomplete="current-password"
                       class="form-control" :class="{'is-invalid': hasError}">
                <button type="button" class="btn password-toggle" aria-controls="login-password"
                        :aria-label="$t('showPassword')" :aria-pressed="passwordVisible"
                        @click="passwordVisible = !passwordVisible">
                  <Icon :icon="passwordVisible ? 'eye-slash' : 'eye'" />
                </button>
              </div>
            </div>
            <div v-if="error != null" class="alert alert-danger">
              {{ $t('loginFailed', { detail: error.message }) }}
            </div>
            <button type="submit" class="btn btn-primary w-100">
              <span v-show="busy" class="spinner-border spinner-border-sm" /> {{ $t('logIn') }}
            </button>
          </form>
        </div>
      </fieldset>
      <LanguageSelect class="login-language" />
    </div>
  </div>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { config } from '@/shared/config'
  import Logo from '@/app/Logo.vue'
  import Icon from '@/shared/components/Icon.vue'
  import LanguageSelect from '@/shared/components/LanguageSelect.vue'
  import { useMainStore } from '@/shared/store'
  import { useAuth } from '@/auth/service'

  export default defineComponent({
    components: {
      Icon,
      Logo,
      LanguageSelect,
    },
    props: {
      returnTo: { type: String, required: true },
    },
    setup() {
      return {
        store: useMainStore(),
        auth: useAuth(),
      }
    },
    data() {
      return {
        server: '',
        username: '',
        password: '',
        passwordVisible: false,
        busy: false,
        error: null,
        displayForm: false,
      }
    },
    computed: {
      hasError(): boolean {
        return this.error !== null
      },
      config: () => config
    },
    async created() {
      this.server = this.auth.server
      this.username = this.auth.username
      const success = await this.auth.autoLogin()
      if (success) {
        this.store.setLoginSuccess(this.username, this.server)
        await this.$router.replace(this.returnTo)
      } else {
        this.displayForm = true
      }
    },
    methods: {
      login() {
        if (this.busy) return
        this.error = null
        this.busy = true
        this.server = this.server.trim()
        if (!this.server.startsWith('http://') && !this.server.startsWith('https://')) {
          this.server = `https://${this.server}`
        }
        this.auth.loginWithPassword(this.server, this.username, this.password)
          .then(() => {
            this.store.setLoginSuccess(this.username, this.server)
            this.$router.replace(this.returnTo)
          })
          .catch(err => {
            this.error = err
          })
          .finally(() => {
            this.busy = false
          })
      }
    }
  })
</script>
<style scoped>
  .login-panel {
    width: min(100%, 27rem);
  }

  .login-card {
    --bs-card-spacer-x: clamp(1rem, 5vw, 2rem);
    --bs-card-spacer-y: clamp(1rem, 5vw, 2rem);
    border: 1px solid rgba(218, 227, 255, .2);
    border-radius: 1.5rem;
    background: linear-gradient(145deg, rgba(224, 232, 255, .13), rgba(184, 199, 238, .055));
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .09), 0 18px 48px rgba(4, 9, 24, .3);
    -webkit-backdrop-filter: blur(18px) saturate(135%);
    backdrop-filter: blur(18px) saturate(135%);
  }

  .login-language :deep(.language-select) {
    border-radius: .85rem;
    background-color: rgba(224, 232, 255, .09);
  }

  .form-control {
    --login-input-background: color-mix(in srgb, var(--app-background-surface) 88%, #e0e8ff);
    border-radius: .85rem;
    background-color: var(--login-input-background);
  }

  .form-control:is(:autofill, :-webkit-autofill) {
    box-shadow: inset 0 0 0 100px var(--login-input-background);
    -webkit-text-fill-color: var(--app-text);
    caret-color: var(--app-text);
  }

  .form-control:not(.is-invalid) {
    border-color: rgba(218, 227, 255, .17);
  }

  .form-control:not(.is-invalid):focus {
    border-color: var(--app-accent-soft);
  }

  .form-control:not(.is-invalid):focus:not(:autofill, :-webkit-autofill) {
    box-shadow: 0 0 0 .2rem rgba(var(--app-accent-rgb), .2);
  }

  .form-control:focus:is(:autofill, :-webkit-autofill) {
    box-shadow: inset 0 0 0 100px var(--login-input-background), 0 0 0 .2rem rgba(var(--app-accent-rgb), .2);
  }

  .password-field .form-control {
    padding-inline-end: 2.75rem;
  }

  .password-field .is-invalid {
    padding-inline-end: 4.25rem;
    background-position: right 2.75rem center;
  }

  .password-field input::-ms-reveal {
    display: none;
  }

  .password-toggle {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 2.75rem;
    display: grid;
    place-items: center;
    border-radius: .85rem;
  }

  .password-toggle .icon {
    fill: #fff;
  }

  .form-control,
  .btn-primary {
    min-height: 2.75rem;
  }

  .btn-primary {
    border-radius: 999px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, .16);
  }

  .login-language {
    margin: 0 var(--bs-card-spacer-x) var(--bs-card-spacer-x);
    padding-top: 1rem;
    border-top: 1px solid rgba(218, 227, 255, .17);
  }

  .login-language :deep(option) {
    background-color: var(--app-background-surface);
  }
</style>
