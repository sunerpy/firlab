/// <reference types="node" />
/**
 * Types for the APIs used by the build-time heading subsetter and its outline test.
 * The three pinned packages don't ship TypeScript declarations.
 */
declare module "opentype.js" {
  type Point = { x: number; y: number };
  type Command =
    | (Point & { type: "M" })
    | (Point & { type: "L" })
    | (Point & { type: "Q"; x1: number; y1: number })
    | (Point & { type: "C"; x1: number; y1: number; x2: number; y2: number })
    | { type: "Z" };

  class Path {
    commands: Command[];
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    quadraticCurveTo(x1: number, y1: number, x: number, y: number): void;
    curveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void;
    close(): void;
  }
  class Glyph {
    constructor(options: { name: string; unicode?: number; advanceWidth: number; path: Path });
    readonly advanceWidth: number;
    readonly path: Path;
  }
  interface Metrics {
    unitsPerEm: number;
    ascender: number;
    descender: number;
  }
  class Font implements Metrics {
    constructor(options: Metrics & { familyName: string; styleName: string; glyphs: Glyph[] });
    readonly unitsPerEm: number;
    readonly ascender: number;
    readonly descender: number;
    charToGlyph(character: string): Glyph;
    toArrayBuffer(): ArrayBuffer;
  }
  function parse(buffer: ArrayBuffer): Font;

  const opentype: {
    Path: typeof Path;
    Glyph: typeof Glyph;
    Font: typeof Font;
    parse: typeof parse;
  };
  namespace opentype {
    export type Path = import("opentype.js").Path;
  }
  export { Path, Glyph, Font, parse };
  export default opentype;
}

declare module "pathkit-wasm/bin/pathkit.js" {
  interface PathKit {
    MOVE_VERB: number;
    LINE_VERB: number;
    QUAD_VERB: number;
    CUBIC_VERB: number;
    CLOSE_VERB: number;
    FromCmds(commands: number[][]): {
      simplify(): unknown;
      toCmds(): number[][];
      delete(): void;
    };
  }
  export default function PathKitInit(options: { wasmBinary: Uint8Array }): Promise<PathKit>;
}

declare module "subset-font" {
  interface SubsetOptions {
    targetFormat: "woff2" | "truetype";
    variationAxes?: { wght: number };
  }
  export default function subset(bytes: Uint8Array, text: string, options: SubsetOptions): Promise<Buffer>;
}
