import type { HomeV3 } from '../theme/data/home-schema';

const CHINESE = /[\u3000-\u30ff\u4e00-\u9fff\uff00-\uffef]/g;

/** Every value of a `title` field in the page's data. */
function titles(value: unknown): string[] {
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => (key === 'title' && typeof item === 'string' ? [item] : titles(item)));
}

/** The Chinese characters, with their punctuation, of the text the style sheet sets in the heading
 *  face: the titles, the sentence of the first band as it was said and written, and the outputs of
 *  the presets. A page in an earlier layout has its titles only. */
export function headingCharacters({ hero, home }: { hero?: { text?: string }; home?: Partial<HomeV3> }): Set<string> {
  const text = [
    hero?.text,
    ...titles(home),
    home?.polish?.said,
    home?.polish?.written,
    ...(home?.presets?.outputs?.map((output) => output.text) ?? []),
  ];
  return new Set(text.join('').match(CHINESE));
}
