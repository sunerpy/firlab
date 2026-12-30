<script setup lang="ts">
/** A scene with one take: the overlay while speaking, then the same with the text it inserted. On
 *  the stage the second replaces the first once the scene is on; in the list both are shown. */
import { ref, watch } from 'vue';
import type { SceneTake } from '../../data/home-schema';
import { heading } from '../inline';
import OverlayPicture from './OverlayPicture.vue';
import StruckText from './StruckText.vue';

const props = defineProps<{ scene: SceneTake; labels: { live: string; done: string }; staged: boolean; on: boolean }>();

const live = ref<InstanceType<typeof OverlayPicture> | null>(null);
watch(
  () => props.staged && props.on,
  (on) => {
    if (on) live.value?.wave?.play(500, 3500);
    else live.value?.wave?.rest();
  },
  { flush: 'post' },
);
</script>

<template>
  <article>
    <h2 v-html="heading(scene.title)" />
    <p class="hp-lead">{{ scene.text }}</p>
    <div class="hp-turn">
      <p class="hp-turn-said"><StruckText :text="scene.said" /></p>
      <div class="hp-turn-live">
        <p class="hp-label">{{ labels.live }}</p>
        <OverlayPicture ref="live" :overlay="scene.live" :manual="staged" />
      </div>
      <div class="hp-turn-done">
        <p class="hp-label">{{ labels.done }}</p>
        <OverlayPicture :overlay="scene.done" />
      </div>
    </div>
  </article>
</template>
