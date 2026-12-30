/**
 * The keyboard of the home page: where its keys are and how high each one stands while a voice is
 * heard. No drawing here (renderer.ts). One unit is the width of a letter key; x runs to the right,
 * z towards the viewer, and the board is centred on the origin.
 *
 * The heights are the app's own waveform (theme/wave/, synced from voltip): the row at the back
 * takes the height of its bars, and each row in front of it follows a little later and lower.
 */
import type { LevelPoint } from '../wave/loudness';
import { WAVE_HEIGHT, WAVE_WIDTH, sampleWave } from '../wave/styles';

export interface Key {
  readonly x: number;
  readonly z: number;
  /** Half the key's width and depth. */
  readonly halfWidth: number;
  readonly halfDepth: number;
  readonly row: number;
  /** What is written on it: the main key carries the logo, two others their names. */
  readonly role?: KeyRole;
  /** How high it stands now, and how much higher the pointer lifts it. */
  height: number;
  lift: number;
}

export type KeyRole = 'main' | 'slash' | 'shift';

/** Key widths, row by row from the back. */
const ROWS: readonly (readonly number[])[] = [
  Array<number>(15).fill(1),
  [1.5, ...Array<number>(12).fill(1), 1.5],
  [1.75, ...Array<number>(11).fill(1), 2.25],
  [2.25, ...Array<number>(10).fill(1), 1.75, 1],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
];
/** The keys a page can name, as `row:index`: right Alt, the slash and the right Shift. */
const ROLES: Readonly<Record<string, KeyRole>> = { '4:4': 'main', '3:10': 'slash', '3:11': 'shift' };

export const BOARD_WIDTH = 15;
/** The height of a key nobody presses and no voice moves. */
export const REST = 0.5;
/** How far the loudest voice raises the row at the back, and how much of it reaches each row. */
const RISE = 4.6;
const SHARE = [1, 0.5, 0.26, 0.12, 0.03] as const;
const GAP = 0.055;
/** How much later a row, and a key further from the main one, follows the voice, in ms. */
const ROW_DELAY = 46;
const SIDE_DELAY = 9;
/** Bar heights are computed on this grid of moments, in ms, so the keys of a frame share them. */
const GRID = 16;

export function createKeys(): Key[] {
  return ROWS.flatMap((widths, row) => {
    let x = -BOARD_WIDTH / 2;
    return widths.map((width, i) => {
      const role = ROLES[`${row}:${i}`];
      const key: Key = {
        x: x + width / 2,
        z: row - 2,
        halfWidth: width / 2 - GAP,
        halfDepth: 0.5 - GAP,
        row,
        ...(role ? { role } : {}),
        height: REST,
        lift: 0,
      };
      x += width;
      return key;
    });
  });
}

/** The waveform's height at `ms` of the recording, 0–1, at any place from 0 (left) to 1. */
function outline(history: readonly LevelPoint[], ms: number): (at: number) => number {
  const bars = sampleWave('heat', { history, now: ms, theme: 'light' })
    .filter((bar) => bar.h > 0)
    .map((bar) => ({ at: (bar.x + bar.w / 2) / WAVE_WIDTH, height: Math.max(0, (bar.h - 3) / (WAVE_HEIGHT - 3)) }));
  return (at) => {
    let i = 0;
    while (i < bars.length - 2 && (bars[i + 1]?.at ?? 1) < at) i++;
    const left = bars[i];
    const right = bars[i + 1] ?? left;
    if (!left || !right) return 0;
    const t = right.at === left.at ? 0 : Math.max(0, Math.min(1, (at - left.at) / (right.at - left.at)));
    return left.height + (right.height - left.height) * t;
  };
}

/** The height of every key at `ms` of the recording, in the order of `keys`. */
export function pose(keys: readonly Key[], history: readonly LevelPoint[], ms: number): number[] {
  const main = keys.find((key) => key.role === 'main');
  const outlines = new Map<number, (at: number) => number>();
  return keys.map((key) => {
    if (key === main) return REST;
    const late = (4 - key.row) * ROW_DELAY + Math.abs(key.x - (main?.x ?? 0)) * SIDE_DELAY;
    const slot = Math.round((ms - late) / GRID);
    let height = outlines.get(slot);
    if (!height) outlines.set(slot, (height = outline(history, slot * GRID)));
    const at = Math.max(0.01, Math.min(0.99, key.x / BOARD_WIDTH + 0.5));
    return REST + (SHARE[key.row] ?? 0) * RISE * height(at) ** 1.3;
  });
}
