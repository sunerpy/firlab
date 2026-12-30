<script setup lang="ts">
/** Three neighbouring keys (`home.ways`): a close picture of them, and for each way to speak what
 *  to press and what comes out. The picture shows the keys that are pressed. */
import { computed } from 'vue';
import { withBase } from 'vitepress';
import { heading, inline } from '../inline';
import { useHomeV3 } from '../useHome';
import OverlayPicture from './OverlayPicture.vue';
import { useTabs } from './tabs';

const home = useHomeV3();
const band = computed(() => home.value?.ways);
const { current, tab, panel } = useTabs(() => band.value?.items.length ?? 0);
</script>

<template>
  <section v-if="band" class="hp-wrap hp-band hp-ways" aria-labelledby="hp-ways-title">
    <div class="hp-ways-picture" role="img" :aria-label="band.alt">
      <template v-for="(item, i) in band.items" :key="item.way">
        <img
          v-for="theme in ['light', 'dark']"
          :key="theme"
          :class="[`vt-only-${theme}`, { 'is-on': current === i }]"
          :src="withBase(`/keyboard/way-${item.way}-${theme}.webp`)"
          width="1920"
          height="1280"
          alt=""
          loading="lazy"
          decoding="async"
        />
      </template>
    </div>
    <div class="hp-ways-words">
      <h2 id="hp-ways-title" v-html="heading(band.title)" />
      <div class="hp-tabs" role="tablist" :aria-label="band.label">
        <button v-for="(item, i) in band.items" :key="item.way" v-bind="tab(i)">{{ item.name }}</button>
      </div>
      <div class="hp-ways-panels">
        <div v-for="(item, i) in band.items" :key="item.way" v-bind="panel(i)">
          <p>{{ item.text }}</p>
          <OverlayPicture :overlay="item.done" />
        </div>
      </div>
    </div>
    <p v-if="band.note" class="hp-note" v-html="inline(band.note, withBase)" />
  </section>
</template>
