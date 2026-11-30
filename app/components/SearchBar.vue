<script setup lang="ts">
import { Search, X } from '@lucide/vue'
import { categoryStyles } from '~/data/categoryStyles'
import type { ResolvedColorScheme } from '~/composables/useColorScheme'
import type { DeityNode } from '~/types/graph'

const props = defineProps<{
  search: (q: string) => DeityNode[]
  scheme: ResolvedColorScheme
}>()
const emit = defineEmits<{ select: [id: string] }>()

const query = ref('')
const results = ref<DeityNode[]>([])
const open = ref(false)
const active = ref(0)
const inputEl = useTemplateRef<HTMLInputElement>('inputEl')
const listEl = useTemplateRef<HTMLUListElement>('listEl')

watch(query, (q) => {
  results.value = props.search(q)
  active.value = 0
  open.value = q.trim().length > 0
})

watch(active, (idx) => {
  const item = listEl.value?.children[idx] as HTMLElement | undefined
  item?.scrollIntoView({ block: 'nearest' })
})

function pick(n: DeityNode) {
  emit('select', n.id)
  query.value = ''
  open.value = false
  inputEl.value?.blur()
}

function clear() {
  query.value = ''
  open.value = false
  inputEl.value?.focus()
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    query.value = ''
    open.value = false
    inputEl.value?.blur()
    return
  }
  if (!open.value || !results.value.length) return
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const n = results.value.length
    active.value = (active.value + (e.key === 'ArrowDown' ? 1 : -1) + n) % n
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const hit = results.value[active.value]
    if (hit) pick(hit)
  }
}

function onGlobalKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  if (e.key === '/' && !(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) {
    e.preventDefault()
    inputEl.value?.focus()
  }
}

function swatchColor(n: DeityNode) {
  const s = categoryStyles[n.category]
  return props.scheme === 'light' ? s.lightBorder : s.color
}

onMounted(() => window.addEventListener('keydown', onGlobalKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey))
</script>

<template>
  <div class="search" role="combobox" :aria-expanded="open" aria-haspopup="listbox" aria-owns="search-results">
    <Search class="lead-icon" :size="16" :stroke-width="1.9" aria-hidden="true" />
    <label for="search-input" class="sr-only">Search mythological figures</label>
    <input
      id="search-input"
      ref="inputEl"
      v-model="query"
      :class="{ 'has-value': query.length > 0 }"
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      spellcheck="false"
      placeholder="Search Shiva, Arjuna..."
      aria-autocomplete="list"
      aria-controls="search-results"
      :aria-activedescendant="open && results.length ? `sr-${results[active]?.id}` : undefined"
      @focus="open = query.trim().length > 0"
      @blur="open = false"
      @keydown="onKey"
    >
    <button
      v-if="query.length"
      type="button"
      class="clear-btn"
      aria-label="Clear search"
      @pointerdown.prevent="clear"
    >
      <X :size="14" :stroke-width="2" aria-hidden="true" />
    </button>
    <kbd v-else class="kbd" aria-hidden="true">/</kbd>

    <Transition name="pop">
      <div v-if="open" class="results surface">
        <ul v-if="results.length" id="search-results" ref="listEl" role="listbox">
          <li
            v-for="(n, i) in results"
            :id="`sr-${n.id}`"
            :key="n.id"
            role="option"
            :aria-selected="i === active"
            :class="{ active: i === active }"
            @pointerdown.prevent="pick(n)"
            @pointerenter="active = i"
          >
            <span class="dot" :style="{ background: swatchColor(n) }" aria-hidden="true" />
            <span class="text">
              <span class="name-row">
                <span class="name">{{ n.name }}</span>
                <span v-if="n.sanskrit" class="deva" lang="sa">{{ n.sanskrit }}</span>
              </span>
              <span class="epithet">{{ n.epithet || categoryStyles[n.category].label }}</span>
            </span>
            <span class="cat-tag">{{ categoryStyles[n.category].shortLabel }}</span>
          </li>
        </ul>
        <div v-else class="empty">
          <p class="empty-title">No figure matches "{{ query.trim() }}"</p>
          <p class="empty-hint">Try a Sanskrit or English name, epithet, or domain.</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.search {
  position: relative;
  width: 100%;
}

.lead-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-faint);
  pointer-events: none;
}

input {
  width: 100%;
  height: 2.375rem;
  padding: 0 2.5rem 0 2.375rem;
  background: var(--surface-muted);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text);
  font-size: 0.875rem;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
  transition: border-color 150ms var(--ease-out), background-color 150ms var(--ease-out), box-shadow 150ms var(--ease-out);
}

input::-webkit-search-cancel-button {
  display: none;
}

input::placeholder {
  color: var(--text-faint);
}

input:focus {
  background: var(--surface-elevated);
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.kbd {
  position: absolute;
  right: 0.625rem;
  top: 50%;
  transform: translateY(-50%);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  color: var(--text-faint);
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-xs);
  padding: 0.0625rem 0.375rem;
  line-height: 1.25rem;
  pointer-events: none;
}

input:focus ~ .kbd {
  opacity: 0;
}

.clear-btn {
  position: absolute;
  right: 0.25rem;
  top: 50%;
  transform: translateY(-50%);
  width: 2rem;
  height: 2rem;
  display: grid;
  place-items: center;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition: background-color 150ms var(--ease-out), color 150ms var(--ease-out);
}

.results {
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 0;
  right: 0;
  padding: 0.25rem;
  border-radius: var(--radius-md);
  background: var(--surface-elevated);
  max-height: min(24rem, 62dvh);
  overflow-y: auto;
  z-index: 60;
  transform-origin: top center;
}

.results ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.125rem;
}

.results li {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 2.875rem;
  padding: 0.4375rem 0.625rem;
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  cursor: pointer;
  transition: background-color 120ms var(--ease-out), border-color 120ms var(--ease-out);
}

.results li.active {
  background: var(--surface-hover);
  border-color: var(--border-subtle);
}

.dot {
  width: 0.5625rem;
  height: 0.5625rem;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.0625rem;
}

.name-row {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
}

.name {
  font-weight: 500;
  font-size: 0.875rem;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.deva {
  font-family: var(--font-deva);
  font-weight: 400;
  color: var(--accent);
  font-size: 0.8125rem;
  flex-shrink: 0;
}

.epithet {
  font-size: 0.75rem;
  color: var(--text-faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cat-tag {
  font-size: 0.6875rem;
  font-weight: 500;
  color: var(--text-muted);
  background: var(--surface-muted);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-full);
  padding: 0.125rem 0.5rem;
  flex-shrink: 0;
}

.empty {
  padding: 0.875rem 0.75rem;
}

.empty-title {
  margin: 0 0 0.25rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text);
}

.empty-hint {
  margin: 0;
  font-size: 0.75rem;
  color: var(--text-faint);
}

.pop-enter-active {
  transition: opacity 160ms var(--ease-out), transform 160ms var(--ease-out);
}

.pop-leave-active {
  transition: opacity 110ms var(--ease-out), transform 110ms var(--ease-out);
}

.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-0.25rem) scale(0.98);
}

@media (hover: hover) and (pointer: fine) {
  .clear-btn:hover {
    background: var(--surface-hover);
    color: var(--text);
  }
}

@media (max-width: 47.99rem) {
  input {
    height: 2.75rem;
    padding-right: 0.75rem;
    font-size: 0.9375rem;
  }

  input.has-value {
    padding-right: 2.75rem;
  }

  .kbd {
    display: none;
  }

  .clear-btn {
    width: 2.5rem;
    height: 2.5rem;
  }
}
</style>
