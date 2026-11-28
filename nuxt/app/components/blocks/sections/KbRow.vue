<script setup lang="ts">
import { computed } from 'vue'
import KbAction from '../KbAction.vue'
import KbImage from '../KbImage.vue'
import KbMarked from '../KbMarked'
import { useHeading, useLeadImage, useVariant } from '../lib/block'
import { flag, image, items, lines, link, text } from '../lib/fields'
import type { KbBlock, KbItem } from '../lib/types'
import { cn } from '../lib/utils'
import KbSection from './KbSection.vue'

// A free row: one to four columns, each a stack of plain elements (a title, a text, an image, a button, a
// rule, a gap). It is what a page uses where no ready-made section fits. The document keeps the elements in
// one flat list, each naming its column: changing the number of columns never loses one, an element of a
// column that no longer exists joins the last. An element marked `inline` sits on the line of the one before.
const props = defineProps<{
  block: KbBlock
}>()

const variant = useVariant(() => props.block, ['1', '2', '3', '4', '1-2', '2-1'])
const heading = useHeading(() => props.block)
const lead = useLeadImage(() => props.block)

const LAYOUTS: Record<string, { count: number, wide: string, kept: string }> = {
  '1': { count: 1, wide: '', kept: '' },
  '2': { count: 2, wide: '@3xl:grid-cols-2', kept: 'grid-cols-2' },
  '3': { count: 3, wide: '@3xl:grid-cols-3', kept: 'grid-cols-3' },
  '4': { count: 4, wide: '@2xl:grid-cols-2 @5xl:grid-cols-4', kept: 'grid-cols-4' },
  '1-2': { count: 2, wide: '@3xl:grid-cols-[1fr_2fr]', kept: 'grid-cols-[1fr_2fr]' },
  '2-1': { count: 2, wide: '@3xl:grid-cols-[2fr_1fr]', kept: 'grid-cols-[2fr_1fr]' },
}
const GAPS: Record<string, string> = { tight: 'gap-4', normal: 'gap-8 @3xl:gap-12', wide: 'gap-12 @3xl:gap-20' }
const VALIGN: Record<string, string> = { start: 'items-start', center: 'items-center', end: 'items-end' }
const TITLES: Record<string, string> = { s: 'text-lg', m: 'text-xl @3xl:text-2xl', l: 'text-2xl @3xl:text-3xl' }
const TEXTS: Record<string, string> = { s: 'text-sm', m: '', l: 'text-lg' }
const SPACES: Record<string, string> = { s: 'h-4', m: 'h-10', l: 'h-20' }

const layout = computed(() => LAYOUTS[variant.value]!)
const list = computed(() => items(props.block.props, 'items'))
const kind = (item: KbItem) => text(item, 'kind') || (image(item, 'image') ? 'image' : link(item, 'link') ? 'button' : 'text')
const size = (item: KbItem) => text(item, 'size') || 'm'

interface Entry { item: KbItem, index: number }
// The elements of each column, in the order of the document and under their index in it (what the workshop
// selects), grouped by line: an `inline` element joins the line before it.
const columns = computed(() => {
  const out: Entry[][][] = Array.from({ length: layout.value.count }, () => [])
  list.value.forEach((item, index) => {
    const wanted = Number(text(item, 'column')) || 1
    const column = out[Math.min(Math.max(wanted, 1), layout.value.count) - 1]!
    const line = column.at(-1)
    if (flag(item, 'inline') && line) line.push({ item, index })
    else column.push([{ item, index }])
  })
  return out
})
// The first title of the row is the block's heading (the page's `h1` when this block titles the page).
const firstTitle = computed(() => list.value.findIndex(item => kind(item) === 'title'))
const carded = (index: number) => {
  const cards = props.block.options?.cards
  return cards === 'all' || (cards === 'first' && index === 0) || (cards === 'last' && index === layout.value.count - 1)
}
</script>

<template>
  <KbSection
    :block="block"
    :data-kb-variant="variant"
  >
    <div
      :class="cn(
        'grid',
        block.options?.mobile === 'keep' ? layout.kept : layout.wide,
        GAPS[block.options?.gap ?? 'normal'] ?? GAPS.normal,
        VALIGN[block.options?.valign ?? 'start'] ?? VALIGN.start,
      )"
    >
      <div
        v-for="(column, at) in columns"
        :key="at"
        :data-kb-column="at + 1"
        :class="cn('flex min-w-0 flex-col gap-5', carded(at) && 'rounded-(--radius-lg) border border-border bg-card p-6 text-card-foreground @3xl:p-8')"
      >
        <div
          v-for="(line, row) in column"
          :key="row"
          :class="line.length > 1 ? 'flex flex-wrap items-center gap-x-4 gap-y-3' : 'contents'"
        >
          <template
            v-for="entry in line"
            :key="entry.index"
          >
            <component
              :is="entry.index === firstTitle ? heading : 'h3'"
              v-if="kind(entry.item) === 'title' && text(entry.item, 'text')"
              data-kb-field="items"
              :data-kb-item="entry.index"
              :class="cn('leading-tight text-balance', TITLES[size(entry.item)] ?? TITLES.m)"
            >
              <KbMarked :text="text(entry.item, 'text')" />
            </component>
            <div
              v-else-if="kind(entry.item) === 'text' && text(entry.item, 'text')"
              data-kb-field="items"
              :data-kb-item="entry.index"
              :class="cn('flex max-w-prose flex-col gap-3 text-muted-foreground', TEXTS[size(entry.item)] ?? '')"
            >
              <p
                v-for="(paragraph, p) in lines(text(entry.item, 'text'))"
                :key="p"
              >
                {{ paragraph }}
              </p>
            </div>
            <div
              v-else-if="kind(entry.item) === 'image' && image(entry.item, 'image')"
              data-kb-field="items"
              :data-kb-item="entry.index"
              :class="line.length > 1 ? 'min-w-0 flex-1' : undefined"
            >
              <KbImage
                :image="image(entry.item, 'image')!"
                :priority="lead"
              />
            </div>
            <span
              v-else-if="kind(entry.item) === 'button' && link(entry.item, 'link')"
              data-kb-field="items"
              :data-kb-item="entry.index"
              class="w-fit"
            >
              <KbAction
                :link="link(entry.item, 'link')"
                field="link"
                :variant="text(entry.item, 'style') === 'outline' ? 'outline' : text(entry.item, 'style') === 'link' ? 'link' : 'default'"
              />
            </span>
            <hr
              v-else-if="kind(entry.item) === 'divider'"
              data-kb-field="items"
              :data-kb-item="entry.index"
              class="w-full border-border"
            >
            <span
              v-else-if="kind(entry.item) === 'spacer'"
              data-kb-field="items"
              :data-kb-item="entry.index"
              :class="cn('block', SPACES[size(entry.item)] ?? SPACES.m)"
              aria-hidden="true"
            />
          </template>
        </div>
      </div>
    </div>
  </KbSection>
</template>
