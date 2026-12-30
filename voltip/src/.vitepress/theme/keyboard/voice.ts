/**
 * The loudness of the two recordings the home pages show, one value every `STEP` ms: 0 is silence
 * (−60 dBFS), 100 full scale, lowered by 12 dB to the level of an ordinary microphone. The page has
 * no sound; the values move the waveform and the keys.
 */
import type { LevelPoint } from '../wave/loudness';

const STEP = 33;

const LEVELS = {
  zh: [
    0, 0, 0, 40, 62, 62, 61, 59, 37, 21, 59, 56, 56, 48, 17, 33, 56, 59, 56, 57, 50, 37, 41, 39, 33, 47, 55, 54,
    47, 26, 0, 0, 0, 0, 0, 0, 0, 0, 0, 24, 54, 65, 66, 66, 55, 37, 47, 58, 53, 50, 44, 7, 12, 58, 60, 57, 57,
    55, 35, 15, 58, 61, 61, 60, 45, 52, 57, 58, 54, 38, 26, 58, 60, 59, 60, 60, 61, 62, 62, 61, 45, 43, 45, 48,
    57, 61, 63, 62, 56, 49, 49, 43, 35, 36, 36, 41, 54, 49, 17, 32, 58, 56, 53, 44, 33, 0, 0, 0, 0, 0, 0, 0, 0,
    20, 60, 63, 59, 56, 51, 39, 3, 0, 0, 0, 0, 0, 0, 0, 21, 55, 57, 47, 2, 37, 58, 59, 57, 54, 48, 31, 0, 0, 0,
    0, 0, 0, 0, 0, 51, 61, 62, 64, 60, 53, 58, 59, 61, 56, 39, 37, 52, 59, 46, 43, 41, 35, 55, 59, 62, 63, 60,
    56, 50, 48, 46, 50, 49, 48, 49, 53, 59, 45, 47, 59, 57, 53, 44, 27, 0, 0, 0, 0, 0, 0, 0, 0, 21, 36, 46, 58,
    54, 50, 28, 52, 52, 53, 52, 32, 39, 55, 55, 54, 39, 52, 57, 55, 56, 55, 41, 36, 35, 53, 54, 54, 52, 51, 47,
    19, 9, 27, 45, 61, 61, 59, 58, 54, 37, 35, 34, 25, 63, 65, 63, 53, 56, 54, 37, 36, 32, 48, 56, 54, 47, 20,
    26, 29, 44, 52, 48, 37, 0, 0,
  ],
  en: [
    32, 58, 58, 56, 56, 56, 58, 55, 48, 34, 0, 0, 0, 0, 0, 0, 0, 0, 37, 42, 60, 58, 55, 58, 61, 63, 55, 42, 37,
    55, 58, 63, 64, 59, 62, 63, 58, 49, 48, 56, 54, 57, 57, 59, 59, 60, 58, 55, 54, 51, 49, 56, 56, 54, 54, 47,
    22, 0, 37, 46, 42, 56, 53, 54, 47, 32, 30, 25, 19, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 48, 59, 58, 57, 56, 51,
    37, 18, 0, 0, 0, 0, 0, 0, 0, 0, 0, 20, 46, 53, 50, 58, 59, 55, 54, 51, 43, 38, 30, 15, 0, 0, 0, 0, 0, 45,
    52, 47, 16, 37, 51, 47, 61, 56, 52, 40, 18, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 57, 58, 56, 56, 56, 55, 42,
    1, 0, 0, 22, 34, 28, 64, 61, 60, 54, 51, 30, 0, 24, 58, 61, 58, 58, 58, 56, 59, 55, 55, 57, 59, 59, 49, 55,
    48, 50, 43, 45, 56, 54, 52, 42, 22, 37, 33, 28, 45, 51, 46, 28, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
} as const;

export type VoiceName = keyof typeof LEVELS;
export const VOICES = Object.keys(LEVELS) as readonly VoiceName[];

export interface Voice {
  history: readonly LevelPoint[];
  /** The recording's length in ms. */
  length: number;
  /** A loud moment: what the waveform and the keys show while nothing plays. */
  still: number;
}

const STILL: Record<VoiceName, number> = { zh: 5480, en: 1480 };

export function voice(name: VoiceName): Voice {
  const levels = LEVELS[name];
  return {
    history: levels.map((level, i) => ({ t: i * STEP, level: level / 100 })),
    length: levels.length * STEP,
    still: STILL[name],
  };
}

/** The voice that shapes the board while nothing plays, on every page: its still pictures
 *  (`scripts/keyboard-stills/`) are made from it, and the live drawing takes over from them. */
export const RESTING = voice('zh');
