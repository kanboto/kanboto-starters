<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed, inject } from 'vue'
import KbImage from '../KbImage.vue'
import { backdropClass, containerClass, densityClass, EMBEDDED, toneClass } from '../lib/block'
import { image } from '../lib/fields'
import type { KbBlock } from '../lib/types'
import { cn } from '../lib/utils'

// The wrapper of every section: what the workshop reads (`data-kb-block`, `data-kb-type`) and the block's
// settings (tone, decoration, density, width). A background image (`props.background`) lies under a veil of
// the tone's colour, so the text keeps its contrast whatever the picture. `bare` leaves spacing and width to
// the section (the navigation bars). In a page tree, the band is the section node's (`band`): a block under it
// keeps its markers and its content, and leaves ground, spacing and width to that section.
const props = withDefaults(defineProps<{
  block: KbBlock
  as?: string
  bare?: boolean
  band?: boolean
  class?: HTMLAttributes['class']
}>(), {
  as: 'section',
})

const embedded = inject(EMBEDDED, false) && !props.band && !props.bare
const background = computed(() => (props.bare || embedded ? undefined : image(props.block.props, 'background')))
// `settings.veil`: the lighter the veil, the more the picture shows, and the less contrast the text keeps.
const VEILS: Record<string, string> = {
  light: 'bg-background/65',
  medium: 'bg-background/80',
  strong: 'bg-background/92',
}
const veil = computed(() => VEILS[props.block.settings?.veil ?? 'medium'] ?? VEILS.medium)
</script>

<template>
  <div
    v-if="embedded"
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    :class="cn('min-w-0', props.class)"
  >
    <slot />
  </div>
  <component
    :is="as"
    v-else
    :data-kb-block="block.id"
    :data-kb-type="block.type"
    :class="cn('bg-background text-foreground', toneClass(block), !bare && backdropClass(block), !bare && densityClass(block), background && 'relative isolate overflow-clip', props.class)"
  >
    <template v-if="background">
      <KbImage
        :image="{ ...background, alt: '' }"
        field="background"
        sizes="100vw"
        class="absolute inset-0 -z-20 aspect-auto h-full rounded-none border-0"
      />
      <span
        :class="cn('absolute inset-0 -z-10', veil)"
        aria-hidden="true"
      />
    </template>
    <slot v-if="bare" />
    <div
      v-else
      :class="containerClass(block)"
    >
      <slot />
    </div>
  </component>
</template>
