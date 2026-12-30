<script setup lang="ts">
/** Prompts for coding agents (`home.prompts`): what was said on the left, what was written on the
 *  right, then what else helps there. */
import { computed } from 'vue';
import { withBase } from 'vitepress';
import VtIcon from '../VtIcon.vue';
import { coded, heading } from '../inline';
import { useHomeV3 } from '../useHome';
import MarkList from './MarkList.vue';

const home = useHomeV3();
const band = computed(() => home.value?.prompts);
</script>

<template>
  <section v-if="band" class="hp-wrap hp-band hp-prompts" aria-labelledby="hp-prompts-title">
    <h2 id="hp-prompts-title" v-html="heading(band.title)" />
    <p class="hp-lead">{{ band.intro }}</p>
    <div v-for="example in band.examples" :key="example.said" class="hp-prompt">
      <div>
        <p class="hp-label">{{ band.labels.said }}</p>
        <p class="hp-prompt-said">{{ example.said }}</p>
      </div>
      <div>
        <p class="hp-label">{{ example.label }}</p>
        <div class="hp-prompt-written">
          <p v-html="coded(example.written)" />
          <ol v-if="example.list">
            <li v-for="item in example.list" :key="item">{{ item }}</li>
          </ol>
        </div>
      </div>
    </div>
    <div class="hp-prompt-foot">
      <div v-for="column in band.columns" :key="column.title">
        <h3>{{ column.title }}</h3>
        <p>{{ column.text }}</p>
        <MarkList v-if="column.apps" :apps="column.apps" />
        <a v-if="column.link" class="hp-more" :href="withBase(column.link)">{{ column.linkText }}<VtIcon name="arrow" /></a>
      </div>
    </div>
    <p v-if="band.note" class="hp-note">{{ band.note }}</p>
  </section>
</template>
