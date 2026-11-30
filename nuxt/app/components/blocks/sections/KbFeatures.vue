<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import KbLink from '../KbLink.vue'
import KbSectionHeader from '../KbSectionHeader.vue'
import { columnsClass, itemToneClass, useItemHeading, useVariant } from '../lib/block'
import { items, link, text } from '../lib/fields'
import { icon } from '../lib/icons'
import type { KbBlock } from '../lib/types'
import { cn, textLink } from '../lib/utils'
import { Card } from '../ui/card'
import KbSection from './KbSection.vue'

const props = defineProps<{
  block: KbBlock
}>()

const variant = useVariant(() => props.block, ['grid', 'list', 'cards'])
const list = computed(() => items(props.block.props, 'items'))
const itemHeading = useItemHeading(() => props.block)
// `options.marker`: what stands before each point. `badge` is the icon on a tinted tile, `icon` the icon alone,
// `number` the rank of the point, `none` nothing.
const marker = computed(() => {
  const wanted = props.block.options?.marker
  return wanted === 'icon' || wanted === 'number' || wanted === 'none' ? wanted : 'badge'
})
</script>

<template>
  <KbSection
    :block="block"
    :data-kb-variant="variant"
  >
    <div :class="variant === 'list' ? 'grid gap-10 @4xl:grid-cols-5 @4xl:gap-16' : 'flex flex-col gap-10 @3xl:gap-14'">
      <KbSectionHeader
        :block="block"
        :center="variant !== 'list'"
        :class="variant === 'list' && '@4xl:col-span-2'"
      />
      <ul
        v-if="list.length"
        role="list"
        :class="variant === 'list' ? 'flex flex-col divide-y divide-border @4xl:col-span-3' : cn(columnsClass(block), variant === 'grid' && 'gap-x-8 gap-y-10')"
      >
        <component
          :is="variant === 'cards' ? Card : 'li'"
          v-for="(item, index) in list"
          :key="index"
          as="li"
          data-kb-field="items"
          :data-kb-item="index"
          :class="variant === 'list' ? 'flex gap-4 py-6 first:pt-0 last:pb-0' : cn('flex flex-col gap-4', variant === 'cards' && itemToneClass(item))"
        >
          <span
            v-if="marker === 'number'"
            class="flex size-10 shrink-0 items-center justify-center rounded-(--radius-md) bg-muted font-semibold text-foreground tabular-nums"
            :class="variant === 'cards' && 'bg-background'"
            aria-hidden="true"
          >{{ index + 1 }}</span>
          <span
            v-else-if="marker !== 'none' && text(item, 'icon')"
            data-kb-field="icon"
            :class="cn(
              'flex shrink-0 items-center text-foreground',
              marker === 'badge' && 'size-10 justify-center rounded-(--radius-md) bg-muted',
              marker === 'badge' && variant === 'cards' && 'bg-background',
            )"
          >
            <component
              :is="icon(text(item, 'icon'))"
              :class="marker === 'badge' ? 'size-5' : 'size-7'"
              aria-hidden="true"
            />
          </span>
          <div class="flex min-w-0 flex-col gap-2">
            <component
              :is="itemHeading"
              v-if="text(item, 'title')"
              data-kb-field="title"
              class="text-lg"
            >
              {{ text(item, 'title') }}
            </component>
            <p
              v-if="text(item, 'text')"
              data-kb-field="text"
              class="max-w-prose text-muted-foreground"
            >
              {{ text(item, 'text') }}
            </p>
            <KbLink
              v-if="link(item, 'link')"
              :href="link(item, 'link')!.href"
              data-kb-field="link"
              :class="cn('inline-flex w-fit items-center gap-2 text-sm font-medium pointer-coarse:min-h-11', textLink)"
            >
              {{ link(item, 'link')!.label }}
              <ArrowRight
                class="size-4"
                aria-hidden="true"
              />
            </KbLink>
          </div>
        </component>
      </ul>
    </div>
  </KbSection>
</template>
