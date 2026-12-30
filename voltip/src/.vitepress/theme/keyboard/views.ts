/**
 * Where the camera stands for each picture of the keyboard: the hero draws its view live, and the
 * others are still pictures in `src/public/keyboard/`, made from this list by
 * `scripts/keyboard-stills.mjs`. A still of the hero's view is what shows before the live drawing
 * and where WebGL 2 is missing.
 */
import { boxIn, viewMatrix, type Box, type Camera } from './camera';
import type { Key, KeyRole } from './layout';

/** How far the hero's canvas reaches below the hero, in px, so the front row is whole once the page
 *  is scrolled. The style sheet uses the same number (`--hp-board-below`). */
export const BOARD_BELOW = 170;

/** Below this width, in px, the keyboard stands under the words; the style sheet has the same number. */
const NARROW = 900;

/** The hero: the whole board beside the words, or most of it under them on a narrow screen. */
export function heroCamera(width: number, height: number): Camera {
  if (width < NARROW) return { eye: [-5.4, 8.6, 14.8], target: [2.1, 1.1, 0.2], tanX: 0.36 };
  const shown = height - BOARD_BELOW;
  const share = shown / height;
  const aspect = width / shown;
  return {
    eye: [-9.4, 9.6, 16.6],
    target: [0.3, 0.6, 0],
    tanX: 0.43 * Math.min(1.22, Math.max(1, (aspect / 1.75) ** 1.5)),
    shiftX: -0.115 - Math.max(0, aspect - 1.75) * 0.3,
    shiftY: share * 0.52 + share - 1,
  };
}

/** The page's ground in the two themes (`--vt-paper-0`), which the stills are drawn on. */
export const PAPER = { light: '#ffffff', dark: '#1c1d20' } as const;
/** The film's frame, which stands out from the page by its ground (`--vt-paper-soft`). */
export const FRAME = { light: '#f3f6fd', dark: '#27282c' } as const;

export interface Still {
  /** The file's name, before `-light.webp` and `-dark.webp`. */
  name: string;
  width: number;
  height: number;
  /** The size the picture is composed for; it is drawn at `width / view.width` times that. */
  view: { width: number; height: number };
  camera: Camera | typeof heroCamera;
  /** `voice`: the keys stand as the recording moves them. `rest`: all low. */
  keys: 'voice' | 'rest';
  /** Drawn on the film's ground instead of the page's. */
  framed?: boolean;
  /** The keys pressed down. */
  pressed?: readonly KeyRole[];
  lit?: Exclude<KeyRole, 'main'>;
  labels?: boolean;
}

const CLOSE: Camera = { eye: [6.6, 8.2, 10.6], target: [3.75, 0.2, 0.5], tanX: 0.32 };
const way = (name: string, more: Partial<Still>): Still => ({
  name: `way-${name}`,
  width: 1920,
  height: 1280,
  view: { width: 960, height: 640 },
  camera: CLOSE,
  keys: 'rest',
  labels: true,
  pressed: ['main'],
  ...more,
});

export const STILLS: readonly Still[] = [
  { name: 'board', width: 2880, height: 1988, view: { width: 1440, height: 994 }, camera: heroCamera, keys: 'voice' },
  { name: 'board-narrow', width: 1500, height: 1170, view: { width: 750, height: 585 }, camera: heroCamera, keys: 'voice' },
  way('talk', {}),
  way('translate', { lit: 'shift', pressed: ['main', 'shift'] }),
  way('ask', { lit: 'slash', pressed: ['main', 'slash'] }),
  { name: 'rest', width: 2400, height: 640, view: { width: 1600, height: 427 }, camera: { eye: [0, 6.4, 20], target: [0, 0.9, 0], tanX: 0.41 }, keys: 'rest' },
  { name: 'film', width: 1920, height: 1080, view: { width: 1280, height: 720 }, camera: { eye: [5.6, 4.6, 12.5], target: [2.3, 1.2, 0], tanX: 0.35 }, keys: 'voice', framed: true },
  { name: 'film-portrait', width: 1080, height: 1920, view: { width: 405, height: 720 }, camera: { eye: [7.4, 7, 13], target: [2.9, 1.1, 0], tanX: 0.2 }, keys: 'voice', framed: true },
];

/** Where a key stands in the hero's still picture, which fills `width` × `height` px from below. */
export function boxInStill(key: Key, width: number, height: number): Box {
  const { view } = STILLS.find(({ name }) => name === (width < NARROW ? 'board-narrow' : 'board'))!;
  const drawn = boxIn(viewMatrix(heroCamera(view.width, view.height), view.width / view.height), view.width, view.height, key);
  const scale = Math.max(width / view.width, height / view.height);
  return {
    x: drawn.x * scale + (width - view.width * scale) / 2,
    y: drawn.y * scale + height - view.height * scale,
    width: drawn.width * scale,
    height: drawn.height * scale,
  };
}
