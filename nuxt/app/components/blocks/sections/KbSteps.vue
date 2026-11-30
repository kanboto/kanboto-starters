<script setup lang="ts">
import { computed } from 'vue'
import KbSectionHeader from '../KbSectionHeader.vue'
import { useItemHeading, useVariant } from '../lib/block'
import { items, text } from '../lib/fields'
import type { KbBlock } from '../lib/types'
import { cn } from '../lib/utils'
import KbSection from './KbSection.vue'

const props = defineProps<{
  block: KbBlock
}>()

const variant = useVariant(() => props.block, ['row', 'column'])
const list = computed(() => items(props.block.props, 'items'))
const itemHeading = useItemHeading(() => props.block)
// `options.marker`: the rank as a filled pill (`badge`), as a bare numeral (`number`), or not shown (`none`).
const marker = computed(() => {
  const wanted = props.block.options?.marker
  return wanted === 'number' || wanted === 'none' ? wanted : 'badge'
})
// `options.line`: the stroke that ties the steps together.
const LINES: Record<string, string> = { solid: 'border-border', dashed: 'border-dashed border-border', none: 'border-transparent' }
const line = computed(() => LINES[props.block.options?.line ?? 'solid'] ?? LINES.solid)
</script>

<template>
  <KbSection
    :block="block"
    :data-kb-variant="variant"
  >
    <div class="flex flex-col gap-10 @3xl:gap-14">
      <KbSectionHeader
        :block="block"
        center
      />
      <ol
        v-if="list.length"
        role="list"
        :class="variant === 'row' ? 'grid gap-8 @3xl:grid-cols-[repeat(auto-fit,minmax(min(100%,calc(var(--spacing)*52)),1fr))]' : 'mx-auto flex w-full max-w-2xl flex-col'"
      >
        <li
          v-for="(item, index) in list"
          :key="index"
          data-kb-field="items"
          :data-kb-item="index"
          :class="variant === 'row' ? cn('flex flex-col gap-4 border-t pt-6', line) : 'flex gap-5'"
        >
          <div
            v-if="marker !== 'none' || variant === 'column'"
            :class="cn('flex shrink-0 flex-col items-center gap-2', variant === 'row' && 'items-start')"
          >
            <span
              v-if="marker !== 'none'"
              :class="marker === 'badge'
                ? 'flex min-h-8 min-w-8 items-center justify-center rounded-(--radius-pill) bg-primary text-sm font-semibold text-primary-foreground'
                : 'font-(family-name:--font-display) text-2xl leading-none text-muted-foreground tabular-nums'"
              aria-hidden="true"
            >{{ index + 1 }}</span>
            <span
              v-if="variant === 'column' && index < list.length - 1"
              :class="cn('flex-1 border-s', line)"
            />
          </div>
          <div :class="cn('flex min-w-0 flex-col gap-2', variant === 'column' && 'pb-10')">
            <component
              :is="itemHeading"
              v-if="text(item, 'title')"
              data-kb-field="title"
              class="text-lg"
            >
              {{ text(item, 'title') }}
            </component>
            <p
              v-if="text(item, 'meta')"
              data-kb-field="meta"
              class="text-sm font-medium tracking-(--tracking-caps) text-muted-foreground uppercase"
            >
              {{ text(item, 'meta') }}
            </p>
            <p
              v-if="text(item, 'text')"
              data-kb-field="text"
              class="max-w-prose text-muted-foreground"
            >
              {{ text(item, 'text') }}
            </p>
          </div>
        </li>
      </ol>
    </div>
  </KbSection>
</template>
