import type { ResolvedColorScheme } from '~/composables/useColorScheme'

export interface GraphTheme {
  nodeFont: string
  dimNodeFont: string
  edgeFont: string
  edgeStroke: string
  edgeDefault: string
  edgeHighlight: string
  nodeShadow: string
  selectedBorder: string
  selectedBgRing: string
  dimAlpha: number
}

export const graphThemes: Record<ResolvedColorScheme, GraphTheme> = {
  dark: {
    nodeFont: '#14151c',
    dimNodeFont: '#e6e8f0',
    edgeFont: '#a6aab8',
    edgeStroke: '#14161f',
    edgeDefault: '#7a8094',
    edgeHighlight: '#e8b354',
    nodeShadow: 'rgba(6, 7, 12, 0.55)',
    selectedBorder: '#f0bc5e',
    selectedBgRing: '#fff5e0',
    dimAlpha: 0.1
  },
  light: {
    nodeFont: '#171923',
    dimNodeFont: '#5b6172',
    edgeFont: '#4a5061',
    edgeStroke: '#f4f5f8',
    edgeDefault: '#7b8294',
    edgeHighlight: '#b06414',
    nodeShadow: 'rgba(20, 24, 38, 0.16)',
    selectedBorder: '#b06414',
    selectedBgRing: '#fffaf2',
    dimAlpha: 0.14
  }
}
