/**
 * The shape of the `home:` frontmatter both home pages carry.
 *
 * The words live in voltip (`docs/site/index.md`, `docs/site/zh/index.md`); the
 * components that lay them out live here. This file is the contract between the
 * two: `config/shared.ts` runs `validateHome` on both pages at build time, so a
 * missing or misspelt field fails the build instead of rendering an empty band.
 * voltip's `docs/site/README.md` documents the same fields for authors.
 *
 * Three layouts are accepted, so the site can be published before the pages move to a new one
 * and an older page still builds: `HomeV1` (a capture of the app beside the hero, a feature index
 * and three text-and-proof splits), `HomeV2` (a dictation beside the hero, then bands of examples,
 * presets and recognition modes) and `HomeV3` (the keyboard, then one band after another). A page
 * carrying `take` is checked against the third, one carrying `scene` against the second, any other
 * against the first; each is strict, so a page cannot mix them.
 */

import { VOICES, type VoiceName } from '../keyboard/voice';

export type Status = 'available' | 'building' | 'planned';
export const STATUSES: readonly Status[] = ['available', 'building', 'planned'];

/** The icons `VtIcon.vue` draws; the names a page may give an `icon` field. */
export const ICONS = [
  'mic',
  'download',
  'check',
  'arrow',
  'down',
  'chevron',
  'cpu',
  'cloud',
  'key',
  'server',
  'shield',
  'qr',
  'keyboard',
  'history',
  'relay',
  'wand',
  'plug',
  'github',
  'book',
  'replace',
  'cursor',
  'scale',
  'stethoscope',
  'chart',
  'cap',
  'audio',
  'layers',
  'bot',
] as const;
export type IconName = (typeof ICONS)[number];

/** The vendor marks `ProviderMark.vue` draws, each in its own colours (the black ones in the text
 *  colour, so they follow the theme). */
export const MARKS = [
  'openai',
  'groq',
  'google',
  'xai',
  'mistral',
  'siliconflow',
  'aliyun',
  'volcengine_speech',
  'tencent',
  'iflytek',
  'baidu',
  'stepfun',
  'deepseek',
  'kimi',
  'glm',
  'volcengine',
  'hunyuan',
  'mimo',
  'openrouter',
  'ollama',
] as const;
export type MarkName = (typeof MARKS)[number];

/** The applications' marks `AppMark.vue` draws for the built-in scenes. Only applications whose mark
 *  an open icon set carries (Simple Icons, CC0; Lobe Icons, MIT); the others are named in words. */
export const APP_MARKS = [
  'cursor',
  'kiro',
  'jetbrains',
  'iterm2',
  'warp',
  'ghostty',
  'alacritty',
  'wezterm',
  'codex',
  'opencode',
  'pi',
  'notion',
  'obsidian',
  'thunderbird',
  'wechat',
  'qq',
  'telegram',
  'discord',
] as const;

/** The applications shown with their owner's own icon file (`IMAGE_MARKS` in marks.ts). */
export const IMAGE_MARK_NAMES = ['vscode', 'libreoffice-writer'] as const;
export type ImageMarkName = (typeof IMAGE_MARK_NAMES)[number];

/** Every name a scene's application may give as its `mark`. */
export const SCENE_APP_MARKS = [...APP_MARKS, ...IMAGE_MARK_NAMES] as const;
export type AppMarkName = (typeof APP_MARKS)[number];
export type SceneAppMark = (typeof SCENE_APP_MARKS)[number];

// ---- Shared ----------------------------------------------------------------------------

export interface Fact {
  term: string;
  text: string;
}

export interface Shot {
  light: string;
  dark: string;
  width: number;
  height: number;
  alt: string;
}

/** One image, or a pair: `dark` is the same view in the dark theme. */
export interface Img {
  src: string;
  dark?: string;
  width: number;
  height: number;
  alt: string;
}

/** The band under the hero that leads to the try page: what it offers, a heard → polished
 *  sample, and the button. Optional in both layouts. */
export interface TryBand {
  title: string;
  body: string;
  heard: string;
  polished: string;
  action: { text: string; link: string };
}

export interface Term {
  term: string;
  text: string;
}

// ---- The first layout -------------------------------------------------------------------

export interface Visual {
  home: Shot;
  /** The overlay in its three states, shown in turn over the home screenshot. */
  pill: Shot[];
}

export interface IndexItem {
  title: string;
  body: string;
  status: Status;
  link?: string;
}

export interface PlatformTable {
  title: string;
  intro?: string;
  columns: string[];
  rows: { name: string; status: Status; cells: string[] }[];
  note?: string;
}

export interface HomeV1 {
  facts: Fact[];
  try?: TryBand;
  visual: Visual;
  index: { title: string; intro?: string; groups: { name: string; items: IndexItem[] }[] };
  steps: { title: string; items: { title: string; body: string; keys?: string[] }[] };
  models: {
    columns: string[];
    rows: { name: string; size: string; languages: string; device: string; note?: string }[];
    caption?: string;
  };
  polish: {
    heardLabel: string;
    heard: string;
    typedLabel: string;
    typed: string;
    caption?: string;
  };
  phone: { items: { title: string; body: string }[] };
  platforms: PlatformTable;
  privacy: {
    title: string;
    intro?: string;
    sendsLabel: string;
    modes: { name: string; sends: string; detail: string }[];
  };
  roadmap: {
    title: string;
    intro?: string;
    items: { title: string; body: string; status: Status }[];
    notPlanned: { title: string; items: string[] };
  };
}

// ---- The scene layout -------------------------------------------------------------------
// Text fields marked "inline" may carry ~~struck words~~, [a link](/path) and line breaks
// (components/inline.ts); everything else is plain text.

/** One real dictation beside the hero: the overlay while speaking, the inserted text, and
 *  the overlay after it went in. */
export interface Scene {
  /** What to do at each of the two stages: speak, then release. */
  steps: string[];
  live: Img;
  /** The label of the card that holds the inserted text. */
  label: string;
  result: string;
  inserted: Img;
  caption: string;
}

export interface Pair {
  /** `dictation`: what was said and what was inserted. `edit`: a voice edit, the instruction
   *  said over a selection and what replaced it. */
  kind: 'dictation' | 'edit';
  /** Whether `result` is a recorded output or a written illustration. */
  source: 'actual' | 'example';
  /** inline: the words said, with what polish dropped struck through. */
  said: string;
  /** edit only: the selected text. */
  selection?: string;
  result: string;
}

export interface Pairs {
  title: string;
  intro?: string;
  labels: {
    said: string;
    inserted: string;
    edit: string;
    selection: string;
    replaced: string;
    actual: string;
    example: string;
  };
  items: Pair[];
  note?: string;
}

export interface Presets {
  title: string;
  intro: string;
  points?: string[];
  saidLabel: string;
  said: string;
  outputs: { name: string; desc: string; text: string }[];
  note?: string;
  scenes?: Scenes;
}

/** One application a scene applies to, drawn as its mark (or one of the site's icons, for the
 *  domains, which list no application) with its name under it. */
export interface SceneApp {
  name: string;
  mark?: SceneAppMark;
  icon?: IconName;
}

export interface SceneTools {
  label: string;
  apps: SceneApp[];
  /** The tools without a mark, in words. */
  more?: string;
}

export interface SceneItem {
  name: string;
  preset: string;
  /** The applications drawn as marks. */
  apps?: SceneApp[];
  /** The applications without a mark, in words ("and VS Code, Windows Terminal…"). */
  more?: string;
  /** Tools that run inside the scene's applications (coding agents in a terminal), drawn as a second
   *  group of marks under their label: the scene applies to them through the application around them. */
  tools?: SceneTools;
  /** The extra instruction the scene gives AI polish, as the app has it. */
  instruction?: string;
  /** Words about the scene, for one with no instruction or no applications. */
  body?: string;
}

export interface Scenes {
  title: string;
  note?: string;
  /** The labels of a scene card's preset and instruction. */
  labels?: { preset: string; instruction: string };
  items: SceneItem[];
}

export interface Chip {
  name: string;
  mark?: MarkName;
  icon?: IconName;
}

export interface Mode {
  icon: IconName;
  label: string;
  badge?: string;
  title: string;
  /** No longer drawn, since the modes are one comparison table; still accepted so a page
   *  written for the earlier cards builds. */
  flow?: { from: string; to: string; icon: IconName; local: boolean };
  assure: string;
  specs: Term[];
  chipsLabel: string;
  chips: Chip[];
}

export interface Modes {
  title: string;
  intro?: string;
  /** No longer drawn, like `Mode.flow`; still accepted. */
  scope?: string;
  items: Mode[];
  polish?: { title: string; body: string; marks: { name: string; mark: MarkName }[] };
  /** inline */
  note?: string;
}

/** How one dictation is processed (`home.flow`): the steps in order, each with its options. */
export interface Flow {
  title: string;
  intro?: string;
  /** `tag`: a short word beside the step's name, such as that it can be switched off. */
  steps: { icon: IconName; name: string; text: string; tag?: string }[];
  /** inline */
  note?: string;
}

/** One feature of `home.more`. It shows at most one piece of evidence: key caps, chips, a chain of
 *  steps, a line of code or a correction (what was heard → what is written). */
export interface MoreItem {
  title: string;
  /** inline */
  body: string;
  /** Spans two columns from 640 px. */
  wide?: boolean;
  keys?: string[];
  chips?: string[];
  chain?: string[];
  code?: string;
  swap?: { from: string; to: string };
  /** inline: the guide page that covers it, as a Markdown link. Not `link`, which the build reads
   *  as a bare path (config/shared.ts). */
  guide?: string;
}

export interface More {
  title: string;
  intro?: string;
  items: MoreItem[];
  /** inline */
  note?: string;
}

export interface PhoneV2 {
  title: string;
  intro: string;
  items: { icon: IconName; title: string; body: string }[];
  figure: { back: Img; front: Img; caption?: string };
  /** inline: a line of links under the items. */
  links?: string;
}

export interface PlatformCards {
  title: string;
  intro?: string;
  cards: { name: string; status: Status; specs: Term[] }[];
  /** inline: the line under the install commands, which are the page's own Markdown. */
  install?: string;
  note?: string;
}

export interface Faq {
  title: string;
  /** inline */
  intro?: string;
  /** `a` is inline. */
  items: { q: string; a: string }[];
}

export interface Closer {
  title: string;
  body?: string;
  actions: { text: string; link: string; theme: 'brand' | 'alt'; icon?: IconName }[];
  /** The shortcut beside the closing words, one key cap per entry (`["Ctrl", "Alt", "Space"]`). */
  keys?: string[];
}

export interface HomeV2 {
  /** The short lines under the hero's buttons. */
  checks: string[];
  try?: TryBand;
  scene: Scene;
  /** How a dictation is processed; optional, so a page written before it builds. */
  flow?: Flow;
  pairs: Pairs;
  presets: Presets;
  modes: Modes;
  /** More features; optional, like `flow`. */
  more?: More;
  phone: PhoneV2;
  platforms: PlatformCards;
  faq: Faq;
  closer: Closer;
}

// ---- The keyboard layout ------------------------------------------------------------------
// Text fields marked "inline" are as in the layout before it. A `title` may carry `|` where its
// line may break. Every picture of the overlay leaves the waveform out; `wave` names what the take
// was for, and the page draws the app's waveform in that colour in its place.

export const WAVES = ['talk', 'translate', 'ask'] as const;
export type WaveName = (typeof WAVES)[number];

/** A picture of the overlay. With `wave` it is a take in progress. */
export interface Overlay extends Img {
  wave?: WaveName;
}

/** The demonstration the main key starts: one real dictation, word by word. */
export interface TakeDemo {
  /** Which recording moves the waveform and the keys (theme/keyboard/voice.ts). */
  voice: VoiceName;
  /** The overlay while speaking: what shows before the demonstration runs. */
  still: Overlay;
  /** The same overlay after each word and, last, with the inserted text: frames of `still`'s size
   *  under each other, 12 px apart, with `at` the second each one is shown from. The last frame
   *  follows the recording and has no time. */
  frames: { src: string; dark: string; at: number[] };
  /** The main key's name, read out by a screen reader. */
  key: string;
  /** The words under the key: before it runs, while it runs and once it is over. */
  hints: { start: string; stop: string; again: string };
  caption: string;
}

/** What was said beside what was written. */
export interface Tidied {
  /** inline: the words said, with what polish dropped struck through. */
  said: string;
  written: string;
}

export interface PolishBand extends Tidied {
  title: string;
  intro: string;
  labels: { said: string; written: string };
  /** What was struck, counted, and what was kept. */
  tally: string;
  examples: (Tidied & { where: string })[];
  /** inline */
  note?: string;
}

/** The film. A file the site does not have yet leaves the band out, or the poster to the site's
 *  own picture (config/film.ts). */
export interface Film {
  title: string;
  src: string;
  poster?: string;
  /** The cut for a phone held upright. */
  portrait?: { src: string; poster?: string };
  /** The button over the poster, the link in the hero and the line under the film. */
  play: string;
  link: string;
  caption: string;
  /** What the reader is told when the file does not load. */
  failed: string;
}

export interface SceneWords {
  /** The key that leads to the scene. */
  name: string;
  title: string;
  text: string;
}

/** A take in two pictures: while speaking and after inserting. */
export interface SceneTake extends SceneWords {
  /** inline */
  said: string;
  live: Overlay;
  done: Overlay;
}

/** One scene at a time on a wide screen, a plain list elsewhere. */
export interface SceneBand {
  label: string;
  labels: { live: string; done: string };
  ask: SceneWords & { cases: { label: string; selection: string; code?: boolean; done: Overlay }[] };
  translate: SceneTake;
  agents: SceneTake;
  themes: SceneWords & { items: { name: string; image: Img }[] };
}

/** Prompts spoken to coding agents. `list` follows `written` as numbered lines. */
export interface PromptBand {
  title: string;
  intro: string;
  labels: { said: string };
  /** `written` may carry `code` marks. */
  examples: { said: string; label: string; written: string; list?: string[] }[];
  columns: { title: string; text: string; apps?: SceneApp[]; link?: string; linkText?: string }[];
  note?: string;
}

export interface WayBand {
  title: string;
  /** The tabs' name for a screen reader. */
  label: string;
  /** Describes the picture of the keys. */
  alt: string;
  items: { name: string; way: WaveName; text: string; done: Overlay }[];
  /** inline */
  note?: string;
}

export interface OutputBand {
  title: string;
  intro: string;
  label: string;
  saidLabel: string;
  said: string;
  outputs: { name: string; label: string; text: string; lang?: string }[];
  scenes: { title: string; text: string; apps: SceneApp[] }[];
  note?: string;
}

/** Three ways to recognise speech, compared line by line. */
export interface CompareBand {
  title: string;
  intro: string;
  columns: { name: string; tag?: string }[];
  rows: { name: string; cells: string[] }[];
  vendors: { title: string; items: Chip[] };
  /** inline */
  note?: string;
}

export interface PhoneBand {
  title: string;
  intro: string;
  image: Img;
  /** In its place on a phone, where the words in `image` would be too small to read. */
  narrow?: Img;
  caption: string;
  /** `text` is inline. */
  items: { title: string; text: string }[];
}

export interface InstallBand {
  title: string;
  cards: { name: string; lines: string[] }[];
  /** inline */
  note?: string;
}

export interface HomeV3 {
  take: TakeDemo;
  polish: PolishBand;
  film?: Film;
  scenes: SceneBand;
  prompts: PromptBand;
  ways: WayBand;
  presets: OutputBand;
  modes: CompareBand;
  phone: PhoneBand;
  more: { label: string; items: { title: string; text: string; link: string }[] };
  install: InstallBand;
  faq: Faq;
  closer: { title: string; body: string; actions: { text: string; link: string; theme: 'brand' | 'alt' }[] };
}

export type Home = HomeV1 | HomeV2 | HomeV3;

const has = (home: unknown, key: string): boolean => typeof home === 'object' && home !== null && key in home;

export function isV2(home: unknown): home is HomeV2 {
  return has(home, 'scene') && !has(home, 'take');
}

/** Whether a page uses the keyboard layout. */
export function isV3(home: unknown): home is HomeV3 {
  return has(home, 'take');
}

// ---- Checks ------------------------------------------------------------------------------

type Check = (value: unknown, path: string, problems: string[]) => void;

const str =
  (optional = false): Check =>
  (v, path, problems) => {
    if (v === undefined && optional) return;
    if (typeof v !== 'string' || v.trim() === '') problems.push(`${path}: expected a non-empty string`);
  };

const num: Check = (v, path, problems) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) problems.push(`${path}: expected a positive number`);
};

const bool: Check = (v, path, problems) => {
  if (typeof v !== 'boolean') problems.push(`${path}: expected true or false`);
};

const oneOf =
  (values: readonly string[], optional = false): Check =>
  (v, path, problems) => {
    if (v === undefined && optional) return;
    if (!values.includes(v as string)) problems.push(`${path}: expected one of ${values.join(', ')}`);
  };

const status = oneOf(STATUSES);

const list =
  (item: Check, min = 1): Check =>
  (v, path, problems) => {
    if (!Array.isArray(v) || v.length < min) {
      problems.push(`${path}: expected a list with at least ${min} item(s)`);
      return;
    }
    v.forEach((entry, i) => item(entry, `${path}[${i}]`, problems));
  };

const optionalList =
  (item: Check): Check =>
  (v, path, problems) => {
    if (v === undefined) return;
    list(item, 1)(v, path, problems);
  };

const obj =
  (fields: Record<string, Check>): Check =>
  (v, path, problems) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) {
      problems.push(`${path}: expected an object`);
      return;
    }
    const record = v as Record<string, unknown>;
    for (const [key, check] of Object.entries(fields)) check(record[key], `${path}.${key}`, problems);
    for (const key of Object.keys(record)) {
      if (!(key in fields)) problems.push(`${path}.${key}: unknown field`);
    }
  };

const optional =
  (check: Check): Check =>
  (v, path, problems) => {
    if (v !== undefined) check(v, path, problems);
  };

const shot = obj({ light: str(), dark: str(), width: num, height: num, alt: str() });
const img = obj({ src: str(), dark: str(true), width: num, height: num, alt: str() });
const term = obj({ term: str(), text: str() });

const TRY: Check = optional(
  obj({
    title: str(),
    body: str(),
    heard: str(),
    polished: str(),
    action: obj({ text: str(), link: str() }),
  }),
);

const HOME_V1: Check = obj({
  facts: list(obj({ term: str(), text: str() }), 2),
  try: TRY,
  visual: obj({ home: shot, pill: list(shot, 1) }),
  index: obj({
    title: str(),
    intro: str(true),
    groups: list(
      obj({
        name: str(),
        items: list(obj({ title: str(), body: str(), status, link: str(true) })),
      }),
    ),
  }),
  steps: obj({
    title: str(),
    items: list(obj({ title: str(), body: str(), keys: optionalList(str()) }), 2),
  }),
  models: obj({
    columns: list(str(), 4),
    rows: list(
      obj({ name: str(), size: str(), languages: str(), device: str(), note: str(true) }),
    ),
    caption: str(true),
  }),
  polish: obj({
    heardLabel: str(),
    heard: str(),
    typedLabel: str(),
    typed: str(),
    caption: str(true),
  }),
  phone: obj({ items: list(obj({ title: str(), body: str() })) }),
  platforms: obj({
    title: str(),
    intro: str(true),
    columns: list(str(), 2),
    rows: list(obj({ name: str(), status, cells: list(str()) })),
    note: str(true),
  }),
  privacy: obj({
    title: str(),
    intro: str(true),
    sendsLabel: str(),
    modes: list(obj({ name: str(), sends: str(), detail: str() })),
  }),
  roadmap: obj({
    title: str(),
    intro: str(true),
    items: list(obj({ title: str(), body: str(), status })),
    notPlanned: obj({ title: str(), items: list(str()) }),
  }),
});

const icon = oneOf(ICONS);
const mark = oneOf(MARKS);

/** The evidence fields a `more` item may carry, one at most. */
const MORE_EVIDENCE = ['keys', 'chips', 'chain', 'code', 'swap'] as const;

const HOME_V2: Check = obj({
  checks: list(str(), 2),
  try: TRY,
  scene: obj({
    steps: list(str(), 2),
    live: img,
    label: str(),
    result: str(),
    inserted: img,
    caption: str(),
  }),
  pairs: obj({
    title: str(),
    intro: str(true),
    labels: obj({
      said: str(),
      inserted: str(),
      edit: str(),
      selection: str(),
      replaced: str(),
      actual: str(),
      example: str(),
    }),
    items: list(
      obj({
        kind: oneOf(['dictation', 'edit']),
        source: oneOf(['actual', 'example']),
        said: str(),
        selection: str(true),
        result: str(),
      }),
    ),
    note: str(true),
  }),
  presets: obj({
    title: str(),
    intro: str(),
    points: optionalList(str()),
    saidLabel: str(),
    said: str(),
    outputs: list(obj({ name: str(), desc: str(), text: str() }), 2),
    note: str(true),
    scenes: optional(
      obj({
        title: str(),
        note: str(true),
        labels: optional(obj({ preset: str(), instruction: str() })),
        items: list(
          obj({
            name: str(),
            preset: str(),
            apps: optionalList(obj({ name: str(), mark: oneOf(SCENE_APP_MARKS, true), icon: oneOf(ICONS, true) })),
            more: str(true),
            tools: optional(
              obj({
                label: str(),
                apps: list(obj({ name: str(), mark: oneOf(SCENE_APP_MARKS, true), icon: oneOf(ICONS, true) })),
                more: str(true),
              }),
            ),
            instruction: str(true),
            body: str(true),
          }),
        ),
      }),
    ),
  }),
  flow: optional(
    obj({
      title: str(),
      intro: str(true),
      steps: list(obj({ icon, name: str(), text: str(), tag: str(true) }), 3),
      note: str(true),
    }),
  ),
  more: optional(
    obj({
      title: str(),
      intro: str(true),
      items: list(
        obj({
          title: str(),
          body: str(),
          wide: optional(bool),
          keys: optionalList(str()),
          chips: optionalList(str()),
          chain: optionalList(str()),
          code: str(true),
          swap: optional(obj({ from: str(), to: str() })),
          guide: str(true),
        }),
        2,
      ),
      note: str(true),
    }),
  ),
  modes: obj({
    title: str(),
    intro: str(true),
    scope: str(true),
    items: list(
      obj({
        icon,
        label: str(),
        badge: str(true),
        title: str(),
        flow: optional(obj({ from: str(), to: str(), icon, local: bool })),
        assure: str(),
        specs: list(term),
        chipsLabel: str(),
        chips: list(obj({ name: str(), mark: oneOf(MARKS, true), icon: oneOf(ICONS, true) })),
      }),
    ),
    polish: optional(
      obj({ title: str(), body: str(), marks: list(obj({ name: str(), mark })) }),
    ),
    note: str(true),
  }),
  phone: obj({
    title: str(),
    intro: str(),
    items: list(obj({ icon, title: str(), body: str() })),
    figure: obj({ back: img, front: img, caption: str(true) }),
    links: str(true),
  }),
  platforms: obj({
    title: str(),
    intro: str(true),
    cards: list(obj({ name: str(), status, specs: list(term) })),
    install: str(true),
    note: str(true),
  }),
  faq: obj({
    title: str(),
    intro: str(true),
    items: list(obj({ q: str(), a: str() })),
  }),
  closer: obj({
    title: str(),
    body: str(true),
    actions: list(obj({ text: str(), link: str(), theme: oneOf(['brand', 'alt']), icon: oneOf(ICONS, true) })),
    keys: optionalList(str()),
  }),
});

const overlay = obj({ src: str(), dark: str(true), width: num, height: num, alt: str(), wave: oneOf(WAVES, true) });
const sceneApps = list(obj({ name: str(), mark: oneOf(SCENE_APP_MARKS, true), icon: oneOf(ICONS, true) }));
const words = { name: str(), title: str(), text: str() };
const sceneTake = obj({ ...words, said: str(), live: overlay, done: overlay });
const seconds: Check = (v, path, problems) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) problems.push(`${path}: expected a number of seconds`);
};

const HOME_V3: Check = obj({
  take: obj({
    voice: oneOf(VOICES),
    still: overlay,
    frames: obj({ src: str(), dark: str(), at: list(seconds, 2) }),
    key: str(),
    hints: obj({ start: str(), stop: str(), again: str() }),
    caption: str(),
  }),
  polish: obj({
    title: str(),
    intro: str(),
    labels: obj({ said: str(), written: str() }),
    said: str(),
    written: str(),
    tally: str(),
    examples: list(obj({ where: str(), said: str(), written: str() })),
    note: str(true),
  }),
  film: optional(
    obj({
      title: str(),
      src: str(),
      poster: str(true),
      portrait: optional(obj({ src: str(), poster: str(true) })),
      play: str(),
      link: str(),
      caption: str(),
      failed: str(),
    }),
  ),
  scenes: obj({
    label: str(),
    labels: obj({ live: str(), done: str() }),
    ask: obj({ ...words, cases: list(obj({ label: str(), selection: str(), code: optional(bool), done: overlay })) }),
    translate: sceneTake,
    agents: sceneTake,
    themes: obj({ ...words, items: list(obj({ name: str(), image: img }), 2) }),
  }),
  prompts: obj({
    title: str(),
    intro: str(),
    labels: obj({ said: str() }),
    examples: list(obj({ said: str(), label: str(), written: str(), list: optionalList(str()) })),
    columns: list(obj({ title: str(), text: str(), apps: optional(sceneApps), link: str(true), linkText: str(true) })),
    note: str(true),
  }),
  ways: obj({
    title: str(),
    label: str(),
    alt: str(),
    items: list(obj({ name: str(), way: oneOf(WAVES), text: str(), done: overlay }), 2),
    note: str(true),
  }),
  presets: obj({
    title: str(),
    intro: str(),
    label: str(),
    saidLabel: str(),
    said: str(),
    outputs: list(obj({ name: str(), label: str(), text: str(), lang: str(true) }), 2),
    scenes: list(obj({ title: str(), text: str(), apps: sceneApps })),
    note: str(true),
  }),
  modes: obj({
    title: str(),
    intro: str(),
    columns: list(obj({ name: str(), tag: str(true) }), 2),
    rows: list(obj({ name: str(), cells: list(str(), 2) })),
    vendors: obj({ title: str(), items: list(obj({ name: str(), mark: oneOf(MARKS, true), icon: oneOf(ICONS, true) })) }),
    note: str(true),
  }),
  phone: obj({ title: str(), intro: str(), image: img, narrow: optional(img), caption: str(), items: list(obj({ title: str(), text: str() })) }),
  more: obj({ label: str(), items: list(obj({ title: str(), text: str(), link: str() })) }),
  install: obj({ title: str(), cards: list(obj({ name: str(), lines: list(str()) })), note: str(true) }),
  faq: obj({ title: str(), intro: str(true), items: list(obj({ q: str(), a: str() })) }),
  closer: obj({
    title: str(),
    body: str(),
    actions: list(obj({ text: str(), link: str(), theme: oneOf(['brand', 'alt']) })),
  }),
});

/** What the lists of the keyboard layout owe each other. */
function checkV3(home: HomeV3, problems: string[]): void {
  home.take?.frames?.at?.forEach((at, i, all) => {
    if (i > 0 && at < (all[i - 1] ?? 0)) problems.push(`home.take.frames.at[${i}]: earlier than the frame before it`);
  });
  home.modes?.rows?.forEach((row, i) => {
    if (row?.cells?.length !== home.modes.columns?.length) {
      problems.push(`home.modes.rows[${i}].cells: expected ${home.modes.columns?.length} cells, one per column`);
    }
  });
  home.prompts?.columns?.forEach((column, i) => {
    if ((column?.link === undefined) !== (column?.linkText === undefined)) {
      problems.push(`home.prompts.columns[${i}]: give a link and its linkText together`);
    }
  });
  const apps = [
    ...(home.prompts?.columns ?? []).map((column, i) => ({ list: column?.apps, path: `home.prompts.columns[${i}].apps` })),
    ...(home.presets?.scenes ?? []).map((scene, i) => ({ list: scene?.apps, path: `home.presets.scenes[${i}].apps` })),
    { list: home.modes?.vendors?.items, path: 'home.modes.vendors.items' },
  ];
  for (const { list: items, path } of apps) {
    items?.forEach((item, i) => {
      if (item?.mark !== undefined && item?.icon !== undefined) problems.push(`${path}[${i}]: give a mark or an icon, not both`);
    });
  }
}

/** Throws, listing every problem at once, when `frontmatter.home` does not match {@link Home}. */
export function validateHome(page: string, frontmatter: Record<string, unknown>): void {
  const problems: string[] = [];
  const raw = frontmatter.home;
  if (isV3(raw)) {
    HOME_V3(raw, 'home', problems);
    checkV3(raw, problems);
  } else if (isV2(raw)) {
    HOME_V2(raw, 'home', problems);
    // A voice edit has a selection to act on; a dictation has none.
    raw.pairs?.items?.forEach((pair, i) => {
      if (pair?.kind === 'edit' && pair.selection === undefined) {
        problems.push(`home.pairs.items[${i}].selection: a voice edit needs the selected text`);
      }
      if (pair?.kind === 'dictation' && pair.selection !== undefined) {
        problems.push(`home.pairs.items[${i}].selection: only a voice edit has a selection`);
      }
    });
    // A scene says something besides its name: its applications, its instruction or its words; an
    // application shows its mark or one of the site's icons, not both.
    raw.presets?.scenes?.items?.forEach((scene, i) => {
      if (scene?.apps === undefined && scene?.instruction === undefined && scene?.body === undefined) {
        problems.push(`home.presets.scenes.items[${i}]: give its apps, its instruction or a body`);
      }
      scene?.apps?.forEach((app, j) => {
        if (app?.mark !== undefined && app?.icon !== undefined) {
          problems.push(`home.presets.scenes.items[${i}].apps[${j}]: give a mark or an icon, not both`);
        }
      });
      scene?.tools?.apps?.forEach((app, j) => {
        if (app?.mark !== undefined && app?.icon !== undefined) {
          problems.push(`home.presets.scenes.items[${i}].tools.apps[${j}]: give a mark or an icon, not both`);
        }
      });
    });
    // A feature shows one piece of evidence at most.
    raw.more?.items?.forEach((item, i) => {
      const given = MORE_EVIDENCE.filter((key) => item?.[key] !== undefined);
      if (given.length > 1) problems.push(`home.more.items[${i}]: give one of ${given.join(', ')}, not several`);
    });
    // A chip shows a vendor's mark or one of the site's icons, not both.
    raw.modes?.items?.forEach((mode, i) =>
      mode?.chips?.forEach((chip, j) => {
        if (chip?.mark !== undefined && chip?.icon !== undefined) {
          problems.push(`home.modes.items[${i}].chips[${j}]: give a mark or an icon, not both`);
        }
      }),
    );
  } else {
    HOME_V1(raw, 'home', problems);
    const home = raw as HomeV1 | undefined;
    // The platform table's rows must have one cell per column after the name column.
    home?.platforms?.rows?.forEach((row, i) => {
      if (Array.isArray(row?.cells) && Array.isArray(home.platforms.columns) && row.cells.length !== home.platforms.columns.length - 1) {
        problems.push(`home.platforms.rows[${i}].cells: expected ${home.platforms.columns.length - 1} cells, one per column after the first`);
      }
    });
  }
  if (problems.length > 0) {
    throw new Error(`${page}: the home frontmatter does not match theme/data/home-schema.ts\n  ${problems.join('\n  ')}`);
  }
}
