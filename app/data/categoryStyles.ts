import type { DeityCategory } from '~/types/graph'

export interface CategoryStyle {
  label: string
  shortLabel: string
  color: string
  border: string
  lightColor: string
  lightBorder: string
  size: number
}

export const categoryStyles: Record<DeityCategory, CategoryStyle> = {
  source: { label: 'Primordial Source', shortLabel: 'Source', color: '#9c97f2', border: '#cbc8ff', lightColor: '#b9b4f7', lightBorder: '#5f58b8', size: 28 },
  trimurti: { label: 'Trimurti', shortLabel: 'Trimurti', color: '#edb94c', border: '#fce09b', lightColor: '#f2c86b', lightBorder: '#a66e14', size: 34 },
  devi: { label: 'Devi (Goddess)', shortLabel: 'Devi', color: '#eb6c98', border: '#ffb2cc', lightColor: '#f294b4', lightBorder: '#b53864', size: 28 },
  deva: { label: 'Deva (God)', shortLabel: 'Deva', color: '#58bfe8', border: '#a8e3fa', lightColor: '#8ad3f0', lightBorder: '#1f7aa3', size: 24 },
  avatar: { label: 'Avatar of Vishnu', shortLabel: 'Avatar', color: '#4dd49b', border: '#a3f2cf', lightColor: '#7be0b4', lightBorder: '#1a8559', size: 26 },
  sage: { label: 'Sage / Rishi', shortLabel: 'Sage', color: '#d9ae59', border: '#f2d99d', lightColor: '#e6c57e', lightBorder: '#946d1f', size: 20 },
  demigod: { label: 'Demigod', shortLabel: 'Demigod', color: '#b48ef0', border: '#dbc7ff', lightColor: '#cbb0f5', lightBorder: '#6e45b0', size: 22 },
  asura: { label: 'Asura', shortLabel: 'Asura', color: '#e86864', border: '#ffb0ad', lightColor: '#f0928f', lightBorder: '#b53430', size: 22 },
  epic: { label: 'Epic Figure', shortLabel: 'Epic', color: '#6b98ed', border: '#b2ccff', lightColor: '#9bbbf2', lightBorder: '#2e5eb5', size: 20 },
  realm: { label: 'Realm / Loka', shortLabel: 'Realm', color: '#a5abb8', border: '#d9dde6', lightColor: '#c4c9d4', lightBorder: '#5f6675', size: 20 }
}
