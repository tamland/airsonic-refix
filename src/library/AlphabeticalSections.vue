<template>
  <slot v-if="ungrouped || items.length <= 20" :items="items" />
  <div v-else class="alphabetical-sections">
    <nav class="alphabet-index" :aria-label="label">
      <button
        v-for="letter in alphabet"
        :key="letter"
        type="button"
        :disabled="!hasMore && !groups.has(letter)"
        :aria-label="$t('jumpToLetter', { letter })"
        @click="jumpToLetter(letter)"
      >
        {{ letter }}
      </button>
    </nav>
    <div ref="sections" class="alphabet-sections">
      <section v-for="[letter, group] in groups" :key="letter" class="alphabet-letter-section mb-4">
        <h2 :data-letter="letter" class="h3 mb-3" tabindex="-1">
          {{ letter }}
        </h2>
        <slot :items="group" />
      </section>
      <p class="visually-hidden" role="status">
        {{ jumpStatus }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts" generic="Item extends { name: string }">
  import { computed, nextTick, onDeactivated, ref } from 'vue'

  const props = defineProps<{
    items: readonly Item[]
    ungrouped?: boolean
    label: string
    itemName: string
    hasMore?: boolean
    loadMore?(): Promise<void> | undefined
  }>()

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
  const sections = ref<HTMLElement>()
  const jumpStatus = ref('')
  let jumpRequest = 0

  const groups = computed(() => {
    const byLetter = new Map<string, Item[]>()
    for (const item of props.items) {
      const initial = item.name.trimStart().normalize('NFD').charAt(0).toUpperCase()
      const letter = alphabet.includes(initial) ? initial : '#'
      const group = byLetter.get(letter)
      if (group) group.push(item)
      else byLetter.set(letter, [item])
    }
    return new Map(['#', ...alphabet].filter(letter => byLetter.has(letter)).map(letter => [letter, byLetter.get(letter)!]))
  })

  onDeactivated(() => {
    jumpRequest++
    jumpStatus.value = ''
  })

  async function jumpToLetter(letter: string) {
    const request = ++jumpRequest
    jumpStatus.value = groups.value.has(letter) ? '' : `Looking for ${props.itemName} starting with ${letter}.`

    try {
      while (props.hasMore && props.loadMore && !groups.value.has(letter)) {
        if (request !== jumpRequest) return
        await props.loadMore()
        await nextTick()
      }
    } catch (error) {
      if (request === jumpRequest) jumpStatus.value = `Could not load ${props.itemName} starting with ${letter}.`
      throw error
    }

    await nextTick()
    if (request !== jumpRequest) return

    const heading = sections.value?.querySelector<HTMLElement>(`[data-letter="${letter}"]`)
    if (heading) {
      jumpStatus.value = ''
      heading.focus({ preventScroll: true })
      heading.scrollIntoView({ block: 'start' })
    } else {
      jumpStatus.value = `No ${props.itemName} start with ${letter}.`
    }
  }
</script>
<style scoped>
  .alphabetical-sections {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: .75rem;
  }
  .alphabet-sections { grid-area: 1 / 1; }
  .alphabet-letter-section h2 { scroll-margin-top: 1rem; }
  .alphabet-index {
    --alphabet-index-top: 8px;
    position: sticky;
    top: var(--alphabet-index-top);
    z-index: 4;
    grid-area: 1 / 2;
    align-self: start;
    display: flex;
    flex-direction: column;
    width: 2rem;
    height: calc(100dvh - var(--alphabet-index-top) - var(--player-clearance, 92px));
    overflow-y: auto;
    scrollbar-width: thin;
    border: 1px solid var(--bs-border-color);
    border-radius: .75rem;
    background: var(--app-background);
  }
  .alphabet-index button {
    flex: 1 0 0;
    min-height: 1rem;
    padding: 0;
    border: 0;
    color: var(--bs-body-color);
    background: transparent;
    font: inherit;
    font-size: .875rem;
    font-weight: 600;
    line-height: 1;
  }
  .alphabet-index button:enabled:hover,
  .alphabet-index button:focus-visible {
    color: #fff;
    background: var(--app-accent-dark);
    outline-offset: -2px;
  }
  .alphabet-index button:disabled { opacity: .4; }
</style>
