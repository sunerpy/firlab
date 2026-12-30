<script setup lang="ts">
/**
 * The app's waveform, drawn by the app's own code (theme/wave/, synced from voltip) into the place
 * the picture of the overlay leaves free for it. At rest it shows one loud moment of the page's
 * recording. By itself it moves once, for less than five seconds, when it comes into view; a
 * component that runs it passes `manual` and calls `play`.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useData } from 'vitepress';
import { voice } from '../../keyboard/voice';
import type { WaveName } from '../../data/home-schema';
import { paintWave } from '../../wave/paint';
import { WAVE_HEIGHT, WAVE_WIDTH, sampleWave } from '../../wave/styles';
import { useHomeV3 } from '../useHome';
import { lessMotion, useSeen } from './motion';

const props = defineProps<{ mode: WaveName; manual?: boolean }>();
const RUN = 4600;

const { isDark } = useData();
const home = useHomeV3();
const recording = voice(home.value?.take.voice ?? 'en');
const canvas = ref<HTMLCanvasElement | null>(null);
let frame = 0;
let shown = recording.still;

function draw(ms: number): void {
  shown = ms;
  const target = canvas.value;
  const ctx = target?.getContext('2d');
  if (!target || !ctx || !target.clientWidth) return;
  const ratio = Math.min(3, window.devicePixelRatio || 1);
  const width = Math.round(target.clientWidth * ratio);
  if (target.width !== width) {
    target.width = width;
    target.height = Math.round((width * WAVE_HEIGHT) / WAVE_WIDTH);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.scale(target.width / WAVE_WIDTH, target.height / WAVE_HEIGHT);
  paintWave(ctx, sampleWave('heat', { history: recording.history, now: ms, mode: props.mode, theme: isDark.value ? 'dark' : 'light' }));
}

function stop(): void {
  cancelAnimationFrame(frame);
  frame = 0;
}

/** Runs a part of the recording once, then rests. `each` hears the time, `done` the end. */
function play(from: number, to: number, each?: (ms: number) => void, done?: () => void): void {
  stop();
  if (lessMotion()) {
    done?.();
    return;
  }
  const start = performance.now();
  const step = (now: number): void => {
    const ms = from + now - start;
    if (ms >= to) {
      stop();
      draw(recording.still);
      done?.();
      return;
    }
    draw(ms);
    each?.(ms);
    frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

defineExpose({ play, stop, rest: () => (stop(), draw(recording.still)) });

let sizes: ResizeObserver | undefined;
onMounted(() => {
  sizes = new ResizeObserver(() => draw(shown));
  if (canvas.value) sizes.observe(canvas.value);
});
onBeforeUnmount(() => {
  stop();
  sizes?.disconnect();
});
watch([isDark, () => props.mode], () => draw(shown), { flush: 'post' });
useSeen(canvas, () => {
  if (!props.manual) play(0, RUN);
}, 1);
</script>

<template>
  <canvas ref="canvas" class="hp-wave" aria-hidden="true" />
</template>
