<script setup lang="ts">
import { computed } from 'vue'
import KbImage from '../KbImage.vue'
import KbSectionHeader from '../KbSectionHeader.vue'
import { itemToneClass, useVariant } from '../lib/block'
import { flag, image, items, text } from '../lib/fields'
import type { KbBlock } from '../lib/types'
import { cn } from '../lib/utils'
import { Card } from '../ui/card'
import KbSection from './KbSection.vue'

const props = defineProps<{
  block: KbBlock
}>()

const variant = useVariant(() => props.block, ['grid', 'single'])
const list = computed(() => items(props.block.props, 'items').filter(item => text(item, 'quote')))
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
      <div
        v-if="list.length"
        :class="variant === 'grid' ? 'grid gap-6 @3xl:grid-cols-[repeat(auto-fit,minmax(min(100%,calc(var(--spacing)*64)),1fr))]' : 'mx-auto flex max-w-3xl flex-col gap-12'"
      >
        <component
          :is="variant === 'grid' ? Card : 'figure'"
          v-for="(item, index) in list"
          :key="index"
          as="figure"
          data-kb-field="items"
          :data-kb-item="index"
          :class="variant === 'grid' ? cn('justify-between gap-6', flag(item, 'featured') && 'outline-2 -outline-offset-2 outline-primary', itemToneClass(item)) : 'flex flex-col items-center gap-6 text-center'"
        >
          <blockquote
            data-kb-field="quote"
            :class="variant === 'grid' ? 'text-base' : 'font-(family-name:--font-display) text-xl leading-tight @3xl:text-2xl'"
          >
            <p>{{ text(item, 'quote') }}</p>
          </blockquote>
          <figcaption
            v-if="text(item, 'author') || text(item, 'role')"
            :class="cn('flex items-center gap-3 text-sm', variant === 'single' && 'flex-col')"
          >
            <KbImage
              v-if="image(item, 'avatar')"
              :image="{ ...image(item, 'avatar')!, ratio: '1:1' }"
              field="avatar"
              sizes="96px"
              class="size-10 shrink-0 rounded-full border-0 p-0 [&>span]:hidden"
            />
            <span class="flex flex-col">
              <span
                v-if="text(item, 'author')"
                data-kb-field="author"
                class="font-semibold"
              >{{ text(item, 'author') }}</span>
              <span
                v-if="text(item, 'role')"
                data-kb-field="role"
                class="text-muted-foreground"
              >{{ text(item, 'role') }}</span>
            </span>
          </figcaption>
        </component>
      </div>
    </div>
  </KbSection>
</template>
