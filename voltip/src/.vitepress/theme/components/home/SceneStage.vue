<script setup lang="ts">
/**
 * Four scenes (`home.scenes`): asking and changing selected text, translating, coding agents and
 * the themes. On a wide screen that allows motion the band stays in place while the page scrolls
 * past it and shows one scene after another, with a key for each under it; everywhere else the
 * scenes simply follow each other.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import VtImg from '../VtImg.vue';
import { heading } from '../inline';
import { useHomeV3 } from '../useHome';
import OverlayPicture from './OverlayPicture.vue';
import SceneTake from './SceneTake.vue';
import { useMedia } from './motion';

const home = useHomeV3();
const band = computed(() => home.value?.scenes);
const names = computed(() => (band.value ? [band.value.ask, band.value.translate, band.value.agents, band.value.themes].map((scene) => scene.name) : []));
const staged = useMedia('(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)');
const current = ref(0);
const section = ref<HTMLElement | null>(null);
const marks = ref<HTMLElement[]>([]);
const shows = (i: number): boolean => !staged.value || current.value === i;

let observer: IntersectionObserver | undefined;
onMounted(() => {
  // Each mark is as tall as its scene lasts; the one across the middle of the window is on.
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) current.value = Number((entry.target as HTMLElement).dataset.scene);
    },
    { rootMargin: '-50% 0px -50% 0px' },
  );
});
watch(
  staged,
  (on) => {
    if (on) for (const mark of marks.value) observer?.observe(mark);
  },
  { flush: 'post' },
);
onBeforeUnmount(() => observer?.disconnect());

/** Each scene lasts this share of the window's height (--hp-scene-lasts in styles/page.css). */
const LASTS = 0.9;
function go(i: number): void {
  if (!section.value) return;
  // Where the stage has come to rest under the nav bar, and then as many scenes further.
  const top = window.scrollY + section.value.getBoundingClientRect().top - parseFloat(getComputedStyle(section.value).scrollMarginTop);
  window.scrollTo({ top: Math.round(top + i * LASTS * window.innerHeight), behavior: 'smooth' });
}
</script>

<template>
  <section v-if="band" ref="section" class="hp-scenes" :class="{ 'is-staged': staged }" :aria-label="band.label" :style="{ '--scenes': names.length }">
    <div class="hp-stage">
      <article class="hp-scene" :class="{ 'is-on': shows(0) }">
        <h2 v-html="heading(band.ask.title)" />
        <p class="hp-lead">{{ band.ask.text }}</p>
        <div class="hp-cases">
          <div v-for="item in band.ask.cases" :key="item.label">
            <p class="hp-label">{{ item.label }}</p>
            <p class="hp-selection" :class="{ 'is-code': item.code }"><mark>{{ item.selection }}</mark></p>
            <OverlayPicture :overlay="item.done" />
          </div>
        </div>
      </article>
      <SceneTake class="hp-scene" :class="{ 'is-on': shows(1) }" :scene="band.translate" :labels="band.labels" :staged="staged" :on="current === 1" />
      <SceneTake class="hp-scene" :class="{ 'is-on': shows(2) }" :scene="band.agents" :labels="band.labels" :staged="staged" :on="current === 2" />
      <article class="hp-scene" :class="{ 'is-on': shows(3) }">
        <h2 v-html="heading(band.themes.title)" />
        <p class="hp-lead">{{ band.themes.text }}</p>
        <ul class="hp-deck" tabindex="0" :aria-label="band.themes.name">
          <li v-for="(theme, i) in band.themes.items" :key="theme.name" :style="{ '--i': i }">
            <VtImg :img="theme.image" />
            <span>{{ theme.name }}</span>
          </li>
        </ul>
      </article>
      <div v-if="staged" class="hp-scene-keys" role="group" :aria-label="band.label">
        <button v-for="(name, i) in names" :key="name" class="hp-cap" type="button" :aria-current="current === i ? 'true' : undefined" @click="go(i)">{{ name }}</button>
      </div>
    </div>
    <template v-if="staged"><i v-for="(name, i) in names" :key="name" ref="marks" class="hp-scene-mark" :data-scene="i" :style="{ '--i': i }" /></template>
  </section>
</template>
