import '@fontsource-variable/instrument-sans/index.css';
import { createKeys, pose } from '../../src/.vitepress/theme/keyboard/layout';
import { Keyboard, type Ground } from '../../src/.vitepress/theme/keyboard/renderer';
import { FRAME, PAPER, STILLS } from '../../src/.vitepress/theme/keyboard/views';
import { RESTING } from '../../src/.vitepress/theme/keyboard/voice';

/** How far a pressed key goes down. */
const TRAVEL = 0.17;

const state = document.querySelector<HTMLElement>('#state')!;
await document.fonts.load("600 20px 'Instrument Sans Variable'");
const { history, still: moment } = RESTING;
const only = new URLSearchParams(location.search).get('only');

for (const still of STILLS) {
  if (only && !still.name.startsWith(only)) continue;
  for (const theme of ['light', 'dark'] as const satisfies readonly Ground[]) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `display: block; width: ${still.view.width}px; height: ${still.view.height}px`;
    document.body.append(canvas);
    const keys = createKeys();
    const heights = still.keys === 'voice' ? pose(keys, history, moment) : keys.map((key) => key.height);
    keys.forEach((key, i) => {
      key.height = (heights[i] ?? key.height) - (key.role && still.pressed?.includes(key.role) ? TRAVEL : 0);
    });
    const { camera } = still;
    const keyboard = new Keyboard(canvas, keys, {
      camera: typeof camera === 'function' ? camera : () => camera,
      pixelRatio: still.width / still.view.width,
      ...(still.lit ? { lit: still.lit } : {}),
      ...(still.labels ? { labels: true } : {}),
    });
    keyboard.draw(theme);
    // On the page's own ground: an opaque picture is a quarter of the size of a transparent one.
    const sheet = document.createElement('canvas');
    sheet.width = still.width;
    sheet.height = still.height;
    const ink = sheet.getContext('2d')!;
    ink.fillStyle = (still.framed ? FRAME : PAPER)[theme];
    ink.fillRect(0, 0, still.width, still.height);
    ink.drawImage(canvas, 0, 0);
    const picture = await new Promise<Blob | null>((done) => sheet.toBlob(done, 'image/webp', 0.86));
    await fetch(`/keep/${still.name}-${theme}.webp`, { method: 'PUT', body: picture });
    keyboard.dispose();
    canvas.remove();
    state.textContent = `${still.name} (${theme})`;
  }
}
state.textContent = 'Done. The pictures are in src/public/keyboard/.';
await fetch('/keep/done', { method: 'POST' });
