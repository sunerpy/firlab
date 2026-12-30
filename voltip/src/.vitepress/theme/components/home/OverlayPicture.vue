<script setup lang="ts">
/** The overlay as the app draws it: a picture of it, with the waveform live in its place while a
 *  take runs (OverlayWave.vue). */
import { computed, ref } from 'vue';
import type { Overlay } from '../../data/home-schema';
import VtImg from '../VtImg.vue';
import OverlayWave from './OverlayWave.vue';

const props = defineProps<{ overlay: Overlay; manual?: boolean }>();

/** The overlay is 440 px wide in the app; the capsule's waveform stands 7 px above its lower edge. */
const place = computed(() => {
  const height = (props.overlay.height * 440) / props.overlay.width;
  return { bottom: `${(7 / height) * 100}%` };
});
const wave = ref<InstanceType<typeof OverlayWave> | null>(null);
defineExpose({ wave });
</script>

<template>
  <span class="hp-overlay">
    <VtImg :img="{ src: overlay.src, dark: overlay.dark, width: overlay.width, height: overlay.height, alt: overlay.alt }" />
    <slot />
    <span v-if="overlay.wave" class="hp-overlay-wave" :style="place"><OverlayWave ref="wave" :mode="overlay.wave" :manual="manual" /></span>
  </span>
</template>
