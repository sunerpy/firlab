/**
 * The geometry between the keyboard and a picture of it: where a camera stands, the matrix that
 * makes, and where a key lands in the picture. The drawing (renderer.ts) and the list of still
 * pictures (views.ts) share it.
 */
import type { Key } from './layout';

export type Vec3 = readonly [number, number, number];

export interface Camera {
  eye: Vec3;
  target: Vec3;
  /** Half the picture's width at distance 1: smaller comes closer. */
  tanX: number;
  /** Moves the picture on the canvas, in halves of its width and height. */
  shiftX?: number;
  shiftY?: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function unit(a: Vec3): Vec3 {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
}
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The column-major matrix from the board to the canvas. */
export function viewMatrix({ eye, target, tanX, shiftX = 0, shiftY = 0 }: Camera, aspect: number): Float32Array {
  const near = 1;
  const far = 80;
  const z = unit(minus(eye, target));
  const x = unit(cross([0, 1, 0], z));
  const y = cross(z, x);
  const place = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  const project = [1 / tanX, 0, 0, 0, 0, aspect / tanX, 0, 0, shiftX, shiftY, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) out[c * 4 + r] = (out[c * 4 + r] ?? 0) + (project[k * 4 + r] ?? 0) * (place[c * 4 + k] ?? 0);
  return out;
}

/** The box around a key in a picture of `width` × `height` px that was drawn with `view`. */
export function boxIn(view: Float32Array, width: number, height: number, key: Key): Box {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const y of [0, key.height + key.lift]) {
        const p = [key.x + sx * key.halfWidth, y, key.z + sz * key.halfDepth, 1];
        const row = (r: number): number => p.reduce((sum, v, c) => sum + v * (view[c * 4 + r] ?? 0), 0);
        const w = row(3) || 1;
        xs.push(((row(0) / w + 1) * width) / 2);
        ys.push(((1 - row(1) / w) * height) / 2);
      }
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}
