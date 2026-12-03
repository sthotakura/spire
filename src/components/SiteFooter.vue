<script setup lang="ts">
const buildTimestampIso = __BUILD_TIMESTAMP__
const buildTimestamp = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
}).format(new Date(buildTimestampIso))
const buildCommit = __BUILD_COMMIT__
</script>

<template>
  <footer class="site-footer">
    Built by <a href="https://www.linkedin.com/in/sureshthotakura/" target="_blank" rel="noopener noreferrer">Suresh Thotakura</a>
    <span aria-hidden="true">·</span>
    Build: <time :datetime="buildTimestampIso">{{ buildTimestamp }} UTC</time>
    <span aria-hidden="true">·</span>
    Commit: <a :href="`https://github.com/sthotakura/spire/commit/${buildCommit}`" target="_blank" rel="noopener noreferrer"><code>{{ buildCommit.slice(0, 7) }}</code></a>
  </footer>
</template>
