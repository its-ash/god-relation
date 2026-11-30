import { DataSet } from 'vis-data'
import { Network } from 'vis-network'
import type { Options, Node as VisNode, Edge as VisEdge } from 'vis-network'
import { mythologyGraph } from '~/data/mythology'
import { categoryStyles } from '~/data/categoryStyles'
import type { DeityCategory, DeityEdge, DeityNode, LabelScript, RelationGroup } from '~/types/graph'
import type { ResolvedColorScheme } from '~/composables/useColorScheme'
import { graphThemes } from '~/data/graphThemes'
import type { GraphTheme } from '~/data/graphThemes'
import { RELATION_GROUP_ORDER, relationLineStyles } from '~/data/relationLineStyles'

const FEMALE_PARENT_IDS = new Set(['adishakti'])
const COSMIC_TYPES = new Set(['avatar_of', 'form_of', 'emanates_from', 'incarnation_of'])

export function edgeRelationGroup(e: DeityEdge, nodesById: Map<string, DeityNode>): RelationGroup {
  if (e.type === 'consort_of') return 'consort'
  if (COSMIC_TYPES.has(e.type)) return 'cosmic'
  if (e.type === 'parent_of') {
    const label = e.label.toLowerCase()
    if (label.includes('mother')) return 'mother'
    if (label.includes('father')) return 'father'
    const parent = nodesById.get(e.from)
    return parent?.category === 'devi' || FEMALE_PARENT_IDS.has(e.from) ? 'mother' : 'father'
  }
  if (e.type === 'sibling_of') {
    const label = e.label.toLowerCase()
    if (label.includes('sister')) return 'sister'
    return 'brother'
  }
  return 'cosmic'
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.substring(0, 2), 16)
  const g = parseInt(h.substring(2, 4), 16)
  const b = parseInt(h.substring(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

function colorToRgba(color: string, alpha: number): string {
  if (color.startsWith('#')) return hexToRgba(color, alpha)
  const rgbaMatch = color.match(/rgba?\(([^)]+)\)/)
  if (rgbaMatch?.[1]) {
    const parts = rgbaMatch[1].split(',').map(p => p.trim())
    return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`
  }
  return color
}

function formatNodeLabel(n: DeityNode, script: LabelScript): string {
  if (script === 'english') return n.name
  if (script === 'both') return n.sanskrit ? `${n.sanskrit}\n${n.name}` : n.name
  return n.sanskrit ?? n.name
}

function prefersReducedMotion(): boolean {
  return import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useMythologyNetwork() {
  const container = shallowRef<HTMLElement | null>(null)
  const network = shallowRef<Network | null>(null)
  const nodesDataSet = shallowRef<DataSet<VisNode> | null>(null)
  const edgesDataSet = shallowRef<DataSet<VisEdge> | null>(null)

  const selectedNodeId = ref<string | null>(null)
  const stabilizing = ref(true)
  const stabilizationProgress = ref(0)
  const focusDepth = ref<1 | 2>(2)
  const labelScript = ref<LabelScript>('sanskrit')
  const scheme = ref<ResolvedColorScheme>('dark')

  const allEdges = mythologyGraph.edges
  const connectedIds = new Set<string>()
  for (const e of allEdges) {
    connectedIds.add(e.from)
    connectedIds.add(e.to)
  }
  const allNodes = mythologyGraph.nodes.filter(n => connectedIds.has(n.id))
  const nodesById = new Map(allNodes.map(n => [n.id, n]))
  const edgeGroups = new Map(allEdges.map(e => [e.id, edgeRelationGroup(e, nodesById)]))

  const activeCategories = ref<Set<DeityCategory>>(new Set(Object.keys(categoryStyles) as DeityCategory[]))
  const activeRelations = ref<Set<RelationGroup>>(new Set(RELATION_GROUP_ORDER))

  const visibleNodeCount = computed(() =>
    allNodes.filter(n => activeCategories.value.has(n.category)).length
  )
  const visibleEdgeCount = computed(() =>
    allEdges.filter((e) => {
      const group = edgeGroups.get(e.id)!
      const fromNode = nodesById.get(e.from)
      const toNode = nodesById.get(e.to)
      return activeRelations.value.has(group)
        && !!fromNode && activeCategories.value.has(fromNode.category)
        && !!toNode && activeCategories.value.has(toNode.category)
    }).length
  )

  function getTheme(): GraphTheme {
    return graphThemes[scheme.value]
  }

  function relationColor(group: RelationGroup): string {
    const style = relationLineStyles[group]
    return scheme.value === 'light' ? style.lightColor : style.darkColor
  }

  function toVisNode(n: DeityNode, dimmed = false): VisNode {
    const style = categoryStyles[n.category]
    const theme = getTheme()
    const fill = scheme.value === 'light' ? style.lightColor : style.color
    const border = scheme.value === 'light' ? style.lightBorder : style.border
    const isMajor = n.category === 'trimurti' || n.category === 'source' || n.category === 'devi'
    const baseSize = labelScript.value === 'both' ? (isMajor ? 18 : 15) : (isMajor ? 22 : 18)
    const pad = isMajor ? 15 : 12
    const hidden = !activeCategories.value.has(n.category)

    return {
      id: n.id,
      label: formatNodeLabel(n, labelScript.value),
      shape: 'circle',
      hidden,
      font: {
        color: dimmed ? colorToRgba(theme.dimNodeFont, theme.dimAlpha * 2.8) : theme.nodeFont,
        size: baseSize,
        face: labelScript.value === 'english'
          ? '500 "Geist Variable", system-ui, sans-serif'
          : '400 "Geist Variable", "Noto Sans Devanagari", sans-serif',
        strokeWidth: 0,
        multi: false
      },
      borderWidth: isMajor ? 2.5 : 1.75,
      borderWidthSelected: 3.5,
      color: dimmed
        ? {
            background: colorToRgba(fill, theme.dimAlpha),
            border: colorToRgba(border, theme.dimAlpha * 1.4)
          }
        : {
            background: fill,
            border,
            highlight: { background: fill, border: theme.selectedBorder },
            hover: { background: fill, border: theme.selectedBorder }
          },
      margin: { top: pad, right: pad, bottom: pad, left: pad },
      group: n.category
    }
  }

  function toVisEdge(e: DeityEdge, dimmed = false): VisEdge {
    const theme = getTheme()
    const group = edgeGroups.get(e.id)!
    const style = relationLineStyles[group]
    const color = relationColor(group)
    const hidden = !activeRelations.value.has(group)

    return {
      id: e.id,
      from: e.from,
      to: e.to,
      label: e.label,
      hidden,
      dashes: style.dashed ? [6, 5] : false,
      arrows: { to: { enabled: true, scaleFactor: 0.45 } },
      color: dimmed
        ? { color: colorToRgba(color, theme.dimAlpha) }
        : { color, highlight: theme.edgeHighlight, hover: theme.edgeHighlight },
      font: {
        color: dimmed ? colorToRgba(theme.edgeFont, theme.dimAlpha * 2.4) : theme.edgeFont,
        size: 10,
        face: '500 "Geist Variable", system-ui, sans-serif',
        strokeWidth: dimmed ? 0 : 3,
        strokeColor: theme.edgeStroke,
        align: 'top'
      },
      smooth: { enabled: true, type: 'continuous', roundness: 0.36 },
      width: style.dashed ? 1.25 : 1.5
    }
  }

  function buildOptions(theme: GraphTheme): Options {
    return {
      physics: {
        enabled: true,
        solver: 'forceAtlas2Based',
        forceAtlas2Based: {
          gravitationalConstant: -260,
          centralGravity: 0.008,
          springLength: 235,
          springConstant: 0.085,
          damping: 0.65,
          avoidOverlap: 0.9
        },
        stabilization: { enabled: true, iterations: 320, updateInterval: 16, fit: true },
        adaptiveTimestep: true
      },
      interaction: {
        hover: true,
        tooltipDelay: 180,
        hideEdgesOnDrag: true,
        hideEdgesOnZoom: false,
        navigationButtons: false,
        keyboard: { enabled: false }
      },
      edges: { smooth: { enabled: true, type: 'continuous', roundness: 0.36 } },
      nodes: {
        shadow: { enabled: true, color: theme.nodeShadow, size: 10, x: 0, y: 3 },
        scaling: { label: { enabled: false, drawThreshold: 3 } }
      },
      layout: { improvedLayout: true, randomSeed: 42 }
    }
  }

  function nodeById(id: string): DeityNode | undefined {
    return nodesById.get(id)
  }

  function edgesForNode(id: string): DeityEdge[] {
    return allEdges.filter(e => e.from === id || e.to === id)
  }

  function connectionsWithinDepth(id: string, depth: number): { nodeIds: Set<string>, edgeIds: Set<string> } {
    const nodeIds = new Set<string>([id])
    const edgeIds = new Set<string>()
    let frontier = new Set<string>([id])

    for (let level = 0; level < depth; level++) {
      const nextFrontier = new Set<string>()
      for (const e of allEdges) {
        const group = edgeGroups.get(e.id)!
        if (!activeRelations.value.has(group)) continue
        const fromIn = frontier.has(e.from)
        const toIn = frontier.has(e.to)
        if (!fromIn && !toIn) continue
        edgeIds.add(e.id)
        if (!nodeIds.has(e.from)) nextFrontier.add(e.from)
        if (!nodeIds.has(e.to)) nextFrontier.add(e.to)
        nodeIds.add(e.from)
        nodeIds.add(e.to)
      }
      if (nextFrontier.size === 0) break
      frontier = nextFrontier
    }

    return { nodeIds, edgeIds }
  }

  function refreshGraphVisuals() {
    if (!nodesDataSet.value || !edgesDataSet.value) return
    const id = selectedNodeId.value
    if (id) {
      const { nodeIds: related, edgeIds: relatedEdgeIds } = connectionsWithinDepth(id, focusDepth.value)
      nodesDataSet.value.update(allNodes.map(n => toVisNode(n, !related.has(n.id))))
      edgesDataSet.value.update(allEdges.map(e => toVisEdge(e, !relatedEdgeIds.has(e.id))))
      network.value?.selectNodes([id])
    } else {
      nodesDataSet.value.update(allNodes.map(n => toVisNode(n, false)))
      edgesDataSet.value.update(allEdges.map(e => toVisEdge(e, false)))
      network.value?.unselectAll()
    }
  }

  function init(el: HTMLElement, initialScheme: ResolvedColorScheme = 'dark') {
    container.value = el
    scheme.value = initialScheme
    el.style.cursor = 'grab'

    nodesDataSet.value = new DataSet(allNodes.map(n => toVisNode(n, false)))
    edgesDataSet.value = new DataSet(allEdges.map(e => toVisEdge(e, false)))

    const net = new Network(
      el,
      { nodes: nodesDataSet.value, edges: edgesDataSet.value },
      buildOptions(getTheme())
    )
    network.value = net

    net.on('stabilizationProgress', (params: { iterations: number, total: number }) => {
      stabilizationProgress.value = Math.min(99, Math.round((params.iterations / Math.max(1, params.total)) * 100))
    })

    net.once('stabilizationIterationsDone', () => {
      stabilizationProgress.value = 100
      stabilizing.value = false
      net.setOptions({ physics: { enabled: false } })
    })

    net.on('hoverNode', () => {
      if (container.value) container.value.style.cursor = 'pointer'
    })
    net.on('blurNode', () => {
      if (container.value) container.value.style.cursor = 'grab'
    })

    net.on('dragStart', (params) => {
      if (container.value) container.value.style.cursor = 'grabbing'
      if (params.nodes.length > 0) net.setOptions({ physics: { enabled: true } })
    })
    net.on('dragEnd', (params) => {
      if (container.value) container.value.style.cursor = 'grab'
      if (params.nodes.length > 0) net.setOptions({ physics: { enabled: false } })
    })

    net.on('click', (params) => {
      if (params.nodes.length > 0) {
        focusNode(String(params.nodes[0]))
      } else if (selectedNodeId.value) {
        selectedNodeId.value = null
        refreshGraphVisuals()
      }
    })

    return net
  }

  const focusInsets = { top: 0, right: 0, bottom: 0, left: 0 }

  function setFocusInsets(next: Partial<typeof focusInsets>) {
    Object.assign(focusInsets, next)
  }

  const FOCUS_PADDING = 0.84
  const FOCUS_MIN_SCALE = 0.62
  const FOCUS_MAX_SCALE = 1.85

  function focusNode(id: string) {
    if (!network.value || !container.value) return
    const target = nodesById.get(id)
    if (!target) return

    // Automatically reveal the target's category if it was filtered out.
    if (!activeCategories.value.has(target.category)) {
      const next = new Set(activeCategories.value)
      next.add(target.category)
      activeCategories.value = next
    }

    selectedNodeId.value = id
    refreshGraphVisuals()

    // Frame the immediate 1-hop family cleanly so labels stay legible even on hub figures.
    const { nodeIds: frameSet } = connectionsWithinDepth(id, 1)
    const positions = network.value.getPositions(Array.from(frameSet))
    const center = positions[id]
    if (!center) return

    const { top, right, bottom, left } = focusInsets
    const clientWidth = Math.max(160, container.value.clientWidth - left - right)
    const clientHeight = Math.max(160, container.value.clientHeight - top - bottom)
    let maxDx = 0
    let maxDy = 0
    for (const otherId of frameSet) {
      if (otherId === id) continue
      const pos = positions[otherId]
      if (!pos) continue
      maxDx = Math.max(maxDx, Math.abs(pos.x - center.x))
      maxDy = Math.max(maxDy, Math.abs(pos.y - center.y))
    }
    const scaleX = maxDx > 0 ? (clientWidth / 2) * FOCUS_PADDING / maxDx : FOCUS_MAX_SCALE
    const scaleY = maxDy > 0 ? (clientHeight / 2) * FOCUS_PADDING / maxDy : FOCUS_MAX_SCALE
    const scale = Math.min(FOCUS_MAX_SCALE, Math.max(FOCUS_MIN_SCALE, Math.min(scaleX, scaleY)))
    const dur = prefersReducedMotion() ? 0 : 420

    network.value.moveTo({
      position: center,
      scale,
      offset: { x: (left - right) / 2, y: (top - bottom) / 2 },
      animation: dur > 0 ? { duration: dur, easingFunction: 'easeOutQuad' } : false
    })
  }

  function resetView() {
    if (!network.value) return
    const dur = prefersReducedMotion() ? 0 : 420
    selectedNodeId.value = null
    refreshGraphVisuals()
    network.value.fit({ animation: dur > 0 ? { duration: dur, easingFunction: 'easeOutQuad' } : false })
  }

  const ZOOM_STEP = 1.28
  const ZOOM_MIN = 0.05
  const ZOOM_MAX = 4

  function zoomBy(factor: number) {
    if (!network.value) return
    const current = network.value.getScale()
    const next = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, current * factor))
    const dur = prefersReducedMotion() ? 0 : 180
    network.value.moveTo({
      scale: next,
      animation: dur > 0 ? { duration: dur, easingFunction: 'easeOutQuad' } : false
    })
  }

  function zoomIn() { zoomBy(ZOOM_STEP) }
  function zoomOut() { zoomBy(1 / ZOOM_STEP) }

  function setScheme(next: ResolvedColorScheme) {
    if (scheme.value === next) return
    scheme.value = next
    if (network.value) {
      const theme = getTheme()
      network.value.setOptions({ nodes: { shadow: { enabled: true, color: theme.nodeShadow, size: 10, x: 0, y: 3 } } })
      refreshGraphVisuals()
    }
  }

  function setLabelScript(next: LabelScript) {
    if (labelScript.value === next) return
    labelScript.value = next
    refreshGraphVisuals()
  }

  function setFocusDepth(next: 1 | 2) {
    if (focusDepth.value === next) return
    focusDepth.value = next
    if (selectedNodeId.value) focusNode(selectedNodeId.value)
  }

  function filterByCategories(next: Set<DeityCategory>) {
    activeCategories.value = new Set(next)
    refreshGraphVisuals()
  }

  function filterByRelations(next: Set<RelationGroup>) {
    activeRelations.value = new Set(next)
    refreshGraphVisuals()
  }

  function searchHighlight(query: string): DeityNode[] {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const scored: { node: DeityNode, rank: number }[] = []
    for (const n of allNodes) {
      const name = n.name.toLowerCase()
      const sanskrit = n.sanskrit ?? ''
      const epithet = n.epithet?.toLowerCase() ?? ''
      const summary = n.summary.toLowerCase()
      const domain = n.domain?.join(' ').toLowerCase() ?? ''

      let rank = 0
      if (name === q || sanskrit === q) rank = 100
      else if (name.startsWith(q) || sanskrit.startsWith(q)) rank = 80
      else if (name.includes(q) || sanskrit.includes(q)) rank = 60
      else if (epithet.includes(q) || domain.includes(q)) rank = 40
      else if (summary.includes(q)) rank = 20

      if (rank > 0) scored.push({ node: n, rank })
    }
    return scored
      .toSorted((a, b) => b.rank - a.rank || a.node.name.localeCompare(b.node.name))
      .slice(0, 10)
      .map(s => s.node)
  }

  function destroy() {
    network.value?.destroy()
    network.value = null
  }

  return {
    network,
    selectedNodeId,
    stabilizing,
    stabilizationProgress,
    focusDepth,
    labelScript,
    activeCategories,
    activeRelations,
    visibleNodeCount,
    visibleEdgeCount,
    allNodes,
    allEdges,
    nodesById,
    init,
    destroy,
    focusNode,
    setFocusInsets,
    setScheme,
    setLabelScript,
    setFocusDepth,
    resetView,
    zoomIn,
    zoomOut,
    filterByCategories,
    filterByRelations,
    searchHighlight,
    nodeById,
    edgesForNode
  }
}
