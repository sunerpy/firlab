<script setup lang="ts">
/**
 * The top of the home page: the words (`hero`), the keyboard and one real dictation (`home.take`).
 * The black key is a button. Pressed, or by itself once shortly after the page opens, it runs the
 * dictation: the overlay's text appears word by word while its waveform and the keys follow the
 * recording's loudness; pressed again it ends with the text that was inserted. Right Alt does the
 * same, as in the app. The sample is silent. The longer film in FilmBand has its own player.
 *
 * The keyboard is drawn with WebGL 2 (theme/keyboard/) and only while something moves. Until it is
 * ready, and where WebGL 2 is missing, a still picture of the same view stands in its place. With
 * reduced motion nothing runs by itself and the key switches between the two states.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { useData, withBase } from 'vitepress';
import { createKeys, pose, type Key } from '../../keyboard/layout';
import { Keyboard } from '../../keyboard/renderer';
import { boxInStill, heroCamera } from '../../keyboard/views';
import { RESTING, voice } from '../../keyboard/voice';
import VtIcon from '../VtIcon.vue';
import { heading, isExternal } from '../inline';
import { useHomeV3 } from '../useHome';
import FilmBand from './FilmBand.vue';
import OverlayPicture from './OverlayPicture.vue';
import { lessMotion } from './motion';

interface HeroWords {
  text: string;
  tagline: string;
  actions: { theme: 'brand' | 'alt'; text: string; link: string }[];
}

const { frontmatter, isDark } = useData();
const home = useHomeV3();
const words = computed(() => frontmatter.value.hero as HeroWords);
// A narrow hero shows one line. A blank after the optional break keeps English words apart.
const title = computed(() => heading(words.value.text.replace(/,\n/g, ',\n ')));
const take = computed(() => home.value?.take);
const href = (link: string): string => (isExternal(link) ? link : withBase(link));

// ---- The dictation ----------------------------------------------------------------------------

const recording = voice(take.value?.voice ?? 'en');
/** How long after the page opens the dictation runs by itself. */
const OPENING = 1400;

const player = ref<InstanceType<typeof FilmBand> | null>(null);
const watching = ref(false);
const state = ref<'rest' | 'live' | 'done'>('rest');
/** The frame shown over the still picture; undefined = the still picture itself. */
const frame = ref<number>();
const frames = computed(() => take.value?.frames.at ?? []);
const film = computed(() => (take.value ? withBase(isDark.value ? take.value.frames.dark : take.value.frames.src) : ''));
const filmReady = ref(false);
/** The frames stand this many px apart in their file, so that none shows at its neighbour's edge. */
const GAP = 12;
const filmPlace = computed(() => {
  const count = frames.value.length + 1;
  const height = take.value?.still.height ?? 1;
  return { height: `${(count * 100 * (height + GAP)) / height}%`, transform: `translateY(${(-100 * (frame.value ?? 0)) / count}%)` };
});
const picture = ref<InstanceType<typeof OverlayPicture> | null>(null);
const hint = computed(() => take.value?.hints[state.value === 'rest' ? 'start' : state.value === 'live' ? 'stop' : 'again'] ?? '');
let ms = recording.still;
let opening: ReturnType<typeof setTimeout> | undefined;

async function load(): Promise<void> {
  const image = new Image();
  image.src = film.value;
  await image.decode().catch(() => undefined);
  filmReady.value = true;
}

function finish(): void {
  picture.value?.wave?.stop();
  state.value = 'done';
  frame.value = frames.value.length;
  target = pose(keys, RESTING.history, RESTING.still);
  wake();
}

async function start(): Promise<void> {
  state.value = 'live';
  await load();
  if (state.value !== 'live') return;
  hovered = undefined;
  frame.value = 0;
  ms = 0;
  wake();
  picture.value?.wave?.play(
    0,
    recording.length,
    (now) => {
      ms = now;
      frame.value = Math.max(0, frames.value.findLastIndex((at) => at * 1000 <= now));
    },
    finish,
  );
}

// Never run the automatic sample or the global key while the visitor watches the film.
function playerChanged(open: boolean): void {
  watching.value = open;
  if (!open) return;
  clearTimeout(opening);
  if (state.value === 'live') finish();
  leave();
}

async function press(): Promise<void> {
  // A deliberate press of the on-screen key switches back to the sample.
  player.value?.stop();
  clearTimeout(opening);
  if (state.value === 'live') finish();
  else if (!lessMotion()) await start();
  else {
    await load();
    finish();
  }
}

// ---- The keyboard -----------------------------------------------------------------------------

const hero = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const button = ref<HTMLButtonElement | null>(null);
const label = ref<HTMLElement | null>(null);
const keyboard = shallowRef<Keyboard>();
/** The button and its words stand on the key; until then they do not show. */
const placed = ref(false);
const keys = createKeys();
const main = keys.find((key) => key.role === 'main');
let target = pose(keys, RESTING.history, RESTING.still);
let hovered: Key | undefined;
let raf = 0;
let last = 0;
/** How far the main key goes down while it is held, and how far the pointer lifts one. */
const TRAVEL = 0.16;
const HOVER = 0.42;
/** The smallest side of something to press, in px. */
const TOUCH = 44;

const draw = (): void => keyboard.value?.draw(isDark.value ? 'dark' : 'light');

/** Moves every key a part of the way to where it belongs and draws; goes on while one still moves. */
function step(now: number): void {
  const passed = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  const live = state.value === 'live';
  if (live) target = pose(keys, recording.history, ms);
  let moving = live;
  keys.forEach((key, i) => {
    const height = (target[i] ?? key.height) - (key === main && live ? TRAVEL : 0);
    const lift = key === hovered && !live ? HOVER : 0;
    key.height += (height - key.height) * (1 - Math.exp(-passed * (live ? 26 : 7)));
    key.lift += (lift - key.lift) * (1 - Math.exp(-passed * 13));
    if (Math.abs(height - key.height) > 0.002 || Math.abs(lift - key.lift) > 0.002) moving = true;
  });
  draw();
  raf = moving ? requestAnimationFrame(step) : 0;
}

function wake(): void {
  if (!keyboard.value || raf || lessMotion()) return;
  last = performance.now();
  raf = requestAnimationFrame(step);
}

/** Puts the button on the main key and the words under it. */
function place(): void {
  if (!main || !button.value || !label.value || !canvas.value) return;
  const { clientWidth, clientHeight } = canvas.value;
  const box = keyboard.value?.boxOf(main) ?? boxInStill(main, clientWidth, clientHeight);
  const width = Math.max(TOUCH, box.width);
  const height = Math.max(TOUCH, box.height);
  const x = box.x + (box.width - width) / 2;
  const y = box.y + (box.height - height) / 2;
  Object.assign(button.value.style, { transform: `translate(${x}px, ${y}px)`, width: `${width}px`, height: `${height}px` });
  const half = label.value.offsetWidth / 2;
  const centre = Math.min(clientWidth - half - 8, Math.max(half + 8, x + width / 2));
  label.value.style.transform = `translate(${centre - half}px, ${y + height + 14}px)`;
  placed.value = true;
}

function point(event: PointerEvent): void {
  if (!keyboard.value || !canvas.value || state.value === 'live' || event.pointerType === 'touch') return;
  const { left, top } = canvas.value.getBoundingClientRect();
  const over = event.target instanceof Element && event.target.closest('a, .hp-take, .hp-film');
  const key = over ? undefined : keyboard.value.keyAt(event.clientX - left, event.clientY - top);
  if (key !== hovered) {
    hovered = key;
    wake();
  }
}
function leave(): void {
  hovered = undefined;
  wake();
}

/** Right Alt runs the dictation too, unless the reader is writing something. */
let inView = true;
function pressed(event: KeyboardEvent): void {
  const writing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]');
  if (event.code !== 'AltRight' || event.repeat || writing || watching.value || !inView) return;
  event.preventDefault();
  void press();
}
const released = (event: KeyboardEvent): void => {
  if (event.code === 'AltRight' && !watching.value && inView) event.preventDefault();
};

let sizes: ResizeObserver | undefined;
let views: IntersectionObserver | undefined;
function lost(): void {
  cancelAnimationFrame(raf);
  raf = 0;
  keyboard.value = undefined; // the still picture shows again
  place();
}

onMounted(() => {
  if (!take.value || !canvas.value || !hero.value) return;
  keys.forEach((key, i) => (key.height = target[i] ?? key.height));
  try {
    keyboard.value = new Keyboard(canvas.value, keys, { camera: heroCamera });
    canvas.value.addEventListener('webglcontextlost', lost);
  } catch {
    keyboard.value = undefined; // the still picture stays
  }
  // Draws the first time as well: an observer reports once when it starts.
  sizes = new ResizeObserver(() => {
    draw();
    place();
  });
  sizes.observe(canvas.value);
  views = new IntersectionObserver((entries) => {
    inView = entries.some((entry) => entry.isIntersecting);
    if (!inView && state.value === 'live') finish();
  });
  views.observe(hero.value);
  window.addEventListener('keydown', pressed);
  window.addEventListener('keyup', released);
  if (!lessMotion()) {
    opening = setTimeout(() => {
      if (!watching.value && state.value === 'rest' && window.scrollY < window.innerHeight / 2) void start();
    }, OPENING);
  }
});
onBeforeUnmount(() => {
  clearTimeout(opening);
  cancelAnimationFrame(raf);
  picture.value?.wave?.stop();
  sizes?.disconnect();
  views?.disconnect();
  window.removeEventListener('keydown', pressed);
  window.removeEventListener('keyup', released);
  canvas.value?.removeEventListener('webglcontextlost', lost);
  keyboard.value?.dispose();
});
watch(isDark, draw, { flush: 'post' });
watch(hint, () => void nextTick(place));
</script>

<template>
  <section v-if="take && words" ref="hero" class="hp-hero" :class="{ 'has-film': home?.film }" @pointermove="point" @pointerleave="leave">
    <div class="hp-hero-words">
      <h1 v-html="title" />
      <p class="hp-lead">{{ words.tagline }}</p>
      <div class="hp-actions">
        <a
          v-for="action in words.actions"
          :key="action.link"
          class="hp-button"
          :class="action.theme === 'brand' ? 'hp-button-ink' : 'hp-button-line'"
          :href="href(action.link)"
        >
          <VtIcon v-if="action.theme === 'brand'" name="download" />
          {{ action.text }}
        </a>
      </div>
    </div>

    <FilmBand ref="player" @watching="playerChanged">
      <div class="hp-take" :data-state="state">
        <div class="hp-take-slot">
          <OverlayPicture ref="picture" :overlay="take.still" manual :class="{ 'has-frame': filmReady && frame !== undefined, 'is-done': state === 'done' }">
            <span v-if="filmReady && frame !== undefined" class="hp-frames">
              <img :src="film" alt="" :style="filmPlace" />
            </span>
          </OverlayPicture>
        </div>
        <p class="hp-note" :class="{ 'hp-sample-note': home?.film }">{{ take.caption }}</p>
      </div>
    </FilmBand>

    <div class="hp-board" :class="{ 'is-live': keyboard, 'is-placed': placed }">
      <picture v-for="theme in ['light', 'dark']" :key="theme" class="hp-board-still" :class="`vt-only-${theme}`">
        <source media="(max-width: 899px)" :srcset="withBase(`/keyboard/board-narrow-${theme}.webp`)" width="1500" height="1170" />
        <img :src="withBase(`/keyboard/board-${theme}.webp`)" width="2880" height="1988" alt="" loading="lazy" decoding="async" />
      </picture>
      <canvas ref="canvas" aria-hidden="true" />
      <button ref="button" class="hp-press" type="button" aria-describedby="hp-press-hint" :aria-label="take.key" @click="press" />
      <p id="hp-press-hint" ref="label" class="hp-press-hint" aria-live="polite">{{ hint }}</p>
    </div>
  </section>
</template>
