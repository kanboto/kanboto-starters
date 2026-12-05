<script setup lang="ts">
// The starter's only page, a placeholder: replace it with the site's own home page.
const { appName } = useRuntimeConfig().public
const description = `${appName} is on its way.`

useSeoMeta({
  title: appName,
  description,
  ogTitle: appName,
  ogDescription: description,
})
</script>

<template>
  <main class="mx-auto grid min-h-dvh max-w-2xl content-center gap-4 px-6">
    <h1 class="text-4xl">
      {{ appName }}
    </h1>
    <p class="text-muted-foreground">
      {{ description }}
    </p>
  </main>
</template>
