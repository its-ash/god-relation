<script setup lang="ts">
import type { ResolvedColorScheme } from '~/composables/useColorScheme'

const props = defineProps<{ scheme: ResolvedColorScheme }>()
const emit = defineEmits<{ ready: [ret: ReturnType<typeof useMythologyNetwork>] }>()

const canvasEl = useTemplateRef<HTMLElement>('canvasEl')
const graph = useMythologyNetwork()

watch(() => props.scheme, next => graph.setScheme(next))

onMounted(() => {
  if (canvasEl.value) {
    graph.init(canvasEl.value, props.scheme)
    emit('ready', graph)
  }
})

onBeforeUnmount(() => {
  graph.destroy()
})

defineExpose({ graph })
</script>

<template>
  <main id="graph-stage" class="canvas-wrap" aria-label="Hindu mythology genealogy graph">
    <div ref="canvasEl" class="canvas" tabindex="0" aria-label="Interactive mythology network canvas" />
    <Transition name="status">
      <div
        v-if="graph.stabilizing.value"
        class="status-pill surface"
        role="status"
        aria-live="polite"
      >
        <div class="status-row">
          <span class="status-label">Arranging pantheon</span>
          <span class="status-pct tabular">{{ graph.stabilizationProgress.value }}%</span>
        </div>
        <div class="progress-track" aria-hidden="true">
          <div class="progress-fill" :style="{ transform: `scaleX(${graph.stabilizationProgress.value / 100})` }" />
        </div>
      </div>
    </Transition>
  </main>
</template>

<style scoped>
.canvas-wrap {
  position: relative;
  width: 100%;
  height: 100%;
}

.canvas {
  width: 100%;
  height: 100%;
  touch-action: none;
  outline: none;
}

.canvas:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.status-pill {
  position: absolute;
  left: 50%;
  bottom: 1.5rem;
  transform: translateX(-50%);
  z-index: 25;
  min-width: 15.5rem;
  padding: 0.75rem 1rem;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  pointer-events: none;
}

.status-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}

.status-label {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text);
}

.status-pct {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--accent);
}

.progress-track {
  width: 100%;
  height: 0.25rem;
  border-radius: var(--radius-full);
  background: var(--surface-muted);
  overflow: hidden;
}

.progress-fill {
  width: 100%;
  height: 100%;
  background: var(--accent);
  transform-origin: left center;
  transition: transform 140ms var(--ease-out);
}

.status-enter-active,
.status-leave-active {
  transition: opacity 220ms var(--ease-out), transform 220ms var(--ease-out);
}

.status-enter-from,
.status-leave-to {
  opacity: 0;
  transform: translate(-50%, 0.5rem);
}
</style>
