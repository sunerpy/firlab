import opentype from "opentype.js";
import { describe, expect, it } from "vitest";
import { build } from "../src/.vitepress/config/heading-font";

type Point = [number, number];

/** The outline as closed polygons, each curve in eight steps. */
function polygons(path: opentype.Path): Point[][] {
  const out: Point[][] = [];
  let at: Point = [0, 0];
  for (const c of path.commands) {
    if (c.type === "M") out.push([(at = [c.x, c.y])]);
    else if (c.type === "L") out.at(-1)?.push((at = [c.x, c.y]));
    else if (c.type !== "Z") {
      const [a, b]: Point[] = c.type === "Q" ? [[(at[0] + 2 * c.x1) / 3, (at[1] + 2 * c.y1) / 3], [(c.x + 2 * c.x1) / 3, (c.y + 2 * c.y1) / 3]] : [[c.x1, c.y1], [c.x2, c.y2]];
      const from = at;
      for (let i = 1; i <= 8; i++) {
        const t = i / 8;
        const u = 1 - t;
        const on = (k: 0 | 1) => u ** 3 * from[k] + 3 * u * u * t * a![k] + 3 * u * t * t * b![k] + t ** 3 * (k ? c.y : c.x);
        out.at(-1)?.push([on(0), on(1)]);
      }
      at = [c.x, c.y];
    }
  }
  return out;
}

/** How often the outline goes around a point, with its direction, and how often a ray crosses it. */
function around(shape: Point[][], x: number, y: number): { winding: number; crossings: number } {
  let winding = 0;
  let crossings = 0;
  for (const points of shape) {
    points.forEach(([x1, y1], i) => {
      const [x2, y2] = points[(i + 1) % points.length]!;
      if (y1 <= y === y2 <= y || x1 + ((y - y1) / (y2 - y1)) * (x2 - x1) <= x) return;
      winding += y2 > y1 ? 1 : -1;
      crossings += 1;
    });
  }
  return { winding, crossings };
}

describe("the heading face", () => {
  // A renderer that fills by the even-odd rule leaves a hole wherever two strokes of one character
  // overlap: Chrome on Windows drew the headings with a chequered pattern in them.
  it("regression: no character has strokes that overlap, so every renderer fills it alike", async () => {
    const characters = "嗯那然进写选修改需求按说测及额";
    const face = opentype.parse(new Uint8Array(await build(new Set(characters), "truetype")).buffer);
    for (const character of characters) {
      const shape = polygons(face.charToGlyph(character).path);
      let ink = 0;
      let holes = 0;
      for (let x = 7.3; x < 1000; x += 11) {
        for (let y = -150.7; y < 950; y += 11) {
          const { winding, crossings } = around(shape, x, y);
          if (winding !== 0) ink += 1;
          if (winding !== 0 && crossings % 2 === 0) holes += 1;
        }
      }
      expect(ink, character).toBeGreaterThan(1000);
      expect(holes, `${character}: ${holes} of ${ink} points inside the strokes would stay empty`).toBe(0);
    }
  });
});
