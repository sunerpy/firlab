<script setup lang="ts">
/** One sentence and what each preset makes of it (`home.presets`), then the presets that follow
 *  the application. */
import { computed } from 'vue';
import { heading } from '../inline';
import { useHomeV3 } from '../useHome';
import MarkList from './MarkList.vue';
import { useTabs } from './tabs';

const home = useHomeV3();
const band = computed(() => home.value?.presets);
const { tab, panel } = useTabs(() => band.value?.outputs.length ?? 0);
/** A list stays a list: each line that starts with a dash is an item. */
const items = (text: string): string[] | undefined => (text.startsWith('- ') ? text.split('\n').map((line) => line.replace(/^- /, '')) : undefined);
</script>

<template>
  <section v-if="band" class="hp-wrap hp-band hp-presets" aria-labelledby="hp-presets-title">
    <h2 id="hp-presets-title" v-html="heading(band.title)" />
    <p class="hp-lead">{{ band.intro }}</p>
    <p class="hp-presets-said"><span class="hp-label">{{ band.saidLabel }}</span>{{ band.said }}</p>
    <div class="hp-caps" role="tablist" :aria-label="band.label">
      <button v-for="(output, i) in band.outputs" :key="output.name" class="hp-cap" v-bind="tab(i)">{{ output.name }}</button>
    </div>
    <div v-for="(output, i) in band.outputs" :key="output.name" class="hp-output" v-bind="panel(i)">
      <p class="hp-label">{{ output.label }}</p>
      <ul v-if="items(output.text)" :lang="output.lang">
        <li v-for="item in items(output.text)" :key="item">{{ item }}</li>
      </ul>
      <p v-else class="hp-output-text" :lang="output.lang">{{ output.text }}</p>
    </div>
    <div class="hp-columns hp-columns-3">
      <div v-for="scene in band.scenes" :key="scene.title">
        <h3>{{ scene.title }}</h3>
        <p>{{ scene.text }}</p>
        <MarkList :apps="scene.apps" />
      </div>
    </div>
    <p v-if="band.note" class="hp-note">{{ band.note }}</p>
  </section>
</template>
