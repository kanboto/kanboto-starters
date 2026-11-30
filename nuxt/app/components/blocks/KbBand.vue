<script setup lang="ts">
import { computed, provide } from 'vue'
import KbNode from './KbNode.vue'
import { EMBEDDED, useShown } from './lib/block'
import type { KbBlock, KbNode as KbNodeData } from './lib/types'
import { cn } from './lib/utils'
import KbSection from './sections/KbSection.vue'

// The `section` block: a band to compose (tone, decoration, height, width, background image) and, stacked
// inside, its tree: columns and cards that nest, blocks of the library and plain elements. The blocks under it
// render without a band of their own.
const props = defineProps<{
  block: KbBlock
}>()

provide(EMBEDDED, true)
const GAPS: Record<string, string> = { tight: 'gap-5', normal: 'gap-10 @3xl:gap-14', wide: 'gap-16 @3xl:gap-24' }
const shown = useShown()
const nodes = computed(() => shown(Array.isArray(props.block.props?.children) ? props.block.props.children as KbNodeData[] : []))
</script>

<template>
  <KbSection
    :block="block"
    band
  >
    <div
      :data-kb-list="`${block.id}:0`"
      :class="cn('flex flex-col', GAPS[block.options?.gap ?? 'normal'] ?? GAPS.normal)"
    >
      <KbNode
        v-for="node in nodes"
        :key="node.id"
        :node="node"
      />
    </div>
  </KbSection>
</template>
