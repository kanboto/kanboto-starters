<script setup lang="ts">
import type { Component } from 'vue'
import { computed, provide } from 'vue'
import KbBand from './KbBand.vue'
import { H1_BLOCK, LEAD_IMAGE, PAGE_PATH, SECTION_MAP } from './lib/block'
import { text } from './lib/fields'
import { useLabels } from './lib/labels'
import { cn, focusRing } from './lib/utils'
import type { KbBlock, KbNode, KbPageDocument, KbSectionNode } from './lib/types'
import KbAppNav from './sections/KbAppNav.vue'
import KbContent from './sections/KbContent.vue'
import KbCta from './sections/KbCta.vue'
import KbCustom from './sections/KbCustom.vue'
import KbDetail from './sections/KbDetail.vue'
import KbEmptyState from './sections/KbEmptyState.vue'
import KbFaq from './sections/KbFaq.vue'
import KbFeatures from './sections/KbFeatures.vue'
import KbFooter from './sections/KbFooter.vue'
import KbForm from './sections/KbForm.vue'
import KbGallery from './sections/KbGallery.vue'
import KbHero from './sections/KbHero.vue'
import KbList from './sections/KbList.vue'
import KbNav from './sections/KbNav.vue'
import KbPageHeader from './sections/KbPageHeader.vue'
import KbPricing from './sections/KbPricing.vue'
import KbRow from './sections/KbRow.vue'
import KbStats from './sections/KbStats.vue'
import KbSteps from './sections/KbSteps.vue'
import KbTable from './sections/KbTable.vue'
import KbTestimonials from './sections/KbTestimonials.vue'

// A page document, rendered block by block in the order of the document. The root is the size container
// every section adapts to: the same page lays out for a phone inside a narrow frame as on a phone.
const props = defineProps<{
  page: KbPageDocument
}>()

/** Block type → section. A project's own block replaces `KbCustom` here, under its type. */
const SECTIONS: Record<string, Component> = {
  'nav': KbNav,
  'hero': KbHero,
  'stats': KbStats,
  'features': KbFeatures,
  'steps': KbSteps,
  'content': KbContent,
  'testimonials': KbTestimonials,
  'pricing': KbPricing,
  'faq': KbFaq,
  'gallery': KbGallery,
  'cta': KbCta,
  'form': KbForm,
  'footer': KbFooter,
  'app-nav': KbAppNav,
  'page-header': KbPageHeader,
  'list': KbList,
  'table': KbTable,
  'detail': KbDetail,
  'empty-state': KbEmptyState,
  'row': KbRow,
  'custom': KbCustom,
}
const TOP = ['nav', 'app-nav']
const TITLES = ['hero', 'page-header']

const BARS = [...TOP, 'footer']
provide(SECTION_MAP, SECTIONS)

// What the page stacks, band by band. A flat page: its blocks, each one its own band. A page tree: its
// sections; a section that only holds a bar (navigation, footer) is that bar, which draws its own band.
interface Band { id: string, type: string, block?: KbBlock, section?: KbSectionNode }
const isLeaf = (node: KbNode): node is KbBlock => !('kind' in node)
const bands = computed<Band[]>(() => {
  if (!props.page.sections) return (props.page.blocks ?? []).map(block => ({ id: block.id, type: block.type, block }))
  return props.page.sections.map((section) => {
    const only = section.children?.length === 1 ? section.children[0] : undefined
    return only && isLeaf(only) && BARS.includes(only.type)
      ? { id: only.id, type: only.type, block: { ...only, settings: section.settings } }
      : { id: section.id, type: 'section', section }
  })
})
// The blocks and elements of the page, in reading order, whatever its shape.
function leavesOf(nodes: KbNode[]): KbBlock[] {
  return nodes.flatMap((node) => {
    if (isLeaf(node)) return [node]
    return leavesOf(node.kind === 'columns' ? (node.columns ?? []).flat() : node.children ?? [])
  })
}
const blocks = computed(() => bands.value.flatMap(band => (band.block ? [band.block] : leavesOf(band.section?.children ?? []))))
const titled = (block: KbBlock) => text(block.props, 'title') !== '' && !BARS.includes(block.type)

// Exactly one `h1`: the hero's or the page header's title, else the first title of the page (a block's, or a
// title element's).
provide(H1_BLOCK, computed(() =>
  (blocks.value.find(block => TITLES.includes(block.type) && titled(block))
    ?? blocks.value.find(block => titled(block) || (block.type === 'title' && text(block.props, 'text') !== '')))?.id,
))
provide(PAGE_PATH, computed(() => props.page.path))
// The first image of the page is its largest paint: that block loads it first.
provide(LEAD_IMAGE, computed(() =>
  blocks.value.find(block => typeof block.props?.image === 'object' && block.props.image !== null && 'src' in block.props.image)?.id,
))
const labels = useLabels()

// Landmarks, without changing the order: the leading navigation, the trailing footer, `main` between them.
const start = computed(() => {
  const index = bands.value.findIndex(band => !TOP.includes(band.type))
  return index === -1 ? bands.value.length : index
})
const end = computed(() => {
  let index = bands.value.length
  while (index > start.value && bands.value[index - 1]!.type === 'footer') index--
  return index
})
const top = computed(() => bands.value.slice(0, start.value))
const main = computed(() => bands.value.slice(start.value, end.value))
const bottom = computed(() => bands.value.slice(end.value))
const sidebar = computed(() => top.value.some(band => band.type === 'app-nav' && band.block?.variant !== 'topbar'))

const section = (block: KbBlock) => SECTIONS[block.type] ?? KbCustom
</script>

<template>
  <div
    class="kb-root @container"
    :data-kb-page="page.slug"
  >
    <a
      v-if="top.length && main.length"
      href="#kb-main"
      :class="cn('sr-only rounded-(--radius-md) bg-background px-4 py-2 font-medium text-foreground focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50', focusRing)"
    >{{ labels.skip }}</a>
    <div :class="sidebar && '@5xl:grid @5xl:grid-cols-[auto_minmax(0,1fr)] @5xl:items-start'">
      <component
        :is="section(band.block!)"
        v-for="band in top"
        :key="band.id"
        :block="band.block"
      />
      <div class="min-w-0">
        <main
          v-if="main.length"
          id="kb-main"
          tabindex="-1"
          class="outline-none"
        >
          <template
            v-for="band in main"
            :key="band.id"
          >
            <KbBand
              v-if="band.section"
              :section="band.section"
            />
            <component
              :is="section(band.block)"
              v-else-if="band.block"
              :block="band.block"
            />
          </template>
        </main>
        <component
          :is="section(band.block!)"
          v-for="band in bottom"
          :key="band.id"
          :block="band.block"
        />
      </div>
    </div>
  </div>
</template>
