import type { RelationGroup } from '~/types/graph'

export interface RelationStyle {
  label: string
  darkColor: string
  lightColor: string
  dashed?: boolean
}

export const relationLineStyles: Record<RelationGroup, RelationStyle> = {
  mother: { label: 'Mother of', darkColor: '#e568a3', lightColor: '#be3074' },
  father: { label: 'Father of', darkColor: '#e3bd4b', lightColor: '#9e7010' },
  sister: { label: 'Sister of', darkColor: '#56bee8', lightColor: '#1979a3' },
  brother: { label: 'Brother of', darkColor: '#7fa6e8', lightColor: '#3661ab' },
  consort: { label: 'Consort / spouse', darkColor: '#b78ef0', lightColor: '#7246b5' },
  cosmic: { label: 'Avatar / form / origin', darkColor: '#5ed4a5', lightColor: '#1a825c', dashed: true }
}

export const RELATION_GROUP_ORDER: RelationGroup[] = [
  'mother',
  'father',
  'sister',
  'brother',
  'consort',
  'cosmic'
]
