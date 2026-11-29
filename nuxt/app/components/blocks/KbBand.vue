<script setup lang="ts">
import { computed, provide } from 'vue'
import KbNode from './KbNode.vue'
import { EMBEDDED } from './lib/block'
import type { KbBlock, KbSectionNode } from './lib/types'
import { cn } from './lib/utils'
import KbSection from './sections/KbSection.vue'

// A section of a page tree: the band (tone, decoration, height, width, background image) and, stacked inside,
// what it contains. The blocks under it render without a band of their own.
const props = defineProps<{
  section: KbSectionNode
}>()

provide(EMBEDDED, true)
const GAPS: Record<string, string> = { tight: 'gap-5', normal: 'gap-10 @3xl:gap-14', wide: 'gap-16 @3xl:gap-24' }
const block = computed<KbBlock>(() => ({ id: props.section.id, type: 'section', settings: props.section.settings, props: props.section.props }))
</script>

<template>
  <KbSection
    :block="block"
    band
    data-kb-kind="section"
  >
    <div :class="cn('flex flex-col', GAPS[section.options?.gap ?? 'normal'] ?? GAPS.normal)">
      <KbNode
        v-for="node in section.children ?? []"
        :key="node.id"
        :node="node"
      />
    </div>
  </KbSection>
</template>
