<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { headingId, searchBook, sectionsOf } from './book-search'
import { renderTable } from './book-table'
import { sampleSlugIn } from './content/examples'

interface Chapter { slug: string; title: string; source: string }

const chapterSources = import.meta.glob<string>('../docs/book/*.md', { query: '?raw', import: 'default', eager: true })
const chapters: Chapter[] = Object.entries(chapterSources)
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([path, source]) => ({
    slug: path.split('/').pop()!.replace(/\.md$/, ''),
    title: source.match(/^# (.+)/m)![1].trim(),
    source,
  }))
const imageUrls = import.meta.glob<string>(['../docs/book/charts/*.svg', '../docs/book/diagrams/*.svg'], { query: '?url', import: 'default', eager: true })
const route = useRoute()
const router = useRouter()

// An unknown or missing chapter in the address shows the first chapter.
const selectedSlug = computed(() => chapters.find(chapter => chapter.slug === route.params.slug)?.slug ?? chapters[0].slug)
const chapterPath = (slug: string) => `/book/${slug}`
// A sample product opens in the builder, here rather than on the published site.
const samplePath = (slug: string) => ({ path: '/', query: { example: slug } })
const selectedChapter = computed(() => chapters.find(chapter => chapter.slug === selectedSlug.value)!)
const selectedIndex = computed(() => chapters.indexOf(selectedChapter.value))

// On a narrow screen the contents sit above the chapter, so they start folded and fold again when a chapter opens,
// and a link to a chapter shows the chapter first. On a wide screen they sit beside it and stay open.
const narrowScreen = window.matchMedia('(max-width: 760px)')
const contentsOpen = ref(!narrowScreen.matches)
const fitContents = () => { contentsOpen.value = !narrowScreen.matches }
watch(selectedSlug, () => { if (narrowScreen.matches) contentsOpen.value = false })

const escapeHtml = (value: string) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;')

// A link to a chapter can name one of its headings: 05-underliers.md#a-rate.
const inlineMarkdown = (value: string) => escapeHtml(value)
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text: string, href: string) => {
    const [, chapter, hash = ''] = href.match(/^([\w-]+)\.md(#[\w-]+)?$/) ?? []
    if (chapter) return `<a href="${router.resolve(chapterPath(chapter) + hash).href}" data-chapter="${chapter}" data-hash="${hash}">${text}</a>`
    return sampleSlugIn(href)
      ? `<a href="${router.resolve(samplePath(sampleSlugIn(href)!)).href}" data-sample="${sampleSlugIn(href)}">${text}</a>`
      : `<a href="${href}">${text}</a>`
  })
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/`([^`]+)`/g, '<code>$1</code>')

const plainHeading = (heading: string) => heading.replace(/[*`]/g, '')

const renderMarkdown = (source: string) => {
  const lines = source.replaceAll('\r\n', '\n').split('\n')
  const output: string[] = []
  let paragraph: string[] = []
  let list: string[] = []
  let code: string[] | null = null
  let table: string[] = []

  const flushTable = () => {
    // Lines that are not a table, such as a stray row, are shown as text.
    if (table.length) output.push(renderTable(table, inlineMarkdown) ?? `<p>${inlineMarkdown(table.join(' '))}</p>`)
    table = []
  }
  const flushParagraph = () => {
    if (paragraph.length) output.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`)
    paragraph = []
  }
  const flushList = () => {
    if (list.length) output.push(`<ul>${list.map(item => `<li>${inlineMarkdown(item)}</li>`).join('')}</ul>`)
    list = []
  }
  const flushCode = () => {
    if (code) output.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
    code = null
  }

  for (const line of lines) {
    if (table.length && !/^\|/.test(line.trim())) flushTable()
    const image = line.trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/)
    if (!code && image) {
      flushParagraph(); flushList()
      const url = imageUrls[`../docs/book/${image[2]}`]
      if (url) output.push(`<figure class="book-figure"><div class="book-figure-scroll"><img src="${url}" alt="${escapeHtml(image[1])}"></div><figcaption>${inlineMarkdown(image[1])}</figcaption></figure>`)
    } else if (/^```/.test(line.trim())) {
      flushParagraph(); flushList()
      if (code) flushCode(); else code = []
    } else if (code) {
      code.push(line)
    } else if (/^\|/.test(line.trim())) {
      flushParagraph(); flushList(); table.push(line.trim())
    } else if (/^### /.test(line)) {
      flushParagraph(); flushList(); output.push(`<h3 id="${headingId(plainHeading(line.slice(4)))}">${inlineMarkdown(line.slice(4))}</h3>`)
    } else if (/^## /.test(line)) {
      flushParagraph(); flushList(); output.push(`<h2 id="${headingId(plainHeading(line.slice(3)))}">${inlineMarkdown(line.slice(3))}</h2>`)
    } else if (/^# /.test(line)) {
      flushParagraph(); flushList(); output.push(`<h1>${inlineMarkdown(line.slice(2))}</h1>`)
    } else if (/^- /.test(line)) {
      flushParagraph(); list.push(line.slice(2))
    } else if (!line.trim()) {
      flushParagraph(); flushList()
    } else if (list.length) {
      list[list.length - 1] += ` ${line.trim()}`
    } else {
      paragraph.push(line.trim())
    }
  }
  flushParagraph(); flushList(); flushTable(); flushCode()
  return output.join('\n')
}

const renderedChapter = computed(() => renderMarkdown(selectedChapter.value.source))

// A link to another chapter's file, as GitHub shows it, opens that chapter here, and a link to a sample opens it in the builder.
const followChapterLink = (event: MouseEvent) => {
  const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-chapter], a[data-sample]')
  const { chapter: slug, hash, sample } = link?.dataset ?? {}
  if (sample) {
    event.preventDefault()
    router.push(samplePath(sample))
    return
  }
  if (!slug || !chapters.some(chapter => chapter.slug === slug)) return
  event.preventDefault()
  router.push({ path: chapterPath(slug), hash })
}

const sections = chapters.flatMap(chapter => sectionsOf(chapter.slug, chapter.title, chapter.source))
const query = ref('')
const searchBox = ref<HTMLInputElement | null>(null)
const hits = computed(() => searchBook(sections, query.value))

// A result opens its chapter and scrolls to its heading.
const openHit = async (chapter: string, id: string) => {
  await router.push({ path: chapterPath(chapter), hash: id ? `#${id}` : '' })
  query.value = ''
}

// "/" focuses the search box, unless the reader is typing somewhere.
const focusSearch = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement
  if (event.key !== '/' || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable) return
  event.preventDefault()
  searchBox.value?.focus()
}
onMounted(() => {
  window.addEventListener('keydown', focusSearch)
  narrowScreen.addEventListener('change', fitContents)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', focusSearch)
  narrowScreen.removeEventListener('change', fitContents)
})
</script>

<template>
  <main class="book-shell">
    <div class="book-layout">
      <aside class="book-nav" aria-label="Book chapters">
        <p class="book-kicker">The SPIRe learning book</p>
        <input ref="searchBox" v-model="query" class="book-search" type="search" placeholder="Search the book (press /)" aria-label="Search the book" @keydown.esc="query = ''" />
        <ul v-if="query.trim()" class="book-results" aria-label="Search results">
          <li v-for="hit in hits" :key="hit.section.chapter + hit.section.id">
            <a :href="router.resolve(chapterPath(hit.section.chapter)).href + (hit.section.id ? '#' + hit.section.id : '')" @click.prevent="openHit(hit.section.chapter, hit.section.id)">
              <b>{{ hit.section.heading }}</b>
              <small>{{ hit.section.chapterTitle }}</small>
              <span>{{ hit.snippet }}</span>
            </a>
          </li>
          <li v-if="!hits.length" class="book-no-results">Nothing in the book matches “{{ query.trim() }}”.</li>
        </ul>
        <details v-else class="book-contents" :open="contentsOpen" @toggle="contentsOpen = ($event.target as HTMLDetailsElement).open">
        <summary>Contents <span>· {{ selectedIndex + 1 }} of {{ chapters.length }}</span></summary>
        <h2>Contents</h2>
        <RouterLink v-for="(chapter, index) in chapters" :key="chapter.slug" :to="chapterPath(chapter.slug)" :class="{ active: chapter.slug === selectedSlug }" :aria-current="chapter.slug === selectedSlug ? 'page' : undefined">
          {{ index + 1 }}. {{ chapter.title }}
        </RouterLink>
        </details>
      </aside>
      <div>
        <article class="book-article" v-html="renderedChapter" @click="followChapterLink" />
        <nav class="book-pagination" aria-label="Adjacent chapters">
          <RouterLink v-if="selectedIndex > 0" :to="chapterPath(chapters[selectedIndex - 1].slug)">← {{ chapters[selectedIndex - 1].title }}</RouterLink>
          <RouterLink v-if="selectedIndex < chapters.length - 1" class="next" :to="chapterPath(chapters[selectedIndex + 1].slug)">{{ chapters[selectedIndex + 1].title }} →</RouterLink>
        </nav>
      </div>
    </div>
    <footer class="book-footer">Synthetic examples · Public concepts · Not investment advice</footer>
  </main>
</template>
