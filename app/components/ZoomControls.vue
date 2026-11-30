<script setup lang="ts">
import { Maximize2, Minus, Plus } from '@lucide/vue'

defineEmits<{ 'zoom-in': []; 'zoom-out': []; 'fit': [] }>()
</script>

<template>
  <div class="zoom-controls surface" role="group" aria-label="Canvas zoom controls">
    <button type="button" aria-label="Zoom in (+)" title="Zoom in (+)" @click="$emit('zoom-in')">
      <Plus :size="16" :stroke-width="2" aria-hidden="true" />
    </button>
    <button type="button" aria-label="Zoom out (-)" title="Zoom out (-)" @click="$emit('zoom-out')">
      <Minus :size="16" :stroke-width="2" aria-hidden="true" />
    </button>
    <span class="divider" aria-hidden="true" />
    <button type="button" aria-label="Fit entire graph (0)" title="Fit entire graph (0)" @click="$emit('fit')">
      <Maximize2 :size="15" :stroke-width="2" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.zoom-controls {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: var(--radius-md);
}

button {
  width: 2.25rem;
  height: 2.25rem;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  display: grid;
  place-items: center;
  transition: color 140ms var(--ease-out), background-color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 120ms var(--ease-out);
}

button:active {
  transform: scale(0.94);
}

.divider {
  height: 1px;
  margin: 0.125rem 0.25rem;
  background: var(--border-subtle);
}

@media (hover: hover) and (pointer: fine) {
  button:hover {
    color: var(--text);
    background: var(--surface-hover);
    border-color: var(--border-subtle);
  }
}

@media (max-width: 47.99rem) {
  button {
    width: 2.75rem;
    height: 2.75rem;
  }
}
</style>
