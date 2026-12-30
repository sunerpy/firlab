<script setup lang="ts">
/**
 * The first band (`home.polish`): a sentence as people say it, with its fillers and its change of
 * mind, beside the clean one that is written. Once it comes into view the strokes are drawn one
 * after another and the written sentence follows; without scripts and with reduced motion both are
 * simply there.
 */
import { computed, onMounted, ref } from 'vue';
import { withBase } from 'vitepress';
import { heading, inline, struck } from '../inline';
import { useHomeV3 } from '../useHome';
import StruckText from './StruckText.vue';
import { lessMotion, useSeen } from './motion';

const home = useHomeV3();
const band = computed(() => home.value?.polish);
const strokes = computed(() => struck(band.value?.said ?? '').filter((part) => part.gone).length);

const pair = ref<HTMLElement | null>(null);
/** Before the strokes: only when they can still be seen being drawn. */
const waiting = ref(false);
onMounted(() => {
  waiting.value = !lessMotion() && (pair.value?.getBoundingClientRect().top ?? 0) > window.innerHeight * 0.6;
});
useSeen(pair, () => (waiting.value = false), 0.5);
</script>

<template>
  <section v-if="band" class="hp-wrap hp-polish" aria-labelledby="hp-polish-title">
    <header>
      <h2 id="hp-polish-title" v-html="heading(band.title)" />
      <p class="hp-lead">{{ band.intro }}</p>
    </header>
    <div ref="pair" class="hp-polish-pair" :class="{ 'is-waiting': waiting }" :style="{ '--strokes': strokes }">
      <div class="hp-polish-said">
        <p class="hp-label">{{ band.labels.said }}</p>
        <p><StruckText :text="band.said" /></p>
      </div>
      <div class="hp-polish-written">
        <p class="hp-label">{{ band.labels.written }}</p>
        <p>{{ band.written }}<i class="hp-caret" aria-hidden="true" /></p>
      </div>
      <p class="hp-polish-tally">{{ band.tally }}</p>
    </div>
    <ul class="hp-polish-more">
      <li v-for="example in band.examples" :key="example.where">
        <h3>{{ example.where }}</h3>
        <p class="hp-polish-raw"><StruckText :text="example.said" /></p>
        <p class="hp-polish-out">{{ example.written }}</p>
      </li>
    </ul>
    <p v-if="band.note" class="hp-note" v-html="inline(band.note, withBase)" />
  </section>
</template>
