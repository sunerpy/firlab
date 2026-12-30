<script setup lang="ts">
/** Keep the sample mounted behind the film. The only click that selects a cut and loads an MP4
 *  is the visitor's first play. Turning the device keeps the original element and progress. */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useData, withBase } from 'vitepress';
import { useHomeV3 } from '../useHome';

const { lang, isDark } = useData();
const home = useHomeV3();
const film = computed(() => home.value?.film);
const emit = defineEmits<{ watching: [active: boolean] }>();
const box = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const video = ref<HTMLVideoElement | null>(null);
const source = ref<{ src: string; poster?: string }>();
const failed = ref(false);
const tall = ref(false);
const paused = ref(false);
const closeLabel = computed(() => (lang.value === 'zh-CN' ? '返回封面' : 'Back to preview'));
const desktop = computed(() => home.value?.scenes.themes.items[isDark.value ? 1 : 0]?.image);

// Let a phone show the upright film at a readable size while keeping controls within reach.
function measure(): void {
  const frame = box.value;
  if (!frame || !tall.value) return;
  const top = Math.max(0, frame.getBoundingClientRect().top);
  frame.style.setProperty('--hp-film-top', Math.ceil(top) + 'px');
}

async function play(): Promise<void> {
  const data = film.value;
  if (!data || source.value) return;
  const upright = window.matchMedia('(max-width: 767px) and (orientation: portrait)').matches ? data.portrait : undefined;
  tall.value = !!upright;
  if (upright) {
    measure();
    window.addEventListener('resize', measure);
  }
  failed.value = false;
  paused.value = false;
  source.value = upright ?? data;
  emit('watching', true);
  await nextTick();
  const player = video.value;
  if (!player) return;
  player.focus({ preventScroll: true });
  // A browser may decline sound. Its play control remains available.
  try {
    await player.play();
  } catch {
    if (player === video.value && player.paused) paused.value = true;
  }
}

function stop(): void {
  if (!source.value) return;
  window.removeEventListener('resize', measure);
  video.value?.pause();
  source.value = undefined;
  tall.value = false;
  paused.value = false;
  box.value?.style.removeProperty('--hp-film-top');
  emit('watching', false);
}

function restore(): void {
  const focused = box.value?.contains(document.activeElement);
  stop();
  if (focused) void nextTick(() => trigger.value?.focus({ preventScroll: true }));
}

function broken(): void {
  if (!source.value) return;
  failed.value = true;
  restore();
}

function escape(): void {
  if (source.value && !document.fullscreenElement) restore();
}

defineExpose({ stop });
watch(() => film.value?.src, () => {
  failed.value = false;
  stop();
});
onBeforeUnmount(stop);
</script>

<template>
  <section v-if="film" id="film" class="hp-film" :aria-label="film.title">
    <div ref="box" class="hp-film-box" :class="{ 'is-upright': tall, 'is-paused': paused }" @keydown.esc="escape">
      <div v-show="!source" class="hp-film-preview">
        <img
          v-if="desktop"
          class="hp-film-cover"
          :src="withBase(desktop.src)"
          :width="desktop.width"
          :height="desktop.height"
          alt=""
          loading="eager"
          decoding="async"
          fetchpriority="high"
        />
        <slot />
        <button ref="trigger" class="hp-film-play" type="button" @click="play">
          <span class="hp-film-control">
            <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4.5a1 1 0 0 1 1.5-.86l12.55 7.48a1 1 0 0 1 0 1.76L7.5 20.36A1 1 0 0 1 6 19.5z" /></svg>
            {{ film.play }}
            <time datetime="PT1M20S">1:20</time>
          </span>
        </button>
      </div>
      <template v-if="source">
        <video
          ref="video"
          :src="withBase(source.src)"
          :poster="source.poster ? withBase(source.poster) : undefined"
          :aria-label="film.title"
          aria-describedby="hp-film-caption"
          controls
          playsinline
          tabindex="0"
          @play="paused = false"
          @pause="paused = true"
          @ended="restore"
          @error="broken"
        />
        <button class="hp-film-back" type="button" :aria-label="closeLabel" :title="closeLabel" @click="restore">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </template>
    </div>
    <p id="hp-film-caption" class="hp-sample-note">{{ film.caption }}</p>
    <p v-if="failed" class="hp-film-failed" role="status">{{ film.failed }}</p>
  </section>
  <slot v-else />
</template>
