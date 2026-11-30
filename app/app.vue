<script setup lang="ts">
import { Moon, PanelLeft, RotateCcw, Sun, X } from '@lucide/vue'
import { categoryStyles } from '~/data/categoryStyles'
import { RELATION_GROUP_ORDER } from '~/data/relationLineStyles'
import { edgeRelationGroup } from '~/composables/useMythologyNetwork'
import type { DeityCategory, LabelScript, RelationGroup } from '~/types/graph'

const REM = 16
const TOPBAR_INSET = 3.75 * REM
const INSPECTOR_INSET = 24.5 * REM
const SIDEBAR_INSET = 18 * REM
const MOBILE_SHEET_PEEK = 0.48

useHead({
  htmlAttrs: { lang: 'en' }
})

type Graph = ReturnType<typeof useMythologyNetwork>

const graphApi = shallowRef<Graph | null>(null)
const isMobile = useMediaQuery('(max-width: 47.99rem)')
const isCompactDesktop = useMediaQuery('(max-width: 64rem)')
const { resolved: colorScheme, toggle: toggleColorScheme } = useColorScheme()
const sidebarOpen = ref(false)
const historyStack = ref<string[]>([])

const allCategories = Object.keys(categoryStyles) as DeityCategory[]
const activeCategories = ref<Set<DeityCategory>>(new Set(allCategories))
const activeRelations = ref<Set<RelationGroup>>(new Set(RELATION_GROUP_ORDER))
const labelScript = ref<LabelScript>('sanskrit')

const categoryCounts = computed(() => {
  const res: Partial<Record<DeityCategory, number>> = {}
  for (const n of graphApi.value?.allNodes ?? []) res[n.category] = (res[n.category] ?? 0) + 1
  return res
})

const relationCounts = computed(() => {
  const res: Partial<Record<RelationGroup, number>> = {}
  const g = graphApi.value
  if (!g) return res
  for (const e of g.allEdges) {
    const grp = edgeRelationGroup(e, g.nodesById)
    res[grp] = (res[grp] ?? 0) + 1
  }
  return res
})

const activeFilterCount = computed(() => {
  const presentCats = allCategories.filter(c => (categoryCounts.value[c] ?? 0) > 0)
  const hiddenCats = presentCats.filter(c => !activeCategories.value.has(c)).length
  const hiddenRels = RELATION_GROUP_ORDER.filter(r => !activeRelations.value.has(r)).length
  return hiddenCats + hiddenRels
})

const selectedNode = computed(() => {
  const id = graphApi.value?.selectedNodeId.value
  return id ? graphApi.value?.nodeById(id) ?? null : null
})

const selectedEdges = computed(() => {
  const id = graphApi.value?.selectedNodeId.value
  return id && graphApi.value ? graphApi.value.edgesForNode(id) : []
})

const previousNode = computed(() => {
  if (historyStack.value.length < 2 || !graphApi.value) return null
  const prevId = historyStack.value[historyStack.value.length - 2]
  return prevId ? graphApi.value.nodeById(prevId) ?? null : null
})

const visibleNodeCount = computed(() => graphApi.value?.visibleNodeCount.value ?? 0)
const totalNodeCount = computed(() => graphApi.value?.allNodes.length ?? 0)
const visibleEdgeCount = computed(() => graphApi.value?.visibleEdgeCount.value ?? 0)
const totalEdgeCount = computed(() => graphApi.value?.allEdges.length ?? 0)
const focusDepth = computed(() => graphApi.value?.focusDepth.value ?? 2)

watch(() => graphApi.value?.selectedNodeId.value, (id) => {
  if (!id) {
    historyStack.value = []
    return
  }
  if (isCompactDesktop.value) sidebarOpen.value = false
  const last = historyStack.value[historyStack.value.length - 1]
  if (last !== id) historyStack.value = [...historyStack.value.slice(-14), id]
})

function onReady(g: Graph) {
  graphApi.value = g
  syncInsets()
}

function toggleCategory(cat: DeityCategory) {
  const next = new Set(activeCategories.value)
  next.has(cat) ? next.delete(cat) : next.add(cat)
  activeCategories.value = next
  graphApi.value?.filterByCategories(next)
}

function resetCategories() {
  activeCategories.value = new Set(allCategories)
  graphApi.value?.filterByCategories(activeCategories.value)
}

function toggleRelation(rel: RelationGroup) {
  const next = new Set(activeRelations.value)
  next.has(rel) ? next.delete(rel) : next.add(rel)
  activeRelations.value = next
  graphApi.value?.filterByRelations(next)
}

function resetRelations() {
  activeRelations.value = new Set(RELATION_GROUP_ORDER)
  graphApi.value?.filterByRelations(activeRelations.value)
}

function setScript(next: LabelScript) {
  labelScript.value = next
  graphApi.value?.setLabelScript(next)
}

function setDepth(next: 1 | 2) {
  graphApi.value?.setFocusDepth(next)
}

function selectNode(id: string) {
  if (isCompactDesktop.value) sidebarOpen.value = false
  syncInsets()
  graphApi.value?.focusNode(id)
}

function navigateBack() {
  if (historyStack.value.length < 2) return
  const trimmed = historyStack.value.slice(0, -1)
  const targetId = trimmed[trimmed.length - 1]
  historyStack.value = trimmed
  if (targetId) graphApi.value?.focusNode(targetId)
}

function closeDetail() {
  historyStack.value = []
  graphApi.value?.resetView()
}

function syncInsets() {
  const g = graphApi.value
  if (!g) return
  g.setFocusInsets(isMobile.value
    ? { top: TOPBAR_INSET, right: 0, left: 0, bottom: window.innerHeight * MOBILE_SHEET_PEEK }
    : {
        top: TOPBAR_INSET,
        right: INSPECTOR_INSET,
        left: sidebarOpen.value ? SIDEBAR_INSET : 0,
        bottom: 0
      })
}

watch(isMobile, (m) => {
  sidebarOpen.value = !m
  syncInsets()
}, { flush: 'post' })
watch([sidebarOpen, selectedNode], syncInsets)

function onKey(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  const inField = !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  if (inField) return

  if (e.key === 'Escape') {
    if (isMobile.value && sidebarOpen.value) sidebarOpen.value = false
    else if (graphApi.value?.selectedNodeId.value) closeDetail()
  } else if (e.key === '+' || e.key === '=') {
    e.preventDefault()
    graphApi.value?.zoomIn()
  } else if (e.key === '-') {
    e.preventDefault()
    graphApi.value?.zoomOut()
  } else if (e.key === '0') {
    e.preventDefault()
    graphApi.value?.resetView()
  } else if (e.altKey && e.key === 'ArrowLeft') {
    e.preventDefault()
    navigateBack()
  }
}

onMounted(() => {
  sidebarOpen.value = !window.matchMedia('(max-width: 47.99rem)').matches
  window.addEventListener('resize', syncInsets)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncInsets)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="app" :class="{ mobile: isMobile, 'has-detail': !!selectedNode, 'has-sidebar': sidebarOpen }">
    <a href="#graph-stage" class="skip-link">Skip to graph</a>

    <GraphCanvas class="stage" :scheme="colorScheme" @ready="onReady" />

    <header class="topbar surface-docked">
      <div class="top-left">
        <button
          type="button"
          class="chrome-btn"
          :class="{ on: sidebarOpen }"
          :aria-expanded="sidebarOpen"
          aria-controls="filter-sidebar"
          aria-label="Toggle filter sidebar"
          @click="sidebarOpen = !sidebarOpen"
        >
          <PanelLeft :size="17" :stroke-width="1.9" aria-hidden="true" />
          <span class="btn-text">Filters</span>
          <span v-if="activeFilterCount" class="filter-pill tabular">{{ activeFilterCount }}</span>
        </button>

        <div class="brand">
          <img src="/favicon.svg" alt="" class="logo" width="26" height="26">
          <div class="brand-text">
            <h1>Devajāla</h1>
            <span class="tagline" lang="sa">देवजाल</span>
          </div>
        </div>
      </div>

      <div class="search-slot">
        <SearchBar
          v-if="graphApi"
          :search="graphApi.searchHighlight"
          :scheme="colorScheme"
          @select="selectNode"
        />
      </div>

      <div class="top-right">
        <p class="stats tabular" aria-live="polite">
          <span>
            <strong>{{ visibleNodeCount }}</strong><template v-if="visibleNodeCount !== totalNodeCount">/{{ totalNodeCount }}</template> figures
          </span>
          <span>
            <strong>{{ visibleEdgeCount }}</strong><template v-if="visibleEdgeCount !== totalEdgeCount">/{{ totalEdgeCount }}</template> relations
          </span>
        </p>

        <button
          type="button"
          class="chrome-btn icon-only"
          :aria-label="colorScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          :title="colorScheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="toggleColorScheme"
        >
          <Sun v-if="colorScheme === 'dark'" :size="17" :stroke-width="1.9" aria-hidden="true" />
          <Moon v-else :size="17" :stroke-width="1.9" aria-hidden="true" />
        </button>
      </div>
    </header>

    <Transition name="fade">
      <div v-if="isMobile && sidebarOpen" class="scrim" @click="sidebarOpen = false" />
    </Transition>

    <Transition :name="isMobile ? 'sheet' : 'panel-left'">
      <aside
        v-if="sidebarOpen"
        id="filter-sidebar"
        class="sidebar"
        :class="isMobile ? 'surface' : 'surface-docked'"
        aria-label="Legend and filters"
      >
        <div v-if="isMobile" class="sheet-head">
          <span class="handle" aria-hidden="true" />
          <span class="eyebrow">Filters & Legend</span>
          <button type="button" class="sheet-close" aria-label="Close filters" @click="sidebarOpen = false">
            <X :size="16" :stroke-width="2" aria-hidden="true" />
          </button>
        </div>

        <div class="sidebar-scroll">
          <LegendFilter
            v-if="graphApi"
            :active-categories="activeCategories"
            :category-counts="categoryCounts"
            :active-relations="activeRelations"
            :relation-counts="relationCounts"
            :label-script="labelScript"
            :scheme="colorScheme"
            @toggle-category="toggleCategory"
            @reset-categories="resetCategories"
            @toggle-relation="toggleRelation"
            @reset-relations="resetRelations"
            @set-script="setScript"
          />

          <section class="about">
            <h2 class="eyebrow">About</h2>
            <p>Genealogy atlas of Hindu mythology spanning Brahman, the Trimurti, the Great Goddess, Devas, sages, Vishnu’s avatars, and the Solar and Lunar dynasties.</p>
            <p class="hint">{{ isMobile ? 'Tap a figure to trace its lineage. Pinch to zoom, drag to pan.' : 'Click a figure to inspect its family. Drag to move, scroll to zoom, press / to search, 0 to fit.' }}</p>
          </section>
        </div>
      </aside>
    </Transition>

    <Transition name="fade">
      <button v-if="selectedNode && !isMobile" type="button" class="reset-view surface" @click="closeDetail">
        <RotateCcw :size="14" :stroke-width="2" aria-hidden="true" />
        <span>Show full graph</span>
      </button>
    </Transition>

    <Transition name="fade">
      <ZoomControls
        v-if="graphApi && !(isMobile && selectedNode)"
        class="zoom"
        @zoom-in="graphApi.zoomIn"
        @zoom-out="graphApi.zoomOut"
        @fit="closeDetail"
      />
    </Transition>

    <Transition :name="isMobile ? 'sheet' : 'panel-right'">
      <NodeDetailPanel
        v-if="selectedNode && graphApi"
        :node="selectedNode"
        :edges="selectedEdges"
        :nodes-by-id="graphApi.nodesById"
        :mobile="isMobile"
        :scheme="colorScheme"
        :focus-depth="focusDepth"
        :previous-node="previousNode"
        @select="selectNode"
        @back="navigateBack"
        @close="closeDetail"
        @set-depth="setDepth"
      />
    </Transition>
  </div>
</template>

<style scoped>
.app {
  position: relative;
  height: 100dvh;
  overflow: hidden;
}

.stage {
  position: absolute;
  inset: 0;
}

/* Full-width edge-to-edge docked topbar (Design §7) */
.topbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
  height: var(--topbar-h);
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0 1rem;
  border-radius: 0;
  border-bottom: 1px solid var(--border-subtle);
}

.top-left,
.top-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.logo {
  width: 1.625rem;
  height: 1.625rem;
  border-radius: var(--radius-xs);
  outline: 1px solid light-dark(rgb(0 0 0 / 0.08), rgb(255 255 255 / 0.1));
  outline-offset: -1px;
}

.brand-text {
  display: flex;
  align-items: baseline;
  gap: 0.4375rem;
}

h1 {
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  font-variation-settings: 'opsz' 72;
  letter-spacing: -0.02em;
  line-height: 1;
  margin: 0;
  color: var(--text);
}

.tagline {
  font-family: var(--font-deva);
  font-size: 0.875rem;
  color: var(--accent);
}

.search-slot {
  flex: 1;
  max-width: 28rem;
  margin: 0 auto;
}

.stats {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  margin: 0;
  font-size: 0.75rem;
  color: var(--text-faint);
  white-space: nowrap;
}

.stats strong {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text);
}

.chrome-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4375rem;
  height: 2.375rem;
  padding: 0 0.75rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: transparent;
  color: var(--text-muted);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 120ms var(--ease-out);
}

.chrome-btn.icon-only {
  width: 2.375rem;
  padding: 0;
}

.chrome-btn:active {
  transform: scale(0.97);
}

.chrome-btn.on {
  color: var(--accent);
  background: var(--accent-soft);
  border-color: var(--accent-border);
}

.filter-pill {
  min-width: 1.125rem;
  height: 1.125rem;
  padding: 0 0.3125rem;
  border-radius: var(--radius-full);
  background: var(--accent);
  color: var(--accent-fg);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  display: grid;
  place-items: center;
}

/* Docked left sidebar */
.sidebar {
  position: fixed;
  z-index: 30;
  top: var(--topbar-h);
  left: 0;
  bottom: 0;
  width: var(--sidebar-w);
  border-right: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sidebar-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1.125rem 0.75rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.about {
  padding: 1rem 0.5rem 0;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.about p {
  font-size: 0.75rem;
  line-height: 1.55;
  color: var(--text-muted);
  margin: 0;
}

.about .hint {
  color: var(--text-faint);
}

/* Canvas HUD */
.reset-view {
  position: fixed;
  z-index: 22;
  bottom: 1rem;
  left: 50%;
  transform: translateX(calc(-50% - 12.25rem));
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  height: 2.375rem;
  padding: 0 1rem;
  border-radius: var(--radius-full);
  color: var(--text);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 260ms var(--ease-out), opacity 180ms ease;
}

.has-sidebar .reset-view {
  transform: translateX(calc(-50% - 3.25rem));
}

.reset-view:active {
  transform: translateX(calc(-50% - 12.25rem)) scale(0.97);
}

.has-sidebar .reset-view:active {
  transform: translateX(calc(-50% - 3.25rem)) scale(0.97);
}

.zoom {
  position: fixed;
  z-index: 22;
  right: 1rem;
  bottom: 1rem;
  transition: transform 260ms var(--ease-out), opacity 180ms ease;
}

.has-detail:not(.mobile) .zoom {
  transform: translateX(calc(-1 * var(--inspector-w)));
}

.scrim {
  position: fixed;
  inset: 0;
  z-index: 29;
  background: var(--scrim);
}

.sheet-head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.125rem 0.75rem 0.75rem 1.25rem;
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
}

.handle {
  position: absolute;
  top: 0.4375rem;
  left: 50%;
  width: 2.25rem;
  height: 0.25rem;
  transform: translateX(-50%);
  border-radius: var(--radius-full);
  background: var(--border-strong);
}

.sheet-close {
  width: 2.75rem;
  height: 2.75rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
  color: var(--text-muted);
  cursor: pointer;
}

@media (hover: hover) and (pointer: fine) {
  .chrome-btn:hover {
    color: var(--text);
    background: var(--surface-hover);
    border-color: var(--border-strong);
  }

  .chrome-btn.on:hover {
    color: var(--accent);
    background: var(--accent-soft);
    border-color: var(--accent-border);
  }

  .reset-view:hover {
    color: var(--accent);
    border-color: var(--accent-border);
  }
}

@media (max-width: 70rem) {
  .stats {
    display: none;
  }
}

@media (max-width: 47.99rem) {
  .topbar {
    height: calc(3.75rem + env(safe-area-inset-top));
    padding: env(safe-area-inset-top) 0.5rem 0;
    gap: 0.5rem;
  }

  .brand-text,
  .btn-text {
    display: none;
  }

  .top-left,
  .top-right {
    gap: 0.375rem;
  }

  .chrome-btn,
  .chrome-btn.icon-only {
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
  }

  .filter-pill {
    position: absolute;
    top: -0.25rem;
    right: -0.25rem;
  }

  .search-slot {
    max-width: none;
  }

  .sidebar {
    top: auto;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    max-height: 82dvh;
    border-right: none;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    border-bottom: none;
    padding-bottom: env(safe-area-inset-bottom);
  }

  .sidebar-scroll {
    padding: 1rem 1rem 1.5rem;
  }

  .zoom {
    right: 0.75rem;
    bottom: max(0.75rem, env(safe-area-inset-bottom));
  }
}

/* Transitions (exit < enter, transform + opacity only) */
.fade-enter-active {
  transition: opacity 200ms var(--ease-out);
}
.fade-leave-active {
  transition: opacity 140ms var(--ease-out);
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.panel-left-enter-active,
.panel-right-enter-active {
  transition: transform 240ms var(--ease-out), opacity 200ms var(--ease-out);
}
.panel-left-leave-active,
.panel-right-leave-active {
  transition: transform 170ms var(--ease-out), opacity 140ms var(--ease-out);
}
.panel-left-enter-from,
.panel-left-leave-to {
  transform: translateX(-100%);
  opacity: 0;
}
.panel-right-enter-from,
.panel-right-leave-to {
  transform: translateX(100%);
  opacity: 0;
}

.sheet-enter-active {
  transition: transform 300ms var(--ease-drawer);
}
.sheet-leave-active {
  transition: transform 200ms var(--ease-out);
}
.sheet-enter-from,
.sheet-leave-to {
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .panel-left-enter-from,
  .panel-left-leave-to,
  .panel-right-enter-from,
  .panel-right-leave-to,
  .sheet-enter-from,
  .sheet-leave-to {
    transform: none;
    opacity: 0;
  }
}
</style>
