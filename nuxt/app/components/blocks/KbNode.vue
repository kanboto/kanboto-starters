<script setup lang="ts">
import { computed, inject } from 'vue'
import KbElement from './KbElement.vue'
import { SECTION_MAP, useShown } from './lib/block'
import type { KbBlock, KbCardNode, KbColumnsNode, KbNode } from './lib/types'
import { cn } from './lib/utils'

// One node of a page tree, under its section. A container (columns, a card) renders its own nodes, at any
// depth; a leaf renders as its block of the library, or as a plain element. Every node carries the same
// markers as a block (`data-kb-block`, its id): the workshop selects the deepest one under the pointer. What
// holds a list of nodes says which one (`data-kb-list`, `<id>:<column>`): the workshop adds into it.
defineOptions({ name: 'KbNode' })

const props = defineProps<{
  node: KbNode
}>()

const ELEMENTS = ['title', 'text', 'image', 'button', 'divider', 'spacer']
const LAYOUTS: Record<string, { wide: string, kept: string }> = {
  '2': { wide: '@3xl:grid-cols-2', kept: 'grid-cols-2' },
  '3': { wide: '@3xl:grid-cols-3', kept: 'grid-cols-3' },
  '4': { wide: '@2xl:grid-cols-2 @5xl:grid-cols-4', kept: 'grid-cols-4' },
  '1-2': { wide: '@3xl:grid-cols-[1fr_2fr]', kept: 'grid-cols-[1fr_2fr]' },
  '2-1': { wide: '@3xl:grid-cols-[2fr_1fr]', kept: 'grid-cols-[2fr_1fr]' },
}
const GAPS: Record<string, string> = { tight: 'gap-4', normal: 'gap-8 @3xl:gap-12', wide: 'gap-12 @3xl:gap-20' }
const VALIGN: Record<string, string> = { start: 'items-start', center: 'items-center', end: 'items-end' }
const TONES: Record<string, string> = {
  none: '',
  card: 'bg-card text-card-foreground',
  accent: 'kb-tone-accent bg-background text-foreground',
  inverse: 'kb-tone-inverse bg-background text-foreground',
}
const PADDINGS: Record<string, string> = { none: '', s: 'p-4', m: 'p-6 @3xl:p-8', l: 'p-8 @3xl:p-12' }

const sections = inject(SECTION_MAP, {})
const shown = useShown()
const columns = computed(() => ('kind' in props.node && props.node.kind === 'columns' ? props.node as KbColumnsNode : undefined))
const card = computed(() => ('kind' in props.node && props.node.kind === 'card' ? props.node as KbCardNode : undefined))
const leaf = computed(() => (columns.value || card.value ? undefined : props.node as KbBlock))
const layout = computed(() => LAYOUTS[columns.value?.variant ?? '2'] ?? LAYOUTS[2]!)
</script>

<template>
  <div
    v-if="columns"
    :data-kb-block="columns.id"
    data-kb-kind="columns"
    :data-kb-variant="columns.variant"
    :class="cn(
      'grid min-w-0',
      columns.options?.mobile === 'keep' ? layout.kept : layout.wide,
      GAPS[columns.options?.gap ?? 'normal'] ?? GAPS.normal,
      VALIGN[columns.options?.valign ?? 'start'] ?? VALIGN.start,
    )"
  >
    <div
      v-for="(column, index) in columns.columns ?? []"
      :key="index"
      :data-kb-column="index + 1"
      :data-kb-list="`${columns.id}:${index}`"
      class="flex min-w-0 flex-col gap-5"
    >
      <KbNode
        v-for="child in shown(column)"
        :key="child.id"
        :node="child"
      />
    </div>
  </div>
  <div
    v-else-if="card"
    :data-kb-block="card.id"
    data-kb-kind="card"
    :data-kb-list="`${card.id}:0`"
    :class="cn(
      'flex min-w-0 gap-5 rounded-(--radius-lg)',
      card.options?.direction === 'inline' ? 'flex-wrap items-center gap-x-4 gap-y-3' : 'flex-col',
      card.options?.align === 'center' && (card.options?.direction === 'inline' ? 'justify-center' : 'items-center text-center'),
      TONES[card.options?.tone ?? 'card'] ?? TONES.card,
      PADDINGS[card.options?.padding ?? 'm'] ?? PADDINGS.m,
      card.options?.border !== 'none' && 'border border-border',
      card.options?.shadow === 'yes' && 'shadow-(--shadow-md)',
    )"
  >
    <KbNode
      v-for="child in shown(card.children ?? [])"
      :key="child.id"
      :node="child"
    />
  </div>
  <KbElement
    v-else-if="leaf && ELEMENTS.includes(leaf.type)"
    :block="leaf"
  />
  <component
    :is="sections[leaf.type] ?? sections.custom"
    v-else-if="leaf"
    :block="leaf"
  />
</template>
