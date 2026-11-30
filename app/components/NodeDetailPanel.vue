<script setup lang="ts">
import { ArrowLeft, ChevronDown, ChevronRight, ChevronUp, X } from '@lucide/vue'
import { categoryStyles } from '~/data/categoryStyles'
import { relationLineStyles } from '~/data/relationLineStyles'
import { edgeRelationGroup } from '~/composables/useMythologyNetwork'
import type { ResolvedColorScheme } from '~/composables/useColorScheme'
import type { DeityEdge, DeityNode, RelationGroup } from '~/types/graph'

const SHEET_FULL = 0.9
const SHEET_PEEK = 0.48
const HANDLE_H = 44
const DRAG_THRESHOLD = 68
const FLICK_VELOCITY = 0.48

const props = defineProps<{
  node: DeityNode
  edges: DeityEdge[]
  nodesById: Map<string, DeityNode>
  mobile: boolean
  scheme: ResolvedColorScheme
  focusDepth: 1 | 2
  previousNode: DeityNode | null
}>()

const emit = defineEmits<{
  select: [id: string]
  back: []
  close: []
  setDepth: [depth: 1 | 2]
}>()

type RelationBucket = 'all' | 'parents' | 'consorts' | 'siblings' | 'children' | 'cosmic'

interface RelationItem {
  edge: DeityEdge
  other: DeityNode
  roleLabel: string
  bucket: Exclude<RelationBucket, 'all'>
  lineGroup: RelationGroup
}

const activeTab = ref<RelationBucket>('all')
const scrollEl = useTemplateRef<HTMLElement>('scrollEl')

const style = computed(() => categoryStyles[props.node.category])
const accentDot = computed(() => props.scheme === 'light' ? style.value.lightBorder : style.value.color)

function formatRole(edge: DeityEdge, isOut: boolean): { roleLabel: string, bucket: Exclude<RelationBucket, 'all'> } {
  const lbl = edge.label.trim()
  if (edge.type === 'parent_of') {
    if (isOut) {
      if (lbl.includes('ancestor')) return { roleLabel: 'Descendant', bucket: 'children' }
      if (lbl.includes('empowers')) return { roleLabel: 'Empowers', bucket: 'children' }
      if (lbl.includes('foster')) return { roleLabel: 'Foster child', bucket: 'children' }
      if (lbl.includes('legal')) return { roleLabel: 'Child (legal)', bucket: 'children' }
      if (lbl.includes('mind-born')) return { roleLabel: 'Mind-born child', bucket: 'children' }
      if (lbl.includes('adoptive')) return { roleLabel: 'Adopted child', bucket: 'children' }
      if (lbl.includes('niyoga')) return { roleLabel: 'Child (niyoga)', bucket: 'children' }
      if (lbl.includes('birth')) return { roleLabel: 'Birth child', bucket: 'children' }
      if (lbl.includes('divine')) return { roleLabel: 'Divine child', bucket: 'children' }
      return { roleLabel: 'Child', bucket: 'children' }
    }
    if (lbl.includes('ancestor')) return { roleLabel: 'Ancestor', bucket: 'parents' }
    if (lbl.includes('empowers')) return { roleLabel: 'Primordial source', bucket: 'parents' }
    if (lbl.includes('mother')) {
      const qualifier = lbl.replace(/^mother of\s*/i, '').trim()
      return { roleLabel: qualifier ? `Mother ${qualifier}` : 'Mother', bucket: 'parents' }
    }
    if (lbl.includes('father')) {
      const qualifier = lbl.replace(/^father of\s*/i, '').replace(/^divine father of\s*/i, '(divine)').replace(/^fiery father of\s*/i, '(fiery)').trim()
      return { roleLabel: qualifier ? `Father ${qualifier}` : 'Father', bucket: 'parents' }
    }
    return { roleLabel: 'Parent', bucket: 'parents' }
  }

  if (edge.type === 'consort_of') {
    if (lbl === 'cosmic pair') return { roleLabel: 'Cosmic pair', bucket: 'consorts' }
    if (lbl === 'beloved') return { roleLabel: 'Beloved', bucket: 'consorts' }
    if (isOut) return { roleLabel: lbl.charAt(0).toUpperCase() + lbl.slice(1), bucket: 'consorts' }
    return { roleLabel: lbl.includes('wife') ? 'Husband' : 'Consort', bucket: 'consorts' }
  }

  if (edge.type === 'sibling_of') {
    if (lbl.includes('cousin')) return { roleLabel: 'Cousin', bucket: 'siblings' }
    if (lbl.includes('twin')) return { roleLabel: 'Twin sibling', bucket: 'siblings' }
    if (lbl.includes('swapped')) return { roleLabel: 'Swapped at birth', bucket: 'siblings' }
    if (lbl.includes('half-')) return { roleLabel: 'Half-sibling', bucket: 'siblings' }
    return { roleLabel: 'Sibling', bucket: 'siblings' }
  }

  if (edge.type === 'avatar_of') {
    return { roleLabel: isOut ? `Avatar (${lbl})` : `Avatar of (${lbl})`, bucket: 'cosmic' }
  }
  if (edge.type === 'incarnation_of') {
    return { roleLabel: isOut ? lbl : 'Previous form', bucket: 'cosmic' }
  }
  if (edge.type === 'form_of') {
    return { roleLabel: isOut ? lbl : 'Manifests from', bucket: 'cosmic' }
  }
  return { roleLabel: isOut ? lbl : 'Emanates from', bucket: 'cosmic' }
}

const bucketOrder: Record<Exclude<RelationBucket, 'all'>, number> = {
  parents: 0,
  consorts: 1,
  siblings: 2,
  children: 3,
  cosmic: 4
}

const allItems = computed<RelationItem[]>(() => {
  const list: RelationItem[] = []
  for (const edge of props.edges) {
    const isOut = edge.from === props.node.id
    const other = props.nodesById.get(isOut ? edge.to : edge.from)
    if (!other) continue
    const { roleLabel, bucket } = formatRole(edge, isOut)
    list.push({
      edge,
      other,
      roleLabel,
      bucket,
      lineGroup: edgeRelationGroup(edge, props.nodesById)
    })
  }
  return list.toSorted((a, b) =>
    bucketOrder[a.bucket] - bucketOrder[b.bucket] || a.other.name.localeCompare(b.other.name)
  )
})

const tabDefs: { id: RelationBucket, label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'parents', label: 'Parents' },
  { id: 'consorts', label: 'Spouse' },
  { id: 'siblings', label: 'Siblings' },
  { id: 'children', label: 'Children' },
  { id: 'cosmic', label: 'Forms' }
]

const bucketCounts = computed(() => {
  const res: Record<RelationBucket, number> = {
    all: allItems.value.length,
    parents: 0,
    consorts: 0,
    siblings: 0,
    children: 0,
    cosmic: 0
  }
  for (const item of allItems.value) res[item.bucket]++
  return res
})

const availableTabs = computed(() =>
  tabDefs.filter(t => t.id === 'all' || bucketCounts.value[t.id] > 0)
)

const filteredItems = computed(() =>
  activeTab.value === 'all' ? allItems.value : allItems.value.filter(i => i.bucket === activeTab.value)
)

const facts = computed(() => [
  { k: 'Domain', v: props.node.domain?.join(', ') },
  { k: 'Mount', v: props.node.mount },
  { k: 'Weapons', v: props.node.weapon?.join(', ') },
  { k: 'Source', v: props.node.source }
].filter(f => f.v))

watch(() => props.node.id, () => {
  activeTab.value = 'all'
  scrollEl.value?.scrollTo({ top: 0 })
})

function onTabKey(e: KeyboardEvent, idx: number) {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
  e.preventDefault()
  const tabs = availableTabs.value
  const next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length]
  if (next) activeTab.value = next.id
}

function lineColor(group: RelationGroup) {
  const s = relationLineStyles[group]
  return props.scheme === 'light' ? s.lightColor : s.darkColor
}

function nodeColor(n: DeityNode) {
  const s = categoryStyles[n.category]
  return props.scheme === 'light' ? s.lightBorder : s.color
}

// Mobile bottom-sheet gesture + accessible button toggle
const vh = ref(800)
const sheetState = ref<'peek' | 'full'>('peek')
const dragY = ref(0)
const dragging = ref(false)
let startY = 0
let lastY = 0
let lastT = 0
let velocity = 0

const onResize = () => { vh.value = window.innerHeight }
onMounted(() => {
  onResize()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

const peekOffset = computed(() => vh.value * (SHEET_FULL - SHEET_PEEK))
const sheetStyle = computed(() => {
  if (!props.mobile) return undefined
  const base = sheetState.value === 'full' ? 0 : peekOffset.value
  const raw = base + dragY.value
  const y = raw < 0 ? raw * 0.2 : raw
  return { transform: `translateY(${y}px)` }
})

const scrollStyle = computed(() =>
  props.mobile && sheetState.value === 'peek'
    ? { height: `${Math.max(180, vh.value * SHEET_PEEK - HANDLE_H)}px`, flex: 'none' }
    : undefined
)

function toggleSheetHeight() {
  sheetState.value = sheetState.value === 'peek' ? 'full' : 'peek'
}

function onPointerDown(e: PointerEvent) {
  if (!props.mobile || (e.target as HTMLElement).closest('button')) return
  dragging.value = true
  startY = lastY = e.clientY
  lastT = e.timeStamp
  velocity = 0
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value) return
  const dt = e.timeStamp - lastT
  if (dt > 0) velocity = (e.clientY - lastY) / dt
  lastY = e.clientY
  lastT = e.timeStamp
  dragY.value = e.clientY - startY
}

function onPointerUp() {
  if (!dragging.value) return
  dragging.value = false
  const dy = dragY.value
  dragY.value = 0
  const down = dy > DRAG_THRESHOLD || velocity > FLICK_VELOCITY
  const up = dy < -DRAG_THRESHOLD || velocity < -FLICK_VELOCITY
  if (Math.abs(dy) < 6) {
    toggleSheetHeight()
  } else if (sheetState.value === 'peek') {
    if (up) sheetState.value = 'full'
    else if (down) emit('close')
  } else if (down) {
    if (dy > peekOffset.value + DRAG_THRESHOLD) emit('close')
    else sheetState.value = 'peek'
  }
}
</script>

<template>
  <div class="panel-wrap" :class="mobile ? 'is-mobile' : 'is-desktop'">
    <aside
      class="panel"
      :class="[mobile ? 'surface' : 'surface-docked', { dragging, full: sheetState === 'full' }]"
      :style="sheetStyle"
      :aria-label="`${node.name} details`"
    >
      <div
        class="panel-bar"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <span v-if="mobile" class="handle" aria-hidden="true" />
        <div class="bar-left">
          <button
            v-if="previousNode"
            type="button"
            class="bar-btn back-btn"
            :aria-label="`Back to ${previousNode.name}`"
            @click="emit('back')"
          >
            <ArrowLeft :size="15" :stroke-width="2" aria-hidden="true" />
            <span class="back-name">{{ previousNode.name }}</span>
          </button>
          <span v-else class="bar-kicker eyebrow">Inspector</span>
        </div>

        <div class="bar-right">
          <div class="seg-track depth-seg" role="group" aria-label="Graph focus depth">
            <button
              type="button"
              class="seg-btn"
              :aria-pressed="focusDepth === 1"
              @click="emit('setDepth', 1)"
            >
              1 hop
            </button>
            <button
              type="button"
              class="seg-btn"
              :aria-pressed="focusDepth === 2"
              @click="emit('setDepth', 2)"
            >
              2 hops
            </button>
          </div>

          <button
            v-if="mobile"
            type="button"
            class="icon-btn"
            :aria-label="sheetState === 'full' ? 'Collapse details' : 'Expand details'"
            @click="toggleSheetHeight"
          >
            <ChevronDown v-if="sheetState === 'full'" :size="16" :stroke-width="2" aria-hidden="true" />
            <ChevronUp v-else :size="16" :stroke-width="2" aria-hidden="true" />
          </button>

          <button type="button" class="icon-btn" aria-label="Close details" @click="emit('close')">
            <X :size="16" :stroke-width="2" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref="scrollEl" class="scroll" :style="scrollStyle">
        <header class="head">
          <span
            class="cat-badge"
            :style="{ '--cat-tone': accentDot }"
          >
            <span class="dot" :style="{ background: accentDot }" aria-hidden="true" />
            {{ style.label }}
          </span>
          <h2>{{ node.name }}</h2>
          <p v-if="node.sanskrit" class="sanskrit" lang="sa">{{ node.sanskrit }}</p>
          <p v-if="node.epithet" class="epithet">{{ node.epithet }}</p>
        </header>

        <p class="summary">{{ node.summary }}</p>

        <dl v-if="facts.length" class="facts">
          <div v-for="f in facts" :key="f.k" class="fact">
            <dt>{{ f.k }}</dt>
            <dd>{{ f.v }}</dd>
          </div>
        </dl>

        <section class="relations">
          <div class="rel-head">
            <h3 class="eyebrow">Connections</h3>
            <span class="count tabular">{{ allItems.length }}</span>
          </div>

          <div
            v-if="availableTabs.length > 2"
            class="seg-track rel-tabs"
            role="tablist"
            aria-label="Filter connections by role"
          >
            <button
              v-for="(tab, idx) in availableTabs"
              :key="tab.id"
              type="button"
              role="tab"
              class="seg-btn"
              :aria-selected="activeTab === tab.id"
              :tabindex="activeTab === tab.id ? 0 : -1"
              @click="activeTab = tab.id"
              @keydown="onTabKey($event, idx)"
            >
              <span>{{ tab.label }}</span>
              <span class="tab-cnt tabular">{{ bucketCounts[tab.id] }}</span>
            </button>
          </div>

          <ul v-if="filteredItems.length" class="rel-list">
            <li v-for="r in filteredItems" :key="r.edge.id">
              <button type="button" class="rel" @click="emit('select', r.other.id)">
                <span class="dot sm" :style="{ background: nodeColor(r.other) }" aria-hidden="true" />
                <span class="rel-body">
                  <span class="rel-top">
                    <span class="rel-name">{{ r.other.name }}</span>
                    <span v-if="r.other.sanskrit" class="rel-deva" lang="sa">{{ r.other.sanskrit }}</span>
                  </span>
                  <span class="rel-meta">
                    <span
                      class="rel-line-dot"
                      :style="{ background: lineColor(r.lineGroup) }"
                      aria-hidden="true"
                    />
                    <span class="rel-role">{{ r.roleLabel }}</span>
                  </span>
                  <span v-if="r.edge.note" class="rel-note">{{ r.edge.note }}</span>
                </span>
                <ChevronRight class="chev" :size="16" :stroke-width="1.9" aria-hidden="true" />
              </button>
            </li>
          </ul>
          <p v-else class="rel-empty">No connections in this category.</p>
        </section>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.panel-wrap {
  z-index: 32;
}

.is-desktop {
  position: fixed;
  top: var(--topbar-h);
  right: 0;
  bottom: 0;
  width: var(--inspector-w);
}

.is-mobile {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 90dvh;
  pointer-events: none;
}

.panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  pointer-events: auto;
}

.is-desktop .panel {
  border-left: 1px solid var(--border-subtle);
}

.is-mobile .panel {
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  border-bottom: none;
  transition: transform 340ms var(--ease-drawer);
  padding-bottom: env(safe-area-inset-bottom);
}

.is-mobile .panel.dragging {
  transition: none;
}

.panel-bar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-height: 3.25rem;
  padding: 0.5rem 0.75rem 0.5rem 1.125rem;
  border-bottom: 1px solid var(--border-subtle);
  flex-shrink: 0;
  touch-action: none;
}

.is-mobile .panel-bar {
  padding-top: 1.125rem;
  cursor: grab;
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

.bar-left {
  min-width: 0;
  display: flex;
  align-items: center;
}

.bar-right {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  flex-shrink: 0;
}

.bar-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  min-height: 2.25rem;
  max-width: 10rem;
  padding: 0 0.5rem;
  margin-left: -0.5rem;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-muted);
  font-size: 0.8125rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms var(--ease-out), color 140ms var(--ease-out);
}

.back-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.depth-seg .seg-btn {
  min-height: 1.75rem;
  padding: 0 0.5rem;
  font-size: 0.6875rem;
}

.icon-btn {
  width: 2.25rem;
  height: 2.25rem;
  display: grid;
  place-items: center;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
  color: var(--text-muted);
  cursor: pointer;
  transition: background-color 140ms var(--ease-out), color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 120ms var(--ease-out);
}

.icon-btn:active {
  transform: scale(0.95);
}

.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.scroll > * {
  flex-shrink: 0;
}

.cat-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.4375rem;
  padding: 0.25rem 0.625rem;
  border-radius: var(--radius-full);
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text);
  background: color-mix(in oklab, var(--cat-tone) 15%, transparent);
  border: 1px solid color-mix(in oklab, var(--cat-tone) 34%, transparent);
  margin-bottom: 0.75rem;
}

.dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.dot.sm {
  width: 0.4375rem;
  height: 0.4375rem;
  margin-top: 0.375rem;
}

h2 {
  font-family: var(--font-display);
  font-size: 1.875rem;
  font-weight: 500;
  font-variation-settings: 'opsz' 72;
  letter-spacing: -0.025em;
  line-height: 1.1;
  margin: 0 0 0.25rem;
  color: var(--text);
}

.sanskrit {
  font-family: var(--font-deva);
  font-size: 1.0625rem;
  color: var(--accent);
  margin: 0 0 0.25rem;
}

.epithet {
  font-family: var(--font-display);
  font-style: italic;
  font-size: 0.9375rem;
  line-height: 1.35;
  padding-bottom: 0.125rem;
  color: var(--text-muted);
  margin: 0;
}

.summary {
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--text);
  margin: 0;
}

.facts {
  margin: 0;
  display: grid;
  background: var(--surface-muted);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.fact {
  display: grid;
  grid-template-columns: 5rem 1fr;
  gap: 0.75rem;
  padding: 0.625rem 0.875rem;
  font-size: 0.8125rem;
  line-height: 1.45;
}

.fact + .fact {
  border-top: 1px solid var(--border-subtle);
}

.fact dt {
  color: var(--text-faint);
  font-weight: 500;
}

.fact dd {
  margin: 0;
  color: var(--text);
}

.relations {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.rel-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.count {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 500;
  color: var(--text-muted);
  background: var(--surface-muted);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-full);
  padding: 0.0625rem 0.5rem;
}

.rel-tabs {
  display: flex;
  flex-wrap: nowrap;
  gap: 0.1875rem;
  overflow-x: auto;
  scrollbar-width: none;
  max-width: 100%;
}

.rel-tabs::-webkit-scrollbar {
  display: none;
}

.rel-tabs .seg-btn {
  flex: 0 0 auto;
  min-height: 2rem;
  padding: 0 0.5625rem;
}

.tab-cnt {
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  color: var(--text-faint);
}

.rel-list {
  list-style: none;
  margin: 0 -0.375rem;
  padding: 0;
  display: grid;
  gap: 0.125rem;
}

.rel {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 0.625rem;
  min-height: 3rem;
  padding: 0.5rem 0.5rem;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--text);
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 120ms var(--ease-out);
}

.rel:active {
  transform: scale(0.985);
}

.rel-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
}

.rel-top {
  display: flex;
  align-items: baseline;
  gap: 0.4375rem;
  min-width: 0;
}

.rel-name {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rel-deva {
  font-family: var(--font-deva);
  font-size: 0.75rem;
  color: var(--accent);
  flex-shrink: 0;
}

.rel-meta {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.rel-line-dot {
  width: 0.5rem;
  height: 0.125rem;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.rel-role {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rel-note {
  font-size: 0.75rem;
  line-height: 1.45;
  color: var(--text-faint);
  margin-top: 0.125rem;
}

.chev {
  color: var(--text-faint);
  flex-shrink: 0;
  margin-top: 0.25rem;
  transition: transform 140ms var(--ease-out), color 140ms var(--ease-out);
}

.rel-empty {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--text-faint);
}

@media (hover: hover) and (pointer: fine) {
  .bar-btn:hover {
    background: var(--surface-hover);
    color: var(--text);
  }

  .icon-btn:hover {
    background: var(--surface-hover);
    color: var(--text);
    border-color: var(--border-strong);
  }

  .rel:hover {
    background: var(--surface-hover);
    border-color: var(--border-subtle);
  }

  .rel:hover .chev {
    color: var(--accent);
    transform: translateX(2px);
  }
}

@media (max-width: 47.99rem) {
  .icon-btn {
    width: 2.75rem;
    height: 2.75rem;
  }

  h2 {
    font-size: 1.625rem;
  }
}
</style>
