/**
 * The product catalog: the one list every surface renders from — the home page's
 * app grid and its release list, the header's app menu, the footer, the pager at
 * the end of a product page, and the home page's ItemList JSON-LD. Nothing else
 * lists the products by hand, and no copy anywhere states how many there are.
 *
 * Adding an app:
 *   1. an entry below (array order is display order);
 *   2. two constants in `versions.ts` and a row in `scripts/check-versions.mjs`,
 *      which the daily drift check reads;
 *   3. its icon in `AppIcon.astro`;
 *   4. where its name leads: an in-site page under `src/pages/` (`page.slug`), a
 *      documentation site published under firlab.app (`page.href`, per locale), or,
 *      for a product with a website on its own domain, that site's home page
 *      (`page.site`, per locale). A product with its own domain has no page here.
 *
 * Facts were checked against each product's README, licence file and release tags.
 * The constraints that must survive any edit of a tagline:
 *   - pt-tools downloads FREE torrents from a feed unless a filter rule widens it;
 *     never write "downloads everything from a feed".
 *   - CodeGraph contains no model of any kind; it is not semantic search.
 *   - Voltip's on-device path keeps audio on the computer, but its cloud and AI
 *     polish paths send audio or text to the service the user chose. Never write
 *     "nothing leaves your computer".
 *   - Lockra goes online for its own updates and, once the user sets it up, for
 *     sync through storage of their own or a Lockra relay. Never write "no network
 *     connections".
 *   - kiro-provider serves the user's own Kiro accounts. Never write that it shares,
 *     pools or resells access, gives free access, or gets around usage limits.
 *   - bedrock-gateway calls Bedrock with the user's own AWS account. Never write that it
 *     gives free or shared access to models.
 *   - godot-mcp runs no arbitrary GDScript and downloads no engine; the tools that run Godot
 *     use the build the user installed. Never write that it works without Godot for
 *     everything, or that it makes an untrusted project safe to open.
 *   - winer works through the API the League client opens on the user's computer and
 *     the region's match-history server the client signs in to. Never write that it
 *     reads or changes the game, its memory or its files, or that it plays for the
 *     user; it is not a Riot Games product.
 */

import { getRelativeLocaleUrl } from 'astro:i18n';
import type { Lang } from './ui';
import {
  AGENTLENS_RELEASED,
  AGENTLENS_VERSION,
  bedrockgatewayReleased,
  bedrockgatewayVersion,
  codegraphReleased,
  codegraphVersion,
  godotmcpReleased,
  godotmcpVersion,
  kiroproviderReleased,
  kiroproviderVersion,
  LOCKRA_RELEASED,
  LOCKRA_VERSION,
  pttoolsReleased,
  pttoolsVersion,
  VOLTIP_RELEASED,
  VOLTIP_VERSION,
  winerReleased,
  winerVersion,
} from './versions';

export type ProductId =
  | 'pttools'
  | 'codegraph'
  | 'godotmcp'
  | 'kiroprovider'
  | 'bedrockgateway'
  | 'agentlens'
  | 'voltip'
  | 'lockra'
  | 'winer';

/** `live` is a product with a steady release history; `early` has shipped but is young. */
export type Status = 'live' | 'early' | 'wip';

export type Category = 'service' | 'cli' | 'desktop';

/**
 * The order categories are listed in wherever they are grouped: the filter tabs, the
 * projects menu and the footer's columns. Everyday apps first, as the home page's
 * headline reads; the cards themselves keep the catalog order below.
 */
export const CATEGORY_ORDER: readonly Category[] = ['desktop', 'cli', 'service'];

export type Platform = 'windows' | 'macos' | 'linux' | 'android' | 'docker';

/** Canonical rendering order, whatever order an entry lists its platforms in. */
export const PLATFORM_ORDER: readonly Platform[] = ['windows', 'macos', 'linux', 'android', 'docker'];

export interface Product {
  id: ProductId;
  name: string;
  category: Category;
  platforms: Platform[];
  status: Status;
  /** The latest stable release tag. Absent for anything unreleased. */
  version?: string;
  /** UTC date of that release. */
  released?: string;
  /**
   * What the repository's release tags put before the version, for a repository that tags
   * by component (`bedrock-gateway-rust-v0.17.0`). Absent where the tag is the version.
   */
  tagPrefix?: string;
  license: 'MIT' | 'MIT-0' | 'Apache-2.0' | 'AGPL-3.0-or-later';
  repo: string;
  /**
   * Where the product's name leads. `slug` is an in-site page relative to the locale
   * root; `href` is a site published under firlab.app, which owns its own locale paths;
   * `site` is the home page of the product's website on its own domain, in each locale.
   * A product with its own domain is sent straight there from every surface, and its
   * old in-site URLs redirect there (`astro.config.mjs`).
   */
  page: { slug: string } | { href: Record<Lang, string> } | { site: Record<Lang, string> };
  /** One plain sentence: what it does. Shown on the card and in the app menu. */
  tagline: Record<Lang, string>;
}

const VOLTIP_SITE = 'https://voltip.firlab.app';

export const products: Product[] = [
  {
    id: 'pttools',
    name: 'pt-tools',
    category: 'service',
    platforms: ['docker', 'linux', 'windows'],
    status: 'live',
    version: pttoolsVersion,
    released: pttoolsReleased,
    license: 'MIT',
    repo: 'https://github.com/sunerpy/pt-tools',
    page: { href: { 'zh-cn': '/pt-tools/', en: '/pt-tools/en/' } },
    tagline: {
      'zh-cn': 'PT 站点的刷流（不用配置 RSS）与 IYUU 辅种、媒体库整理、RSS 订阅下载、跨站搜索、数据统计和种子清理，自部署在自己的服务器或 NAS 上，带手机 App。',
      en: 'Seed boosting with no RSS setup, IYUU cross-seeding, media library organising, RSS downloads, cross-site search, statistics and torrent cleanup for private trackers, self-hosted on your own server or NAS, with a mobile app.',
    },
  },
  {
    id: 'codegraph',
    name: 'CodeGraph',
    category: 'cli',
    platforms: ['linux', 'macos', 'windows'],
    status: 'live',
    version: codegraphVersion,
    released: codegraphReleased,
    license: 'MIT',
    repo: 'https://github.com/sunerpy/codegraph-rust',
    page: { href: { 'zh-cn': '/codegraph/', en: '/codegraph/en/' } },
    tagline: {
      'zh-cn': '把代码仓库解析成符号和调用关系的索引，供命令行、编辑器和编码 Agent 查询，不依赖任何模型。',
      en: 'Indexes the symbols and calls in a repository for the command line, editors and coding agents to query. No model involved.',
    },
  },
  {
    id: 'godotmcp',
    name: 'godot-mcp',
    category: 'cli',
    platforms: ['linux', 'macos', 'windows'],
    status: 'early',
    version: godotmcpVersion,
    released: godotmcpReleased,
    license: 'MIT',
    repo: 'https://github.com/sunerpy/godot-mcp',
    page: { href: { 'zh-cn': '/godot-mcp/zh/', en: '/godot-mcp/' } },
    tagline: {
      'zh-cn': '面向 Godot 项目的 MCP 服务器：Agent 不用引擎就能读懂脚本和场景，通过写入日志的事务修改项目，还能运行、操控和调试游戏与编辑器。',
      en: 'An MCP server for Godot projects: your agent reads scripts and scenes without the engine, changes the project through journaled transactions, and runs, drives and debugs the game and the editor.',
    },
  },
  {
    id: 'kiroprovider',
    name: 'kiro-provider',
    category: 'service',
    platforms: ['linux', 'macos', 'windows'],
    status: 'live',
    version: kiroproviderVersion,
    released: kiroproviderReleased,
    license: 'MIT',
    repo: 'https://github.com/sunerpy/kiro-provider',
    page: { href: { 'zh-cn': '/kiro-provider/zh/', en: '/kiro-provider/' } },
    tagline: {
      'zh-cn': '运行在本机的网关，以 OpenAI Responses 和 Anthropic Messages 接口提供你自己的 AWS Kiro 账号，供 Codex CLI、Claude Code 等 Agent 使用。',
      en: 'A gateway on your own machine that serves your AWS Kiro accounts through OpenAI Responses and Anthropic Messages, for Codex CLI, Claude Code and other agents.',
    },
  },
  {
    id: 'bedrockgateway',
    name: 'bedrock-gateway',
    category: 'service',
    platforms: ['linux', 'macos', 'windows'],
    status: 'live',
    version: bedrockgatewayVersion,
    released: bedrockgatewayReleased,
    license: 'MIT-0',
    repo: 'https://github.com/sunerpy/bedrock-gateway-rust',
    page: { href: { 'zh-cn': '/bedrock-gateway/zh/', en: '/bedrock-gateway/' } },
    tagline: {
      'zh-cn': '自己部署的网关，用 OpenAI Chat Completions、Responses 和 Embeddings 接口提供 Amazon Bedrock 上的模型，供 OpenAI SDK、Codex CLI 等 Agent 使用。',
      en: 'A gateway you run yourself that serves Amazon Bedrock models through the OpenAI Chat Completions, Responses and Embeddings APIs, for the OpenAI SDKs, Codex CLI and other agents.',
    },
  },
  {
    id: 'agentlens',
    name: 'AgentLens',
    category: 'desktop',
    platforms: ['windows', 'macos', 'linux'],
    status: 'early',
    version: AGENTLENS_VERSION,
    released: AGENTLENS_RELEASED,
    license: 'MIT',
    repo: 'https://github.com/sunerpy/AgentLens',
    page: { slug: 'agentlens/' },
    tagline: {
      'zh-cn': '汇总本机和远程主机上编码 Agent 的用量记录，按 Agent、模型或项目查看。',
      en: 'Collects coding-agent usage from this computer and from remote hosts, viewable by agent, model or project.',
    },
  },
  {
    id: 'voltip',
    name: 'Voltip',
    category: 'desktop',
    platforms: ['windows', 'macos', 'linux', 'android'],
    status: 'early',
    version: VOLTIP_VERSION,
    released: VOLTIP_RELEASED,
    license: 'AGPL-3.0-or-later',
    repo: 'https://github.com/sunerpy/voltip',
    page: { site: { 'zh-cn': `${VOLTIP_SITE}/zh/`, en: `${VOLTIP_SITE}/` } },
    tagline: {
      'zh-cn': '按一下说话，再按一下，文字就写在光标处。电脑可选本地或云端识别，手机可单独听写。',
      en: 'Tap a key to speak and again to type at the cursor. Choose local or cloud recognition on desktop, or dictate on Android.',
    },
  },
  {
    id: 'lockra',
    name: 'Lockra',
    category: 'desktop',
    platforms: ['windows', 'macos', 'linux', 'android'],
    status: 'early',
    version: LOCKRA_VERSION,
    released: LOCKRA_RELEASED,
    license: 'Apache-2.0',
    repo: 'https://github.com/sunerpy/lockra',
    page: { href: { 'zh-cn': '/lockra/zh/', en: '/lockra/' } },
    tagline: {
      'zh-cn': '电脑和 Android 手机上的两步验证器和密码管理器。验证码和密码加密保存在每台设备上，浏览器扩展替你填入登录项，可以经内置中继或你自己的存储端到端加密同步。',
      en: 'A two-factor authenticator and password manager for your computers and your Android phone. Codes and passwords are encrypted on each device and a browser extension fills your logins, with optional end-to-end encrypted sync through the built-in relay or storage of your own.',
    },
  },
  {
    id: 'winer',
    name: 'winer',
    category: 'desktop',
    platforms: ['windows'],
    status: 'early',
    version: winerVersion,
    released: winerReleased,
    license: 'MIT',
    repo: 'https://github.com/sunerpy/winer',
    page: { href: { 'zh-cn': '/winer/', en: '/winer/en/' } },
    tagline: {
      'zh-cn': '英雄联盟客户端助手：选人时显示队友的近期战绩和档位，可翻阅任意玩家的全部战绩，自动接受对局、选禁英雄和喊话。',
      en: "A League of Legends client companion: teammates' recent form and tiers in champ select, anyone's whole match history, and optional automatic accepting, picking, banning and callouts.",
    },
  },
];

/**
 * The URL a product's name leads to. Every link goes through here, so a product
 * whose site owns its own locale paths is never sent through the locale prefix by
 * one surface and not another: Lockra's English site is `/lockra/`, and
 * `getRelativeLocaleUrl('en', 'lockra/')` would make that `/en/lockra/`, which does
 * not exist. A product on its own domain leads to that site's home page, never to a
 * path here.
 */
export function productHref(lang: Lang, product: Pick<Product, 'page'>): string {
  const { page } = product;
  if ('slug' in page) return getRelativeLocaleUrl(lang, page.slug);
  return 'site' in page ? page.site[lang] : page.href[lang];
}

/** True when the name leads to a page rendered by this Astro site. */
export function hasInSitePage(product: Pick<Product, 'page'>): boolean {
  return 'slug' in product.page;
}

export function releasesHref(product: Pick<Product, 'repo'>): string {
  return `${product.repo}/releases`;
}

/**
 * The release page of the version the site shows. A tag is the version string, after the
 * product's `tagPrefix` where it has one.
 */
export function releaseTagHref(product: Pick<Product, 'repo' | 'version' | 'tagPrefix'>): string {
  return product.version
    ? `${product.repo}/releases/tag/${product.tagPrefix ?? ''}${product.version}`
    : releasesHref(product);
}

export function sortedPlatforms(product: Pick<Product, 'platforms'>): Platform[] {
  return PLATFORM_ORDER.filter((platform) => product.platforms.includes(platform));
}

/** The categories that have at least one product, in `CATEGORY_ORDER`. */
export function categories(list: readonly Product[] = products): Category[] {
  return CATEGORY_ORDER.filter((category) => list.some((product) => product.category === category));
}

/**
 * What one product is, as a `ui.ts` key: its category, except that a desktop app which
 * also ships for Android is a desktop and mobile app.
 */
export function productKind(
  product: Pick<Product, 'category' | 'platforms'>,
): `category.${Category}` | 'category.desktopMobile' {
  return product.category === 'desktop' && product.platforms.includes('android')
    ? 'category.desktopMobile'
    : `category.${product.category}`;
}

/** Released products, newest first; ties keep catalog order. */
export function latestReleases(list: readonly Product[] = products): Product[] {
  return list
    .filter((product) => product.version && product.released)
    .map((product, i) => ({ product, i }))
    .sort((a, b) => b.product.released!.localeCompare(a.product.released!) || a.i - b.i)
    .map(({ product }) => product);
}

export function getProduct(id: ProductId): Product {
  const product = products.find((entry) => entry.id === id);
  if (!product) throw new Error(`Unknown product: ${id}`);
  return product;
}
