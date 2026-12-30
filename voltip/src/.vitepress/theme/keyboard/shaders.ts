/**
 * The keyboard's shaders (WebGL 2). Every key is the same rounded cap, drawn once per key and
 * stretched to its size; a second program draws the ground the keys stand on. Both take their soft
 * shadows from `field`, a small top view of the board that holds each place's height, a little out
 * of focus.
 */

/** The cap's corner radius, its bevel and how much narrower it is at the top. */
export const CORNER = 0.17;
export const BEVEL = 0.085;
export const TAPER = 0.075;

/** The part of the world the field covers, in units: 21 × 11 around the origin. */
export const FIELD_WIDTH = 21;
export const FIELD_DEPTH = 11;

const LIGHT = `
  uniform sampler2D field;
  uniform float fieldTop;
  float soft(vec2 p) {
    return texture(field, (p + vec2(${(FIELD_WIDTH / 2).toFixed(1)}, ${(FIELD_DEPTH / 2).toFixed(1)})) / vec2(${FIELD_WIDTH.toFixed(1)}, ${FIELD_DEPTH.toFixed(1)})).r * fieldTop;
  }
  // How much of the light from all around reaches a place past the keys near it.
  float sky(vec3 p) {
    float taken = 0.0;
    for (int i = 0; i < 12; i++) {
      float a = float(i) * 0.5236 + 0.26;
      vec2 d = vec2(cos(a), sin(a));
      float m = 0.0;
      for (int j = 0; j < 6; j++) {
        float t = 0.18 + float(j) * 0.2 + float(j * j) * 0.07;
        m = max(m, (soft(p.xz + d * t) - p.y) / t);
      }
      taken += m / sqrt(1.0 + m * m);
    }
    return 1.0 - taken / 12.0;
  }
  // How much of the lamp reaches it: 1 in the open, 0 in the shadow of a higher key.
  float lamp(vec3 p, vec3 l) {
    float s = 1.0;
    for (int i = 1; i < 44; i++) {
      float t = float(i) * 0.1;
      vec3 q = p + l * t;
      s = min(s, 1.0 - smoothstep(-0.06 - 0.05 * t, 0.16 + 0.16 * t, soft(q.xz) - q.y));
      if (q.y > fieldTop) break;
    }
    return s;
  }`;

export const CAP_VERTEX = `#version 300 es
  // corner: which corner, and the direction on its arc. ring: inset, height share, offset, how far
  // the surface has turned upwards. box: place and half size. state: height, main key, label.
  layout(location = 0) in vec4 corner;
  layout(location = 1) in vec4 ring;
  layout(location = 2) in vec4 box;
  layout(location = 3) in vec3 state;
  uniform mat4 view;
  out vec3 at;
  out vec3 facing;
  out vec2 local;
  flat out float isMain;
  flat out float label;
  void main() {
    float r = ${CORNER.toFixed(3)};
    vec2 inner = box.zw - r;
    vec2 xz = corner.xy * inner + corner.zw * max(0.0, r - ring.x) - corner.xy * max(0.0, ring.x - r);
    float y = ring.y * state.x + ring.z;
    local = xz;
    at = vec3(xz.x + box.x, max(y, 0.0), xz.y + box.y);
    facing = normalize(vec3(corner.z * (1.0 - ring.w), ring.w + 0.03, corner.w * (1.0 - ring.w)));
    isMain = state.y;
    label = state.z;
    gl_Position = view * vec4(at, 1.0);
  }`;

export const CAP_FRAGMENT = `#version 300 es
  precision highp float;
  in vec3 at;
  in vec3 facing;
  in vec2 local;
  flat in float isMain;
  flat in float label;
  out vec4 color;
  uniform float bite, lit;
  uniform vec3 eye, lampAt, low, high, mainLow, mainHigh, logoInk, tint, word, wordLit;
  uniform sampler2D logo, words;
  ${LIGHT}
  void main() {
    vec3 n = normalize(facing);
    vec3 q = at + vec3(n.x, 0.0, n.z) * 0.1 + vec3(0.0, 0.015, 0.0);
    float shadow = lamp(q, lampAt);
    float fill = 0.52 + 0.15 * n.y + 0.13 * n.z - 0.09 * n.x;
    float light = fill * mix(0.42, 1.0, sky(q)) + max(0.0, dot(n, lampAt)) * shadow * 0.33;
    light = pow(clamp(light, 0.0, 1.0), bite);
    vec3 halfway = normalize(lampAt + normalize(eye - at));
    float shine = pow(max(0.0, dot(n, halfway)), 42.0) * shadow;
    vec3 c = mix(low, high, clamp(light, 0.0, 1.0));
    if (label > 0.5) {
      bool on = abs(label - lit) < 0.5;
      if (on) c *= tint;
      vec2 uv = local / vec2(1.3, 0.65) + 0.5;
      vec2 cell = vec2((uv.x + label - 1.0) / 2.0, uv.y);
      bool inside = n.y > 0.9 && uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0;
      c = mix(c, on ? wordLit : word, inside ? textureGrad(words, cell, dFdx(cell), dFdy(cell)).a : 0.0);
    }
    if (isMain > 0.5) {
      c = mix(mainLow, mainHigh, clamp(light * 0.8 + shine * 0.25, 0.0, 1.0));
      vec2 uv = local / 0.62 + 0.5;
      bool inside = n.y > 0.9 && uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0;
      c = mix(c, logoInk * (0.86 + 0.14 * light), inside ? textureGrad(logo, uv, dFdx(uv), dFdy(uv)).a : 0.0);
    }
    color = vec4(c, 1.0);
  }`;

export const GROUND_VERTEX = `#version 300 es
  layout(location = 0) in vec2 p;
  uniform mat4 view;
  out vec3 at;
  void main() {
    at = vec3(p.x, 0.0, p.y);
    gl_Position = view * vec4(at, 1.0);
  }`;

export const GROUND_FRAGMENT = `#version 300 es
  precision highp float;
  in vec3 at;
  out vec4 color;
  uniform vec3 lampAt;
  uniform vec4 shade;
  ${LIGHT}
  void main() {
    vec3 q = at + vec3(0.0, 0.01, 0.0);
    float a = 1.0 - (0.5 + 0.5 * lamp(q, lampAt)) * pow(sky(q), 1.5);
    vec2 edge = smoothstep(vec2(10.2, 5.2), vec2(8.2, 3.4), abs(at.xz));
    a = clamp(a, 0.0, 1.0) * shade.a * edge.x * edge.y;
    color = vec4(shade.rgb * a, a);
  }`;
