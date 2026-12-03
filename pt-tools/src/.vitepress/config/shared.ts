/** Locale-independent build, metadata, search and theme settings. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type HeadConfig } from 'vitepress';
import { validateHome } from '../theme/data/home-schema';

/**
 * Every `link` field of the home pages' `hero:` and `home:`, by page. They are data, not Markdown
 * links, so VitePress's dead-link check does not see them; buildEnd checks each site path and its
 * anchor against the pages the build emitted (after godot-mcp's config/shared.ts).
 */
const frontmatterLinks = new Map<string, string[]>();

function collectLinks(value: unknown, into: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => collectLinks(item, into));
  else if (typeof value === 'object' && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      if (key === 'link' && typeof item === 'string') into.push(item);
      else collectLinks(item, into);
    }
  }
  return into;
}

/** The HTML file the build emitted for a site path: `/guide/x` → guide/x.html, `/en/` → en/index.html. */
function emittedPage(outDir: string, path: string): string | undefined {
  const rel = decodeURI(path).replace(/^\//, '');
  const candidates = rel === '' || rel.endsWith('/') ? [`${rel}index.html`] : [`${rel}.html`, `${rel}/index.html`];
  return candidates.map((candidate) => join(outDir, candidate)).find((file) => existsSync(file));
}

const escapeAttribute = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Where the site is served inside firlab.app. Pages link without it; VitePress adds it. */
const BASE = '/pt-tools/';
const HOST = 'https://firlab.app/pt-tools';

/**
 * Pages written in Chinese only: the development guide and the design documents. The
 * sync script gives each an English placeholder at the same path under /en/, because
 * VitePress's language switch maps the current path onto the other locale unchanged.
 */
const CHINESE_ONLY = /^(design\/|development\.md$)/;

/** `guide/install.md` → `https://firlab.app/pt-tools/guide/install`; `en/index.md` → `…/en/`. */
function pageUrl(relativePath: string): string {
  const path = relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
  return `${HOST}/${path}`;
}

const REPO = 'https://github.com/sunerpy/pt-tools';

/**
 * Lines that are not running text: headings, quotes and admonitions, tables, HTML and components,
 * containers, images and badges, list items, horizontal rules, and the bold `**状态**：…` label
 * lines the design documents open with.
 */
const NOT_PROSE = /^(#|>|\||<|:::|!\[|\[!\[|[-*+]\s|\d+[.)]\s|(-{3,}|\*{3,}|_{3,})$|\*\*[^*]+\*\*\s*[：:])/;

const HAN = '\\p{Script=Han}，。、；：！？「」『』（）《》';

/** Markdown inline syntax to the words a reader sees. */
function plainText(markdown: string): string {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/\\([\\`*_{}[\]()#+\-.!|>])/g, '$1')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(new RegExp(`([${HAN}])\\s*\\n\\s*([${HAN}])`, 'gu'), '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** `text` split after each sentence's closing punctuation (and a closing quote or bracket after it). */
function sentences(text: string, english: boolean): string[] {
  const parts: string[] = [];
  let start = 0;
  for (const match of text.matchAll(english ? /[.!?]+(?=\s|$)/g : /[。！？]+[」』）”]?/g)) {
    const end = (match.index ?? 0) + match[0].length;
    parts.push(text.slice(start, end).trim());
    start = end;
  }
  parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

/**
 * `text` cut before the last clause break within `limit`, outside brackets and quotes where there
 * is one, with an ellipsis; a break in the first 40% does not count.
 */
function cutAtClause(text: string, limit: number, english: boolean): string {
  let depth = 0;
  let outside = -1;
  let inside = -1;
  for (let i = 0; i < Math.min(text.length, limit); i++) {
    const c = text[i];
    if ('（(「『《“'.includes(c)) depth++;
    else if ('）)」』》”'.includes(c)) depth = Math.max(0, depth - 1);
    else if (i >= limit * 0.4 && (english ? /[,;:]/.test(c) && text[i + 1] === ' ' : '，；：、'.includes(c))) {
      if (depth === 0) outside = i;
      else inside = i;
    }
  }
  let cut = outside >= 0 ? outside : inside >= 0 ? inside : limit;
  if (cut === limit && english) cut = Math.max(text.lastIndexOf(' ', limit), Math.floor(limit * 0.4));
  return `${text.slice(0, cut).trimEnd()}…`;
}

/**
 * `text` in whole sentences up to `limit` characters. A sentence that would leave the description
 * under 40% of the limit is kept whole when it fits in one and a half times the limit, and is cut at
 * a clause otherwise. A last sentence that only introduces a list (「有两种搜法：」) is dropped.
 */
function clip(text: string, limit: number, english: boolean): string {
  const parts = sentences(text, english);
  if (parts.length > 1 && /[：:]$/.test(parts[parts.length - 1])) parts.pop();
  let out = '';
  for (const part of parts) {
    const next = out === '' ? part : `${out}${english ? ' ' : ''}${part}`;
    if (next.length > limit) {
      if (out.length >= limit * 0.4) return out;
      return next.length <= limit * 1.5 ? next : cutAtClause(next, limit, english);
    }
    out = next;
  }
  return out;
}

/**
 * A page's description when its frontmatter has none: the running text between its title and its
 * first section heading, in whole sentences that fit a search result (about 120 characters for
 * Chinese, 160 for English; see clip). Only the home pages have frontmatter: the others are plain
 * GitHub Markdown, where a frontmatter block shows as a table, so without this every guide page
 * would repeat the locale's description in search results and link previews. Undefined when the
 * page opens with no running text; the locale's description then stays.
 */
function describe(markdown: string, english: boolean): string | undefined {
  const paragraphs: string[] = [];
  let lines: string[] = [];
  const flush = () => {
    if (lines.length > 0) paragraphs.push(plainText(lines.join('\n')));
    lines = [];
  };
  let titled = false;
  let fenced = false;
  for (const line of markdown.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')) {
    const text = line.trim();
    if (/^(```|~~~)/.test(text)) {
      fenced = !fenced;
      flush();
    } else if (fenced) {
      continue;
    } else if (!titled) {
      titled = /^# /.test(text);
    } else if (/^#{2,6}\s/.test(text) && (paragraphs.length > 0 || lines.length > 0)) {
      break;
    } else if (text === '' || NOT_PROSE.test(text)) {
      flush();
    } else {
      lines.push(text);
    }
  }
  flush();
  const text = paragraphs.filter(Boolean).join(english ? ' ' : '');
  return text === '' ? undefined : clip(text, english ? 160 : 120, english);
}

/**
 * The home pages' SoftwareApplication structured data, in the page's language (after the Voltip
 * site's). PTTools is how the name is often typed in a search. No `softwareVersion`: it lives in
 * the root's `src/i18n/versions.ts`, this sub-site is also built from checkouts that hold only
 * `pt-tools/`, and the main site's catalog states it. No rating or review either: there are none
 * to report (firlab `src/i18n/schema.ts`).
 */
function softwareApplication(relativePath: string, description: string): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'pt-tools',
    alternateName: 'PTTools',
    description,
    url: pageUrl(relativePath),
    inLanguage: relativePath.startsWith('en/') ? 'en' : 'zh-CN',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Linux, Windows',
    downloadUrl: `${REPO}/releases`,
    license: 'https://spdx.org/licenses/MIT.html',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    image: `${HOST}/og.png`,
    sameAs: [REPO, 'https://hub.docker.com/r/sunerpy/pt-tools'],
  };
  // In a <script> element, `<` must not start `</script>`.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * vitesse-light and vitesse-dark, with every token colour below 4.5:1 on this site's code
 * background (#F3F6FA light, #0C0F13 dark) moved to the nearest colour of the same hue that
 * reaches 4.6:1 — the table the Voltip site measured (firlab DESIGN.md §10); the
 * backgrounds are the same.
 */
const CODE_CONTRAST: Record<'light' | 'dark', Record<string, string>> = {
  light: {
    '#999999': '#6F6F6F',
    '#2E8F82': '#127D70',
    '#B07D48': '#96652F',
    '#B5695977': '#876863',
    '#B56959': '#A55B4B',
    '#A0ADA0': '#667266',
    '#59873A': '#4E7B2E',
    '#99841877': '#787042',
    '#998418': '#816E06',
    '#AB5959': '#A95757',
    '#A65E2B': '#A55D2A',
    '#2F798A': '#2E7889',
  },
  dark: {
    '#666666': '#7C7C7C',
    '#C98A7D77': '#947571',
    '#758575DD': '#718072',
    '#B8A96577': '#827D5E',
  },
};

const ZH_ALERT_TITLES: Record<string, string> = {
  tip: '提示',
  note: '说明',
  info: '信息',
  important: '重要',
  warning: '注意',
  caution: '警告',
  danger: '危险',
};

export const shared = defineConfig({
  title: 'pt-tools',
  description: '面向 PT 站点的自动化管理工具：RSS 自动下载、刷流与 IYUU 辅种、媒体库整理、多站点统计与下载器管理，手机 App 和 QQ、Telegram 上的 ChatOps。',
  lang: 'zh-CN',
  base: BASE,

  srcDir: '.',
  outDir: '../dist',
  cacheDir: '../.vitepress-cache',

  cleanUrls: true,
  // A link to a page that does not exist fails the build instead of shipping a 404.
  ignoreDeadLinks: false,
  // The page dates would be the sync commit's, not the author's, so none are shown.
  lastUpdated: false,
  srcExclude: ['README.md'],

  vite: {
    resolve: {
      // VitePress's home layout has no main landmark; theme/components/HomeMain.vue is the
      // same component with a <main> root (VitePress's documented way to override one).
      alias: [
        {
          find: /^.*\/VPHome\.vue$/,
          replacement: fileURLToPath(new URL('../theme/components/HomeMain.vue', import.meta.url)),
        },
      ],
    },
  },

  sitemap: {
    // The trailing slash matters: sitemap entries are relative paths resolved against it.
    hostname: `${HOST}/`,
    // The English placeholders of the Chinese-only pages say "read it in Chinese" and
    // nothing else; they are noindex and stay out of the sitemap.
    transformItems: (items) => items.filter((item) => !/^\/?en\/(design\/|development$)/.test(item.url)),
  },

  markdown: {
    theme: { light: 'vitesse-light', dark: 'vitesse-dark' },
    // The pages are plain GitHub Markdown, read on GitHub as well as here; markdown-it-attrs
    // would read a trailing `{…}` (a template placeholder in a table, say) as HTML
    // attributes and break the page. No page on this site uses `{#id}` or `{.class}`.
    attrs: { disable: true },
    codeTransformers: [
      {
        name: 'pt-tools:code-contrast',
        postprocess(html) {
          return html.replace(
            /--shiki-(light|dark):(#[0-9A-Fa-f]{6}(?:[0-9A-Fa-f]{2})?)/g,
            (match, theme: 'light' | 'dark', colour: string) => {
              const fixed = CODE_CONTRAST[theme][colour.toUpperCase()];
              return fixed ? `--shiki-${theme}:${fixed}` : match;
            },
          );
        },
      },
    ],
    // The pages use GitHub's alert syntax (`> [!WARNING]`), which VitePress titles with one
    // site-wide label set. Chinese is the root locale here, so a Chinese page gets Chinese
    // titles and an English page keeps VitePress's; a title written after the marker wins.
    config(md) {
      const render = md.renderer.rules.github_alert_open;
      if (!render) return;
      md.renderer.rules.github_alert_open = (tokens, idx, options, env, self) => {
        const meta = tokens[idx].meta as { title: string; type: string };
        const english = String(env?.relativePath ?? '').startsWith('en/');
        if (!english && meta.title === meta.type.toUpperCase()) {
          meta.title = ZH_ALERT_TITLES[meta.type] ?? meta.title;
        }
        return render(tokens, idx, options, env, self);
      };
    },
  },

  // VitePress does not prefix `head` with the base: these paths carry it themselves.
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${BASE}pt-tools-logo.svg` }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#F3F6FA' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#0C0F13' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'pt-tools' }],
    ['meta', { property: 'og:image', content: `${HOST}/og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],

  // The home pages carry their data in frontmatter; a missing or misspelt field
  // would render an empty band, so it fails the build here instead. Every other page
  // gets its description from its opening text (describe).
  transformPageData(pageData, { siteConfig }) {
    if (pageData.relativePath === 'index.md' || pageData.relativePath === 'en/index.md') {
      validateHome(pageData.relativePath, pageData.frontmatter);
      frontmatterLinks.set(pageData.relativePath, collectLinks([pageData.frontmatter.hero, pageData.frontmatter.home]));
      return;
    }
    if (pageData.description) return;
    const file = join(siteConfig.srcDir, pageData.relativePath);
    if (!existsSync(file)) return;
    const description = describe(readFileSync(file, 'utf8'), pageData.relativePath.startsWith('en/'));
    if (description) return { description };
  },

  // A link field names a page and, after `#`, one of its heading ids: both must exist in what the
  // build emitted. Web addresses are not fetched.
  buildEnd(siteConfig) {
    const dead: string[] = [];
    for (const [page, links] of frontmatterLinks) {
      for (const link of links) {
        if (!link.startsWith('/')) continue;
        const hash = link.indexOf('#');
        const path = hash < 0 ? link : link.slice(0, hash);
        const anchor = hash < 0 ? '' : decodeURIComponent(link.slice(hash + 1));
        const file = emittedPage(siteConfig.outDir, path);
        if (!file) {
          dead.push(`${page}: ${link} (no such page)`);
        } else if (anchor && !readFileSync(file, 'utf8').includes(` id="${escapeAttribute(anchor)}"`)) {
          dead.push(`${page}: ${link} (that page has no heading #${anchor})`);
        }
      }
    }
    if (dead.length > 0) throw new Error(`dead links in the home frontmatter:\n  ${dead.join('\n  ')}`);
  },

  // One canonical URL per page, and hreflang pairs between the two languages, with the
  // Chinese page as the default. A Chinese-only page is canonical on its own and its
  // English placeholder declares no URL (it is noindex). Every page also gets Open Graph
  // and Twitter titles and descriptions from its own title and description, so a shared
  // link shows the page rather than the site, and the home pages carry the
  // SoftwareApplication structured data.
  transformHead({ pageData, title, description }) {
    if (pageData.isNotFound) return [];
    const rel = pageData.relativePath;
    const english = rel.startsWith('en/');
    const base = english ? rel.slice('en/'.length) : rel;
    // VitePress writes its own description tag without escaping the text, which breaks the
    // attribute at the first `"` (「把"上新"事件…」); a description tag here replaces it and is escaped.
    const social: HeadConfig[] = [
      ['meta', { name: 'description', content: description }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { property: 'og:locale', content: english ? 'en_US' : 'zh_CN' }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
    ];
    if (english && CHINESE_ONLY.test(base)) return social;
    const head: HeadConfig[] = [
      ...social,
      ['meta', { property: 'og:url', content: pageUrl(rel) }],
      ['link', { rel: 'canonical', href: pageUrl(rel) }],
    ];
    if (base === 'index.md') {
      head.push(['script', { type: 'application/ld+json' }, softwareApplication(rel, description)]);
    }
    if (CHINESE_ONLY.test(base)) return head;
    head.push(
      ['link', { rel: 'alternate', hreflang: 'zh-CN', href: pageUrl(base) }],
      ['link', { rel: 'alternate', hreflang: 'en', href: pageUrl(`en/${base}`) }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: pageUrl(base) }],
    );
    return head;
  },

  themeConfig: {
    logo: { light: '/pt-tools-logo.svg', dark: '/pt-tools-logo-dark.svg', alt: '' },
    externalLinkIcon: true,

    socialLinks: [{ icon: 'github', link: 'https://github.com/sunerpy/pt-tools' }],

    search: {
      provider: 'local',
      options: {
        detailedView: true,
        miniSearch: {
          options: {
            // MiniSearch splits on spaces and punctuation, which leaves a Chinese
            // sentence as one token: "过滤" then never finds "过滤规则与追剧". Words are cut
            // with Intl.Segmenter instead, for the index and for the query alike (VitePress
            // serialises this function to the client). It must stay self-contained.
            tokenize: (text: string) => {
              const words: string[] = [];
              for (const part of new Intl.Segmenter('zh', { granularity: 'word' }).segment(text)) {
                if (part.isWordLike) words.push(part.segment);
              }
              return words;
            },
          },
        },
        // The root locale is Chinese, so it carries the translated search interface;
        // English keeps VitePress's own strings.
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详情',
                resetButtonTitle: '清除查询条件',
                backButtonTitle: '返回',
                noResultsText: '没有找到相关结果',
                footer: {
                  selectText: '选择',
                  selectKeyAriaLabel: '选择',
                  navigateText: '切换',
                  navigateUpKeyAriaLabel: '上',
                  navigateDownKeyAriaLabel: '下',
                  closeText: '关闭',
                  closeKeyAriaLabel: 'Esc',
                },
              },
            },
          },
        },
      },
    },
  },
});
