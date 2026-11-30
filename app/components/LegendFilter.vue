<script setup lang="ts">
import { Check } from '@lucide/vue'
import { categoryStyles } from '~/data/categoryStyles'
import { RELATION_GROUP_ORDER, relationLineStyles } from '~/data/relationLineStyles'
import type { ResolvedColorScheme } from '~/composables/useColorScheme'
import type { DeityCategory, LabelScript, RelationGroup } from '~/types/graph'

const props = defineProps<{
  activeCategories: Set<DeityCategory>
  categoryCounts: Partial<Record<DeityCategory, number>>
  activeRelations: Set<RelationGroup>
  relationCounts: Partial<Record<RelationGroup, number>>
  labelScript: LabelScript
  scheme: ResolvedColorScheme
}>()

const emit = defineEmits<{
  toggleCategory: [cat: DeityCategory]
  resetCategories: []
  toggleRelation: [rel: RelationGroup]
  resetRelations: []
  setScript: [script: LabelScript]
}>()

const categories = computed(() =>
  (Object.keys(categoryStyles) as DeityCategory[]).filter(c => (props.categoryCounts[c] ?? 0) > 0)
)

const hiddenCategoriesCount = computed(() =>
  categories.value.filter(c => !props.activeCategories.has(c)).length
)

const hiddenRelationsCount = computed(() =>
  RELATION_GROUP_ORDER.filter(r => !props.activeRelations.has(r)).length
)

const scriptOptions: { value: LabelScript, label: string, lang?: string }[] = [
  { value: 'sanskrit', label: 'संस्कृत', lang: 'sa' },
  { value: 'english', label: 'English' },
  { value: 'both', label: 'Both' }
]

function categoryColor(cat: DeityCategory) {
  const s = categoryStyles[cat]
  return props.scheme === 'light' ? s.lightBorder : s.color
}

function relationColor(rel: RelationGroup) {
  const s = relationLineStyles[rel]
  return props.scheme === 'light' ? s.lightColor : s.darkColor
}
</script>

<template>
  <div class="filters">
    <section class="group">
      <div class="group-head">
        <h2 class="eyebrow">Node labels</h2>
      </div>
      <div class="seg-track script-seg" role="group" aria-label="Node label script">
        <button
          v-for="opt in scriptOptions"
          :key="opt.value"
          type="button"
          class="seg-btn"
          :lang="opt.lang"
          :aria-pressed="props.labelScript === opt.value"
          @click="emit('setScript', opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
    </section>

    <section class="group">
      <div class="group-head">
        <h2 class="eyebrow">Figures</h2>
        <button
          v-if="hiddenCategoriesCount"
          type="button"
          class="reset-link"
          @click="emit('resetCategories')"
        >
          Show all
        </button>
      </div>
      <div class="check-list" role="group" aria-label="Filter figure categories">
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          class="row"
          :class="{ off: !props.activeCategories.has(cat) }"
          :aria-pressed="props.activeCategories.has(cat)"
          @click="emit('toggleCategory', cat)"
        >
          <span
            class="check-box"
            :class="{ checked: props.activeCategories.has(cat) }"
            :style="props.activeCategories.has(cat)
              ? { background: categoryColor(cat), borderColor: categoryColor(cat) }
              : { borderColor: categoryColor(cat) }"
            aria-hidden="true"
          >
            <Check v-if="props.activeCategories.has(cat)" :size="11" :stroke-width="3" />
          </span>
          <span class="label">{{ categoryStyles[cat].label }}</span>
          <span class="num tabular">{{ props.categoryCounts[cat] }}</span>
        </button>
      </div>
    </section>

    <section class="group">
      <div class="group-head">
        <h2 class="eyebrow">Relation lines</h2>
        <button
          v-if="hiddenRelationsCount"
          type="button"
          class="reset-link"
          @click="emit('resetRelations')"
        >
          Show all
        </button>
      </div>
      <div class="check-list" role="group" aria-label="Filter relation lines">
        <button
          v-for="rel in RELATION_GROUP_ORDER"
          :key="rel"
          type="button"
          class="row"
          :class="{ off: !props.activeRelations.has(rel) }"
          :aria-pressed="props.activeRelations.has(rel)"
          @click="emit('toggleRelation', rel)"
        >
          <span
            class="line-swatch"
            :class="{ dashed: relationLineStyles[rel].dashed }"
            :style="{ color: relationColor(rel) }"
            aria-hidden="true"
          />
          <span class="label">{{ relationLineStyles[rel].label }}</span>
          <span class="num tabular">{{ props.relationCounts[rel] ?? 0 }}</span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.filters {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 0.5rem;
}

.script-seg {
  width: 100%;
}

.reset-link {
  background: none;
  border: none;
  padding: 0.125rem 0.375rem;
  border-radius: var(--radius-xs);
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 140ms var(--ease-out);
}

.check-list {
  display: grid;
  gap: 0.125rem;
}

.row {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 2.375rem;
  padding: 0.375rem 0.5rem;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--text);
  text-align: left;
  cursor: pointer;
  transition: background-color 140ms var(--ease-out), border-color 140ms var(--ease-out), opacity 160ms var(--ease-out), transform 120ms var(--ease-out);
}

.row:active {
  transform: scale(0.98);
}

.check-box {
  width: 1rem;
  height: 1rem;
  border-radius: 0.25rem;
  border: 1.5px solid;
  display: grid;
  place-items: center;
  color: var(--surface);
  flex-shrink: 0;
  transition: background-color 140ms var(--ease-out), border-color 140ms var(--ease-out);
}

.line-swatch {
  width: 1.25rem;
  height: 0;
  border-top: 2.5px solid currentColor;
  border-radius: var(--radius-full);
  flex-shrink: 0;
}

.line-swatch.dashed {
  border-top-style: dashed;
}

.label {
  flex: 1;
  min-width: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.num {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--text-faint);
}

.row.off {
  opacity: 0.45;
}

.row.off .label {
  text-decoration: line-through;
  text-decoration-color: var(--text-faint);
}

@media (hover: hover) and (pointer: fine) {
  .row:hover {
    background: var(--surface-hover);
    border-color: var(--border-subtle);
  }

  .reset-link:hover {
    background: var(--accent-soft);
  }
}

@media (max-width: 47.99rem) {
  .check-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.375rem;
  }

  .row {
    min-height: 2.75rem;
    background: var(--surface-muted);
    border-color: var(--border-subtle);
  }
}
</style>
