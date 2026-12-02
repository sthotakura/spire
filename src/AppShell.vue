<script setup lang="ts">
import { KeepAlive } from 'vue'
import { RouterView } from 'vue-router'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import { builderKey } from './start-over'
</script>

<template>
  <SiteHeader />
  <!-- Keep the builder alive so the reader's terms survive a visit to the book. Start over changes the key, which unmounts the kept
       builder and mounts a new one. -->
  <RouterView v-slot="{ Component }">
    <KeepAlive :key="builderKey" include="App">
      <component :is="Component" />
    </KeepAlive>
  </RouterView>
  <SiteFooter />
</template>
