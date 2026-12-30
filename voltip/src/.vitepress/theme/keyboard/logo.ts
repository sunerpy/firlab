/** The logo's two strokes, read from the logo file itself (synced from voltip), for the main key. */
import file from '../../../public/voltip-logo.svg?raw';

export const LOGO_PATHS: readonly string[] = [...file.matchAll(/ d="([^"]+)"/g)].map((match) => match[1] ?? '');
/** Where the file's group puts the strokes on its 1024 × 1024 square. */
export const LOGO_SIZE = 1024;
export const LOGO_AT = { x: 18, y: 19, scale: 0.963 } as const;
