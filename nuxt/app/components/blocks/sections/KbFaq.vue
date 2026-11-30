<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight, Plus } from 'lucide-vue-next'
import KbLink from '../KbLink.vue'
import KbSectionHeader from '../KbSectionHeader.vue'
import { useVariant } from '../lib/block'
import { items, lines, link, text } from '../lib/fields'
import type { KbBlock } from '../lib/types'
import { cn, focusRing, textLink, touchTarget } from '../lib/utils'
import KbSection from './KbSection.vue'

// Native `details`: closed answers stay findable in the page, the keyboard works without script. Answers open
// independently: an exclusive accordion closes what the reader was reading and shifts the page. The
// question is not a heading (screen readers drop a heading inside `summary`); the marker sits before it.
const props = defineProps<{
  block: KbBlock
}>()

const variant = useVariant(() => props.block, ['accordion', 'columns'])
const list = computed(() => items(props.block.props, 'items').filter(item => text(item, 'question')))
const contact = computed(() => link(props.block.props, 'contact'))
</script>

<template>
  <KbSection
    :block="block"
    :data-kb-variant="variant"
  >
    <div :class="cn('flex flex-col gap-10', variant === 'accordion' && 'mx-auto max-w-3xl')">
      <KbSectionHeader
        :block="block"
        :center="variant === 'accordion'"
      />
      <div
        v-if="list.length"
        :class="variant === 'columns' ? 'grid items-start gap-x-10 @3xl:grid-cols-2' : 'flex flex-col'"
      >
        <details
          v-for="(item, index) in list"
          :key="index"
          data-kb-field="items"
          :data-kb-item="index"
          :open="block.options?.open === 'first' && index === 0"
          class="group border-b border-border"
        >
          <summary :class="cn('flex cursor-pointer list-none items-start gap-3 rounded-(--radius-sm) py-4 font-medium [&::-webkit-details-marker]:hidden', focusRing, touchTarget)">
            <Plus
              v-if="block.options?.marker === 'plus'"
              class="mt-1 size-4 shrink-0 text-muted-foreground duration-(--duration-fast) ease-(--easing) group-open:rotate-45 motion-safe:transition-transform"
              aria-hidden="true"
            />
            <ChevronRight
              v-else
              class="mt-1 size-4 shrink-0 text-muted-foreground duration-(--duration-fast) ease-(--easing) group-open:rotate-90 motion-safe:transition-transform rtl:rotate-180 rtl:group-open:rotate-90"
              aria-hidden="true"
            />
            <span data-kb-field="question">{{ text(item, 'question') }}</span>
          </summary>
          <div
            v-if="text(item, 'answer')"
            data-kb-field="answer"
            class="flex max-w-prose flex-col gap-3 pb-5 ps-7 text-muted-foreground"
          >
            <p
              v-for="(paragraph, at) in lines(text(item, 'answer'))"
              :key="at"
            >
              {{ paragraph }}
            </p>
          </div>
        </details>
      </div>
      <KbLink
        v-if="contact"
        :href="contact.href"
        data-kb-field="contact"
        :class="cn('w-fit font-medium pointer-coarse:min-h-11', textLink, variant === 'accordion' && 'mx-auto')"
      >
        {{ contact.label }}
      </KbLink>
    </div>
  </KbSection>
</template>
