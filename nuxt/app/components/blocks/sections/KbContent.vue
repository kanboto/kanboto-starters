<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import KbAction from '../KbAction.vue'
import KbImage from '../KbImage.vue'
import KbLink from '../KbLink.vue'
import KbSectionHeader from '../KbSectionHeader.vue'
import { useLeadImage, useVariant } from '../lib/block'
import { image, lines, link, text } from '../lib/fields'
import type { KbBlock } from '../lib/types'
import { cn, textLink } from '../lib/utils'
import KbSection from './KbSection.vue'

const props = defineProps<{
  block: KbBlock
}>()

const variant = useVariant(() => props.block, ['text', 'media-right', 'media-left'])
const fields = computed(() => props.block.props)
const picture = computed(() => (variant.value === 'text' ? undefined : image(fields.value, 'image')))
const paragraphs = computed(() => lines(text(fields.value, 'body')))
const more = computed(() => link(fields.value, 'link'))
const lead = useLeadImage(() => props.block)
// `options.split`: the share of the row the image takes, whichever side it stands on.
const SPLITS: Record<string, Record<string, string>> = {
  'media-right': { half: '@4xl:grid-cols-2', small: '@4xl:grid-cols-[3fr_2fr]', large: '@4xl:grid-cols-[2fr_3fr]' },
  'media-left': { half: '@4xl:grid-cols-2', small: '@4xl:grid-cols-[2fr_3fr]', large: '@4xl:grid-cols-[3fr_2fr]' },
}
const split = computed(() => SPLITS[variant.value]?.[props.block.options?.split ?? 'half'] ?? '@4xl:grid-cols-2')
// `options.mobile`: which of the text and the image comes first once they stack. `auto` keeps the order of
// the row.
const imageOrder = computed(() => {
  const wanted = props.block.options?.mobile
  if (wanted === 'image' && variant.value === 'media-right') return 'order-first @4xl:order-none'
  if (wanted === 'text' && variant.value === 'media-left') return 'order-last @4xl:order-none'
  return ''
})
const caption = computed(() => text(fields.value, 'caption'))
</script>

<template>
  <KbSection
    :block="block"
    :data-kb-variant="variant"
  >
    <div :class="picture ? cn('grid gap-10 @4xl:gap-16', split, block.options?.valign === 'start' ? 'items-start' : 'items-center') : 'mx-auto max-w-prose'">
      <figure
        v-if="picture && variant === 'media-left'"
        :class="cn('flex flex-col gap-3', imageOrder)"
      >
        <KbImage
          :image="picture"
          :priority="lead"
        />
        <figcaption
          v-if="caption"
          data-kb-field="caption"
          class="text-sm text-muted-foreground"
        >
          {{ caption }}
        </figcaption>
      </figure>
      <div class="flex flex-col gap-6">
        <KbSectionHeader :block="block" />
        <div
          v-if="paragraphs.length"
          data-kb-field="body"
          class="flex max-w-prose flex-col gap-4 text-muted-foreground"
        >
          <p
            v-for="(paragraph, index) in paragraphs"
            :key="index"
          >
            {{ paragraph }}
          </p>
        </div>
        <KbAction
          v-if="block.options?.link === 'button'"
          :link="more"
          field="link"
          class="w-fit"
        />
        <KbLink
          v-else-if="more"
          :href="more.href"
          data-kb-field="link"
          :class="cn('inline-flex w-fit items-center gap-2 font-medium pointer-coarse:min-h-11', textLink)"
        >
          {{ more.label }}
          <ArrowRight
            class="size-4"
            aria-hidden="true"
          />
        </KbLink>
      </div>
      <figure
        v-if="picture && variant === 'media-right'"
        :class="cn('flex flex-col gap-3', imageOrder)"
      >
        <KbImage
          :image="picture"
          :priority="lead"
        />
        <figcaption
          v-if="caption"
          data-kb-field="caption"
          class="text-sm text-muted-foreground"
        >
          {{ caption }}
        </figcaption>
      </figure>
    </div>
  </KbSection>
</template>
