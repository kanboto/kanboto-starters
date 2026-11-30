<script setup lang="ts">
import { computed } from 'vue'
import KbAction from './KbAction.vue'
import KbImage from './KbImage.vue'
import KbMarked from './KbMarked'
import { useHeading, useLeadImage } from './lib/block'
import { image, lines, link, text } from './lib/fields'
import type { KbBlock } from './lib/types'
import { cn } from './lib/utils'

// A plain element of a page tree: a title, a text, an image, a button, a rule, a gap. It is a block like any
// other (same markers for the workshop), without a band: it sits in a section, a column or a card.
const props = defineProps<{
  block: KbBlock
}>()

const TITLES: Record<string, string> = { s: 'text-lg', m: 'text-xl @3xl:text-2xl', l: 'text-2xl @3xl:text-3xl' }
const TEXTS: Record<string, string> = { s: 'text-sm', m: '', l: 'text-lg' }
const SPACES: Record<string, string> = { s: 'h-4', m: 'h-10', l: 'h-20' }

const heading = useHeading(() => props.block)
const lead = useLeadImage(() => props.block)
const size = computed(() => props.block.options?.size ?? 'm')
const centred = computed(() => props.block.options?.align === 'center')
const picture = computed(() => image(props.block.props, 'image'))
const style = computed(() => props.block.options?.style)
</script>

<template>
  <component
    :is="heading === 'h1' ? 'h1' : size === 's' ? 'h3' : 'h2'"
    v-if="block.type === 'title'"
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    data-kb-field="text"
    :class="cn('leading-tight text-balance', TITLES[size] ?? TITLES.m, centred && 'text-center')"
  >
    <KbMarked :text="text(block.props, 'text')" />
  </component>
  <div
    v-else-if="block.type === 'text'"
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    data-kb-field="text"
    :class="cn('flex max-w-prose flex-col gap-3 text-muted-foreground', TEXTS[size] ?? '', centred && 'mx-auto text-center')"
  >
    <p
      v-for="(paragraph, index) in lines(text(block.props, 'text'))"
      :key="index"
    >
      {{ paragraph }}
    </p>
  </div>
  <figure
    v-else-if="block.type === 'image'"
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    class="flex min-w-0 flex-col gap-3"
  >
    <KbImage
      v-if="picture"
      :image="picture"
      :priority="lead"
    />
    <figcaption
      v-if="text(block.props, 'caption')"
      data-kb-field="caption"
      class="text-sm text-muted-foreground"
    >
      {{ text(block.props, 'caption') }}
    </figcaption>
  </figure>
  <span
    v-else-if="block.type === 'button'"
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    class="w-fit"
  >
    <KbAction
      :link="link(block.props, 'link')"
      field="link"
      :variant="style === 'outline' ? 'outline' : style === 'link' ? 'link' : 'default'"
      :size="size === 'l' ? 'lg' : undefined"
    />
  </span>
  <hr
    v-else-if="block.type === 'divider'"
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    class="w-full border-border"
  >
  <span
    v-else-if="block.type === 'spacer'"
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    :class="cn('block', SPACES[size] ?? SPACES.m)"
    aria-hidden="true"
  />
</template>
