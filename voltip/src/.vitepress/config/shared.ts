/** Locale-independent build, metadata, search and theme settings. */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type HeadConfig } from 'vitepress';
import { inlineLinks } from '../theme/components/inline';
import { validateHome } from '../theme/data/home-schema';
import { keepExistingFilm } from './film';
import { headingFont } from './heading-font';

const HOST = 'https://voltip.firlab.app';

/** Site paths named in the home pages' `hero:` and `home:`: `link` fields and links inside the words. */
const frontmatterLinks = new Map<string, string[]>();

function collectLinks(value: unknown, into: string[] = []): string[] {
  if (typeof value === 'string') into.push(...inlineLinks(value));
  else if (Array.isArray(value)) value.forEach((item) => collectLinks(item, into));
  else if (typeof value === 'object' && value !== null) {
    for (const [key, item] of Object.entries(value)) {
      if (key === 'link' && typeof item === 'string') into.push(item);
      else collectLinks(item, into);
    }
  }
  return into;
}

/** Whether a site path is a file of src/public/ (an image, the logo) rather than a page. */
function isPublicFile(path: string): boolean {
  return existsSync(fileURLToPath(new URL(`../../public${decodeURI(path)}`, import.meta.url)));
}

/** `guide/install.md` → `https://voltip.firlab.app/guide/install`; `zh/index.md` → `…/zh/`. */
function pageUrl(relativePath: string): string {
  const path = relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');
  return `${HOST}/${path}`;
}

/**
 * vitesse-light and vitesse-dark, with every token colour below 4.5:1 on this site's code
 * background (#F3F6FD light, #151619 dark) moved to the nearest colour of the same hue that
 * reaches 4.6:1 (OKLCH lightness, chroma reduced only where the colour left the sRGB gamut;
 * translucent colours flattened on the background first). Measured on every code block of
 * the built site; Lighthouse flagged #998418 at 3.41:1.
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
    '#666666': '#818181',
    '#C98A7D77': '#997975',
    '#758575DD': '#768577',
    '#B8A96577': '#878263',
  },
};

export const shared = defineConfig({
  title: 'Voltip',
  description: 'Hold a key, speak, and the text appears at your cursor. Windows, macOS and Linux.',
  lang: 'en-US',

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
    plugins: [headingFont()],
    resolve: {
      // VitePress's home layout has no main landmark; theme/components/HomeMain.vue is the
      // same component with a <main> root (VitePress's documented way to override one).
      alias: [
        {
          find: /^.*\/VPHome\.vue$/,
          replacement: fileURLToPath(new URL('../theme/components/HomeMain.vue', import.meta.url)),
        },
        // The footer with the documentation in columns; the same mechanism.
        {
          find: /^.*\/VPFooter\.vue$/,
          replacement: fileURLToPath(new URL('../theme/components/SiteFooter.vue', import.meta.url)),
        },
      ],
    },
  },

  sitemap: {
    hostname: HOST,
    // The English placeholders of the Chinese design documents say "read it in
    // Chinese" and nothing else; they are noindex and stay out of the sitemap, as does the
    // admin page.
    transformItems: (items) => items.filter((item) => !/^\/?(dev\/|admin$)/.test(item.url)),
  },

  markdown: {
    theme: { light: 'vitesse-light', dark: 'vitesse-dark' },
    // The design documents are plain GitHub Markdown and write `Processing{transcribing
    // → refining?}` in tables; markdown-it-attrs would read a trailing `{…}` as HTML
    // attributes and break the page. Provider and FAQ headings need explicit ids only.
    attrs: { disable: true },
    config(md) {
      // The anchor plugin reads the heading's id and uses the inline text for its accessible name.
      md.core.ruler.before('anchor', 'voltip:heading-id', ({ tokens }) => {
        for (const [i, heading] of tokens.entries()) {
          if (heading.type !== 'heading_open' || heading.attrGet('id') !== null) continue;
          const title = tokens[i + 1];
          const last = title?.children?.at(-1);
          if (title?.type !== 'inline' || last?.type !== 'text') continue;
          const suffix = /[ \t]+\{#([A-Za-z][\w-]*)\}$/.exec(title.content);
          if (!suffix?.[1] || !last.content.endsWith(suffix[0])) continue;
          heading.attrSet('id', suffix[1]);
          title.content = title.content.slice(0, suffix.index);
          last.content = last.content.slice(0, -suffix[0].length);
        }
      });
    },
    codeTransformers: [
      {
        name: 'voltip:code-contrast',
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
  },

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/voltip-logo.svg' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#FFFFFF' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#1C1D20' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Voltip' }],
    ['meta', { property: 'og:image', content: `${HOST}/og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],

  // The home pages carry their data in frontmatter; a missing or misspelt field
  // would render an empty band, so it fails the build here instead. Their links are not
  // Markdown links, which VitePress checks itself, so buildEnd checks them.
  transformPageData(pageData) {
    if (pageData.relativePath === 'index.md' || pageData.relativePath === 'zh/index.md') {
      validateHome(pageData.relativePath, pageData.frontmatter);
      keepExistingFilm(pageData.relativePath, pageData.frontmatter.home, isPublicFile);
      frontmatterLinks.set(pageData.relativePath, collectLinks([pageData.frontmatter.hero, pageData.frontmatter.home]));
    }
  },

  buildEnd(siteConfig) {
    const pages = new Set(siteConfig.pages.map((page) => `/${page.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')}`));
    const dead: string[] = [];
    for (const [page, links] of frontmatterLinks) {
      for (const link of links) {
        const path = link.replace(/#.*$/, '');
        if (path.startsWith('/') && !pages.has(path) && !pages.has(`${path.replace(/\/$/, '')}/`) && !isPublicFile(path)) {
          dead.push(`${page}: ${link}`);
        }
      }
    }
    if (dead.length > 0) throw new Error(`dead links in the home frontmatter:\n  ${dead.join('\n  ')}`);
  },

  // One canonical URL per page, and hreflang pairs between the two languages. The
  // design documents exist only in Chinese: the Chinese page is canonical and the
  // English placeholder declares no alternate.
  transformHead({ pageData, assets }) {
    if (pageData.isNotFound) return [];
    const rel = pageData.relativePath;
    // The English design-document pointers and the admin page are noindex: no canonical, no
    // alternates.
    if (rel.startsWith('dev/') || rel === 'admin.md') return [];
    const head: HeadConfig[] = [['link', { rel: 'canonical', href: pageUrl(rel) }]];
    // The headline of the Chinese home page would otherwise change its face once the font is there.
    const heading = rel === 'zh/index.md' && assets.find((asset) => /heading-sc\..*woff2$/.test(asset));
    if (heading) head.push(['link', { rel: 'preload', href: heading, as: 'font', type: 'font/woff2', crossorigin: '' }]);
    const base = rel.startsWith('zh/') ? rel.slice(3) : rel;
    if (base.startsWith('dev/')) return head;
    head.push(
      ['link', { rel: 'alternate', hreflang: 'en', href: pageUrl(base) }],
      ['link', { rel: 'alternate', hreflang: 'zh-CN', href: pageUrl(`zh/${base}`) }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: pageUrl(base) }],
    );
    return head;
  },

  themeConfig: {
    externalLinkIcon: true,

    socialLinks: [{ icon: 'github', link: 'https://github.com/sunerpy/voltip' }],

    search: {
      provider: 'local',
      options: {
        detailedView: true,
        miniSearch: {
          options: {
            // MiniSearch splits on spaces and punctuation, which leaves a Chinese
            // sentence as one token: "会话" then never finds "会话与回合". Words are cut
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
        locales: {
          zh: {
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
