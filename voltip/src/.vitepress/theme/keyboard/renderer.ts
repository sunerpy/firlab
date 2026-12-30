/**
 * Draws the keyboard (layout.ts) on a canvas with WebGL 2, without a library. It draws only when it
 * is told to, on a transparent ground, so a page at rest uses no graphics time. The constructor
 * throws where WebGL 2 is missing; the page then keeps the still picture under the canvas.
 */
import { boxIn, unit, viewMatrix, type Box, type Camera, type Vec3 } from './camera';
import { LOGO_AT, LOGO_PATHS, LOGO_SIZE } from './logo';
import type { Key, KeyRole } from './layout';
import {
  BEVEL,
  CAP_FRAGMENT,
  CAP_VERTEX,
  CORNER,
  FIELD_DEPTH,
  FIELD_WIDTH,
  GROUND_FRAGMENT,
  GROUND_VERTEX,
  TAPER,
} from './shaders';

export type Ground = 'light' | 'dark';

export interface KeyboardOptions {
  camera: (width: number, height: number) => Camera;
  /** The key shown as pressed together with the main one, in its function's colour. */
  lit?: Exclude<KeyRole, 'main'>;
  /** Write the names on the slash and Shift keys. */
  labels?: boolean;
  pixelRatio?: number;
}

const LABEL: Record<KeyRole, number> = { main: 0, slash: 1, shift: 2 };
const LAMP = unit([-0.42, 0.86, 0.36]);

interface Look {
  bite: number;
  low: string;
  high: string;
  mainLow: string;
  mainHigh: string;
  logoInk: string;
  word: string;
  shade: readonly [string, number];
  /** A lit key's colour, and its label's, by key. */
  lit: Record<Exclude<KeyRole, 'main'>, readonly [string, string]>;
}

const LOOKS: Record<Ground, Look> = {
  light: {
    bite: 1,
    low: '#98a2bb',
    high: '#ffffff',
    mainLow: '#000000',
    mainHigh: '#343844',
    logoInk: '#ffffff',
    word: '#4a5164',
    shade: ['#1b2338', 0.34],
    lit: { slash: ['#cfeee8', '#065f51'], shift: ['#e6dcff', '#5b2bc4'] },
  },
  dark: {
    bite: 2.1,
    low: '#08090b',
    high: '#5d5f69',
    mainLow: '#8e94a6',
    mainHigh: '#ffffff',
    logoInk: '#0b0d14',
    word: '#d9dbe2',
    shade: ['#000000', 0.6],
    lit: { slash: ['#7fe3d0', '#ffffff'], shift: ['#b9a8ff', '#ffffff'] },
  },
};

const rgb = (hex: string): Vec3 => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as unknown as Vec3;

// ---- The cap ------------------------------------------------------------------------------

/** One key cap as rings of points from the ground to the edge of its top, and their triangles. */
function cap(): { points: Float32Array; triangles: Uint16Array } {
  const perCorner = 7;
  const perRing = perCorner * 4;
  const bends = 5;
  const rings: [inset: number, height: number, offset: number, turned: number][] = [
    [0, 0, 0, 0],
    [TAPER, 1, -BEVEL, 0.02],
  ];
  for (let i = 1; i <= bends; i++) {
    const a = (i / bends) * (Math.PI / 2);
    rings.push([TAPER + BEVEL * (1 - Math.cos(a)), 1, -BEVEL + BEVEL * Math.sin(a), Math.sin(a)]);
  }
  const points: number[] = [];
  for (const ring of rings)
    for (const [corner, [sx, sz]] of [[1, 1], [-1, 1], [-1, -1], [1, -1]].entries())
      for (let j = 0; j < perCorner; j++) {
        const a = (corner + j / (perCorner - 1)) * (Math.PI / 2);
        points.push(sx ?? 0, sz ?? 0, Math.cos(a), Math.sin(a), ...ring);
      }
  const triangles: number[] = [];
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < perRing; i++) {
      const a = k * perRing + i;
      const b = k * perRing + ((i + 1) % perRing);
      triangles.push(a, a + perRing, b, b, a + perRing, b + perRing);
    }
  const top = (rings.length - 1) * perRing;
  for (let i = 1; i < perRing - 1; i++) triangles.push(top, top + i + 1, top + i);
  return { points: new Float32Array(points), triangles: new Uint16Array(triangles) };
}

interface Program {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
}

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('no shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'program');
  const found = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    uniform: (name) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name));
      return found.get(name) ?? null;
    },
  };
}

/** A picture drawn on a canvas of its own, as a texture that stays sharp when it is small. */
function picture(gl: WebGL2RenderingContext, width: number, height: number, paint: (ctx: CanvasRenderingContext2D) => void): WebGLTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

/** The field's resolution, in cells per unit. */
const CELLS = 12;
const COLS = FIELD_WIDTH * CELLS;
const LINES = FIELD_DEPTH * CELLS;
const PER_KEY = 7;

export class Keyboard {
  private readonly gl: WebGL2RenderingContext;
  private readonly caps: Program;
  private readonly ground: Program;
  private readonly capShape: WebGLVertexArrayObject;
  private readonly groundShape: WebGLVertexArrayObject;
  private readonly instances: Float32Array;
  private readonly instanceBuffer: WebGLBuffer;
  private readonly triangleCount: number;
  private readonly field: WebGLTexture;
  private readonly logo: WebGLTexture;
  private readonly words: WebGLTexture;
  private readonly heights = new Float32Array(COLS * LINES);
  private readonly blurred = new Float32Array(COLS * LINES);
  private readonly fieldData = new Uint8Array(COLS * LINES);
  private view?: Float32Array;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly keys: readonly Key[],
    private readonly options: KeyboardOptions,
  ) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error('no WebGL 2');
    this.gl = gl;
    this.caps = compile(gl, CAP_VERTEX, CAP_FRAGMENT);
    this.ground = compile(gl, GROUND_VERTEX, GROUND_FRAGMENT);

    const fill = (data: AllowSharedBufferSource, target: number = gl.ARRAY_BUFFER, usage: number = gl.STATIC_DRAW): WebGLBuffer => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(target, buffer);
      gl.bufferData(target, data, usage);
      return buffer;
    };
    const attribute = (location: number, size: number, stride: number, offset: number, perInstance = false): void => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride * 4, offset * 4);
      if (perInstance) gl.vertexAttribDivisor(location, 1);
    };
    const { points, triangles } = cap();
    this.triangleCount = triangles.length;
    this.capShape = gl.createVertexArray();
    gl.bindVertexArray(this.capShape);
    fill(points);
    attribute(0, 4, 8, 0);
    attribute(1, 4, 8, 4);
    fill(triangles, gl.ELEMENT_ARRAY_BUFFER);
    this.instances = new Float32Array(keys.length * PER_KEY);
    this.instanceBuffer = fill(this.instances, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    attribute(2, 4, PER_KEY, 0, true);
    attribute(3, 3, PER_KEY, 4, true);
    this.groundShape = gl.createVertexArray();
    gl.bindVertexArray(this.groundShape);
    fill(new Float32Array([-14, -9, 14, -9, -14, 9, 14, 9]));
    attribute(0, 2, 2, 0);
    gl.bindVertexArray(null);

    this.field = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.field);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const)
      gl.texParameteri(gl.TEXTURE_2D, name, value);

    this.logo = picture(gl, 512, 512, (ctx) => {
      ctx.scale(512 / LOGO_SIZE, 512 / LOGO_SIZE);
      ctx.translate(LOGO_AT.x, LOGO_AT.y);
      ctx.scale(LOGO_AT.scale, LOGO_AT.scale);
      for (const path of LOGO_PATHS) ctx.fill(new Path2D(path));
    });
    this.words = picture(gl, 1024, 256, (ctx) => {
      if (!options.labels) return;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = "600 118px 'Instrument Sans Variable', 'Instrument Sans', system-ui, sans-serif";
      ctx.fillText('/', 256, 132);
      ctx.fillText('Shift', 768, 132);
    });
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** The keys' heights as a top view, softened once along each side; returns the highest. */
  private readHeights(): number {
    let top = 1;
    for (const key of this.keys) top = Math.max(top, key.height + key.lift);
    top += 0.02;
    const { heights, blurred, fieldData } = this;
    heights.fill(0);
    this.keys.forEach((key, i) => {
      const height = key.height + key.lift;
      this.instances.set([key.x, key.z, key.halfWidth, key.halfDepth, height, key.role === 'main' ? 1 : 0, key.role ? LABEL[key.role] : 0], i * PER_KEY);
      const cell = (at: number, side: number): number => Math.round((at + side / 2) * CELLS);
      const from = cell(key.x - key.halfWidth, FIELD_WIDTH);
      const to = cell(key.x + key.halfWidth, FIELD_WIDTH);
      for (let z = cell(key.z - key.halfDepth, FIELD_DEPTH); z < cell(key.z + key.halfDepth, FIELD_DEPTH); z++)
        heights.fill((height / top) * 255, z * COLS + from, z * COLS + to);
    });
    const tent = (from: Float32Array, i: number, step: number): number =>
      ((from[i - 2 * step] ?? 0) + 2 * (from[i - step] ?? 0) + 3 * (from[i] ?? 0) + 2 * (from[i + step] ?? 0) + (from[i + 2 * step] ?? 0)) / 9;
    for (let z = 0; z < LINES; z++) for (let x = 2; x < COLS - 2; x++) blurred[z * COLS + x] = tent(heights, z * COLS + x, 1);
    for (let z = 2; z < LINES - 2; z++) for (let x = 0; x < COLS; x++) fieldData[z * COLS + x] = tent(blurred, z * COLS + x, COLS);
    return top;
  }

  draw(theme: Ground): void {
    const { gl, canvas } = this;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = this.options.pixelRatio ?? Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const camera = this.options.camera(width, height);
    const view = viewMatrix(camera, width / height);
    this.view = view;
    const top = this.readHeights();

    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.field);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, COLS, LINES, 0, gl.RED, gl.UNSIGNED_BYTE, this.fieldData);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.logo);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.words);

    const look = LOOKS[theme];
    const use = ({ program, uniform }: Program): void => {
      gl.useProgram(program);
      gl.uniformMatrix4fv(uniform('view'), false, view);
      gl.uniform1i(uniform('field'), 0);
      gl.uniform1f(uniform('fieldTop'), top);
      gl.uniform3fv(uniform('lampAt'), LAMP);
    };
    use(this.ground);
    gl.uniform4fv(this.ground.uniform('shade'), [...rgb(look.shade[0]), look.shade[1]]);
    gl.depthMask(false);
    gl.bindVertexArray(this.groundShape);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);

    use(this.caps);
    const set = (name: string, hex: string): void => gl.uniform3fv(this.caps.uniform(name), rgb(hex));
    const { lit } = this.options;
    gl.uniform1i(this.caps.uniform('logo'), 1);
    gl.uniform1i(this.caps.uniform('words'), 2);
    gl.uniform1f(this.caps.uniform('lit'), lit ? LABEL[lit] : 0);
    gl.uniform1f(this.caps.uniform('bite'), look.bite);
    gl.uniform3fv(this.caps.uniform('eye'), camera.eye);
    for (const name of ['low', 'high', 'mainLow', 'mainHigh', 'logoInk', 'word'] as const) set(name, look[name]);
    set('tint', lit ? look.lit[lit][0] : '#ffffff');
    set('wordLit', lit ? look.lit[lit][1] : look.word);
    gl.bindVertexArray(this.capShape);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.instances);
    gl.drawElementsInstanced(gl.TRIANGLES, this.triangleCount, gl.UNSIGNED_SHORT, 0, this.keys.length);
    gl.bindVertexArray(null);
  }

  /** A key's box on the canvas, in CSS px, as it was last drawn. */
  boxOf(key: Key): Box {
    return boxIn(this.view ?? new Float32Array(16), this.canvas.clientWidth, this.canvas.clientHeight, key);
  }

  /** The key under a point of the canvas; the front row wins. */
  keyAt(x: number, y: number): Key | undefined {
    return this.keys.findLast((key) => {
      const box = this.boxOf(key);
      return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
    });
  }

  dispose(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
