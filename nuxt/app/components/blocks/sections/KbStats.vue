<script setup lang="ts">
import { computed } from 'vue'
import KbSectionHeader from '../KbSectionHeader.vue'
import { itemToneClass, useVariant } from '../lib/block'
import { flag, items, text } from '../lib/fields'
import type { KbBlock } from '../lib/types'
import { cn } from '../lib/utils'
import { Card } from '../ui/card'
import KbSection from './KbSection.vue'

const props = defineProps<{
  block: KbBlock
}>()

const variant = useVariant(() => props.block, ['row', 'cards'])
const list = computed(() => items(props.block.props, 'items'))
// `options.columns`: as many as fit (`auto`), or a set number once the container is wide enough.
const COLUMNS: Record<string, string> = {
  auto: '@3xl:grid-cols-[repeat(auto-fit,minmax(min(100%,calc(var(--spacing)*40)),1fr))]',
  2: '',
  3: '@3xl:grid-cols-3',
  4: '@3xl:grid-cols-4',
}
const columns = computed(() => COLUMNS[props.block.options?.columns ?? 'auto'] ?? COLUMNS.auto)
const figure = computed(() => (props.block.options?.size === 'xlarge' ? 'text-3xl' : 'text-2xl'))
</script>

<template>
  <KbSection
    :block="block"
    :data-kb-variant="variant"
  >
    <div class="flex flex-col gap-10">
      <KbSectionHeader
        :block="block"
        center
      />
      <ul
        v-if="list.length"
        role="list"
        :class="cn('grid grid-cols-2', columns, variant === 'cards' ? 'gap-4' : 'gap-y-8 @3xl:divide-x @3xl:divide-border')"
      >
        <component
          :is="variant === 'cards' ? Card : 'li'"
          v-for="(item, index) in list"
          :key="index"
          as="li"
          data-kb-field="items"
          :data-kb-item="index"
          :class="cn('flex flex-col gap-1', variant === 'row' ? 'items-center px-4 text-center' : itemToneClass(item))"
        >
          <strong
            v-if="text(item, 'value')"
            :class="cn('font-(family-name:--font-display) leading-tight font-semibold', figure, flag(item, 'featured') && 'kb-mark')"
          >
            <span data-kb-field="value">{{ text(item, 'value') }}</span>
            <span
              v-if="text(item, 'unit')"
              data-kb-field="unit"
              class="ms-1 text-[0.5em] font-medium"
            >{{ text(item, 'unit') }}</span>
          </strong>
          <span
            v-if="text(item, 'label')"
            data-kb-field="label"
            class="text-sm text-muted-foreground"
          >{{ text(item, 'label') }}</span>
        </component>
      </ul>
      <p
        v-if="text(block.props, 'source')"
        data-kb-field="source"
        class="text-center text-xs text-muted-foreground"
      >
        {{ text(block.props, 'source') }}
      </p>
    </div>
  </KbSection>
</template>
