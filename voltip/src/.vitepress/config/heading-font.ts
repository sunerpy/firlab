/**
 * The Chinese home page's heading face: Noto Sans SC at weight 700, cut down to the characters the
 * page's headings and its large sentences use. The whole face is several megabytes; this file is
 * about 40 KB, so the headings look the same on every system while the text stays on the system's
 * own face (styles/fonts.css).
 *
 * The words come from voltip and change without this repository, so the file is made during the
 * build, before Vite reads the style sheets, and is not committed. A character that is missing
 * would only fall back to the system face.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import opentype from 'opentype.js';
import PathKitInit from 'pathkit-wasm/bin/pathkit.js';
import subset from 'subset-font';
import { headingCharacters } from './heading-characters';

const require = createRequire(import.meta.url);
const PAGE = fileURLToPath(new URL('../../zh/index.md', import.meta.url));
const FILE = fileURLToPath(new URL('../theme/assets/generated/heading-sc.woff2', import.meta.url));

/** `U+4e00-4e05,U+4e07` as pairs of code points. */
function ranges(text: string): [number, number][] {
  return text.split(',').map((range) => {
    const [from = '', to = from] = range.trim().slice(2).split('-');
    return [parseInt(from, 16), parseInt(to, 16)];
  });
}

type Point = [number, number];

/** What is used of pathkit-wasm, which has no types of its own. */
interface PathKit {
  MOVE_VERB: number;
  LINE_VERB: number;
  QUAD_VERB: number;
  CUBIC_VERB: number;
  CLOSE_VERB: number;
  FromCmds(commands: number[][]): { simplify(): unknown; toCmds(): number[][]; delete(): void };
}

/** Twice the area of a polygon, positive when it runs counter-clockwise. */
function area(points: Point[]): number {
  return points.reduce((sum, [x, y], i) => {
    const [x2, y2] = points[(i + 1) % points.length] ?? [x, y];
    return sum + x * y2 - x2 * y;
  }, 0);
}

function inside([x, y]: Point, points: Point[]): boolean {
  return points.reduce((odd, [x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length] ?? [x1, y1];
    return y1 <= y !== y2 <= y && x1 + ((y - y1) / (y2 - y1)) * (x2 - x1) > x ? !odd : odd;
  }, false);
}

/** The outline with overlapping strokes made into one, and every counter turned against the stroke
 *  around it. The variable face draws a character from strokes that lie on each other; Chrome on
 *  Windows leaves a hole where two of them meet. */
function united(kit: PathKit, outline: opentype.Path): opentype.Path {
  const shape = kit.FromCmds(
    outline.commands.map((c) => {
      if (c.type === 'M') return [kit.MOVE_VERB, c.x, c.y];
      if (c.type === 'L') return [kit.LINE_VERB, c.x, c.y];
      if (c.type === 'Q') return [kit.QUAD_VERB, c.x1, c.y1, c.x, c.y];
      if (c.type === 'C') return [kit.CUBIC_VERB, c.x1, c.y1, c.x2, c.y2, c.x, c.y];
      return [kit.CLOSE_VERB];
    }),
  );
  shape.simplify();
  // A contour is its starting point, then one entry per line or curve: the control points and the end.
  const contours: Point[][][] = [];
  for (const [verb, ...n] of shape.toCmds()) {
    const points = n.flatMap((x, i): Point[] => (i % 2 ? [] : [[x, n[i + 1] ?? 0]]));
    if (verb === kit.MOVE_VERB) contours.push([points]);
    else if (points.length) contours.at(-1)?.push(points);
  }
  shape.delete();

  const out = new opentype.Path();
  const corners = contours.map((contour) => contour.flat());
  contours.forEach((contour, i) => {
    const [start = [0, 0]] = corners[i] ?? [];
    const counter = corners.filter((other, j) => j !== i && inside(start, other)).length % 2 === 1;
    let run = contour;
    if (area(corners[i] ?? []) > 0 === counter) {
      const back = contour.flat().reverse();
      const sizes = contour.slice(1).map((points) => points.length).reverse();
      let at = 1;
      run = [back.slice(0, 1), ...sizes.map((size) => back.slice(at, (at += size)))];
    }
    run.forEach((points, k) => {
      const n = points.flat() as [number, number, number, number, number, number];
      if (k === 0) out.moveTo(n[0], n[1]);
      else if (points.length === 1) out.lineTo(n[0], n[1]);
      else if (points.length === 2) out.quadraticCurveTo(n[0], n[1], n[2], n[3]);
      else out.curveTo(...n);
    });
    out.close();
  });
  return out;
}

/** One face with `characters`. The package ships the variable face in about a hundred slices, each
 *  with a range of characters: the slices that hold any are cut and brought to the one weight, and
 *  their outlines are put into a single file. */
export async function build(characters: ReadonlySet<string>, targetFormat: 'woff2' | 'truetype' = 'woff2'): Promise<Uint8Array> {
  const kit: PathKit = await PathKitInit({ wasmBinary: readFileSync(require.resolve('pathkit-wasm/bin/pathkit.wasm')) });
  const root = dirname(require.resolve('@fontsource-variable/noto-sans-sc/package.json'));
  const slices = Object.entries(JSON.parse(readFileSync(`${root}/unicode.json`, 'utf8')) as Record<string, string>).map(
    ([name, text]) => ({ name: name.replace(/[[\]]/g, ''), ranges: ranges(text), characters: '' }),
  );
  for (const character of characters) {
    const code = character.codePointAt(0) ?? 0;
    const slice = slices.find((s) => s.ranges.some(([from, to]) => code >= from && code <= to));
    if (slice) slice.characters += character;
  }
  const glyphs = [new opentype.Glyph({ name: '.notdef', advanceWidth: 1000, path: new opentype.Path() })];
  let metrics: { unitsPerEm: number; ascender: number; descender: number } | undefined;
  for (const slice of slices.filter((s) => s.characters)) {
    const cut = await subset(readFileSync(`${root}/files/noto-sans-sc-${slice.name}-wght-normal.woff2`), slice.characters, {
      targetFormat: 'truetype',
      variationAxes: { wght: 700 },
    });
    const font = opentype.parse(new Uint8Array(cut).buffer);
    metrics ??= font;
    for (const character of slice.characters) {
      const code = character.codePointAt(0) ?? 0;
      const { advanceWidth, path } = font.charToGlyph(character);
      glyphs.push(new opentype.Glyph({ name: `u${code.toString(16)}`, unicode: code, advanceWidth, path: united(kit, path) }));
    }
  }
  const { unitsPerEm = 1000, ascender = 1160, descender = -288 } = metrics ?? {};
  const face = new opentype.Font({ familyName: 'Voltip Heading', styleName: 'Bold', unitsPerEm, ascender, descender, glyphs });
  return subset(Buffer.from(face.toArrayBuffer()), [...characters].join(''), { targetFormat });
}

let made: Promise<void> | undefined;

/** The Vite plugin that writes the file, once per run. */
export function headingFont() {
  return {
    name: 'voltip:heading-font',
    async config() {
      made ??= (async () => {
        const { hero, home } = matter(readFileSync(PAGE, 'utf8')).data;
        const face = await build(headingCharacters({ hero, home }));
        mkdirSync(dirname(FILE), { recursive: true });
        writeFileSync(FILE, face);
      })();
      await made;
    },
  };
}
