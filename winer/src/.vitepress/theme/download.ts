/**
 * The Windows installer, fetched in the browser only when the reader asks for it: neither the
 * build nor rendering a page contacts the distribution host.
 *
 * Cloudflare (download.firlab.app, an R2 mirror of winer's GitHub releases) comes first. Its
 * latest.json must carry the installer's SHA-256 and name exactly the path this file derives
 * from the version; the installer is then read into memory, hashed, and handed to the page only
 * when the hash matches. Whatever cannot be read or does not pass a check switches to GitHub:
 * after a failed check nothing Cloudflare said is reused, and the GitHub API is asked afresh.
 */
const CLOUDFLARE = 'https://download.firlab.app/winer';
const RELEASES = 'https://github.com/sunerpy/winer/releases';
const GITHUB_API = 'https://api.github.com/repos/sunerpy/winer/releases/latest';
const VERSION = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const SHA256 = /^[0-9a-f]{64}$/;
const MiB = 1024 * 1024;
/** The 0.0.30 installer is 9.5 MiB; anything far larger is not winer's installer. */
const INSTALLER_LIMIT = 128 * MiB;
export const GITHUB_LATEST = RELEASES + '/latest';

export type Phase = 'manifest' | 'installer' | 'verify' | 'release';
/** Why the download went to GitHub: Cloudflare could not be read, it failed a check, or the
 * reader chose GitHub. */
export type Reason = 'network' | 'check' | 'choice';
/** `done` is the share of the installer received, when its size is known. */
export type Progress = (phase: Phase, done?: number) => void;
export type Result =
  | { kind: 'ready'; name: string; bytes: ArrayBuffer }
  | { kind: 'fallback'; url: string; reason: Reason }
  | { kind: 'cancelled' };

const CANCELLED: Result = { kind: 'cancelled' };

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function json(bytes: ArrayBuffer): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

function installer(version: string) {
  const name = 'winer_' + version + '_x64-setup.exe';
  const path = '/v' + version + '/' + name;
  return { name, url: CLOUDFLARE + path, github: RELEASES + '/download' + path };
}

/** The installer a manifest describes, or null when it lacks a field or names another URL. */
function installerFrom(bytes: ArrayBuffer) {
  const data = json(bytes);
  if (!object(data)) return null;
  const { version, sha256, platforms } = data;
  if (typeof version !== 'string' || !VERSION.test(version)) return null;
  if (typeof sha256 !== 'string' || !SHA256.test(sha256)) return null;
  const file = installer(version);
  const windows = object(platforms) ? platforms['windows-x86_64'] : null;
  if (!object(windows) || windows.url !== file.url) return null;
  return { ...file, sha256 };
}

/** The API tells us which version and filename have shipped, never where to navigate. */
function githubUrl(data: unknown) {
  if (!object(data) || data.draft !== false || data.prerelease !== false) return GITHUB_LATEST;
  const tag = data.tag_name;
  if (typeof tag !== 'string' || !tag.startsWith('v') || !VERSION.test(tag.slice(1))) return GITHUB_LATEST;
  const file = installer(tag.slice(1));
  const uploaded =
    Array.isArray(data.assets) &&
    data.assets.some((asset) => object(asset) && asset.name === file.name && asset.state === 'uploaded');
  return uploaded ? file.github : GITHUB_LATEST;
}

/**
 * One GET without credentials, referrer, cache or redirects. Returns the body; 'invalid' for a
 * redirect or a body over `limit`; null for a failed request, an error status, or `idle` ms
 * without a byte. The wait restarts with every chunk, so a slow download that keeps moving is
 * never cut off. Leaving the page (or choosing GitHub) aborts through `signal`, which callers
 * tell apart from a timeout.
 */
async function read(
  url: string,
  signal: AbortSignal,
  request: typeof fetch,
  idle: number,
  limit: number,
  progress?: (done: number) => void,
): Promise<ArrayBuffer | 'invalid' | null> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener('abort', abort, { once: true });
  let timer = setTimeout(abort, idle);
  const waiting = () => {
    clearTimeout(timer);
    timer = setTimeout(abort, idle);
  };
  try {
    const response = await request(url, {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'manual',
    });
    if (
      response.type === 'opaqueredirect' ||
      response.redirected ||
      (response.status >= 300 && response.status < 400)
    )
      return 'invalid';
    if (!response.ok) return null;
    const total = Number(response.headers.get('content-length')) || 0;
    if (total > limit) return 'invalid';
    if (!response.body) return new ArrayBuffer(0);

    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      waiting();
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        reader.cancel().catch(() => {});
        return 'invalid';
      }
      chunks.push(value);
      if (total) progress?.(Math.min(size / total, 1));
    }
    if (controller.signal.aborted) return null;
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes.buffer;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
    controller.abort();
  }
}

async function sha256(bytes: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function githubInstaller(
  signal: AbortSignal,
  progress: Progress,
  request: typeof fetch = fetch,
  reason: Reason = 'choice',
): Promise<Result> {
  if (signal.aborted) return CANCELLED;
  progress('release');
  const release = await read(GITHUB_API, signal, request, 8_000, MiB);
  if (signal.aborted) return CANCELLED;
  const url = release instanceof ArrayBuffer ? githubUrl(json(release)) : GITHUB_LATEST;
  return { kind: 'fallback', url, reason };
}

export async function downloadInstaller(
  signal: AbortSignal,
  progress: Progress,
  request: typeof fetch = fetch,
): Promise<Result> {
  if (signal.aborted) return CANCELLED;
  // Without Web Crypto (a page served over plain HTTP) no download could be checked.
  if (!globalThis.crypto?.subtle) return githubInstaller(signal, progress, request, 'check');

  progress('manifest');
  const manifest = await read(CLOUDFLARE + '/latest.json', signal, request, 8_000, MiB);
  if (signal.aborted) return CANCELLED;
  if (manifest === null) return githubInstaller(signal, progress, request, 'network');
  const file = manifest === 'invalid' ? null : installerFrom(manifest);
  if (!file) return githubInstaller(signal, progress, request, 'check');

  progress('installer', 0);
  const bytes = await read(file.url, signal, request, 20_000, INSTALLER_LIMIT, (done) =>
    progress('installer', done),
  );
  if (signal.aborted) return CANCELLED;
  // The manifest passed its checks, so the same version is fetched from GitHub.
  if (bytes === null) return { kind: 'fallback', url: file.github, reason: 'network' };
  if (bytes === 'invalid') return githubInstaller(signal, progress, request, 'check');

  progress('verify');
  let hash: string;
  try {
    hash = await sha256(bytes);
  } catch {
    hash = '';
  }
  if (signal.aborted) return CANCELLED;
  if (hash !== file.sha256) return githubInstaller(signal, progress, request, 'check');
  return { kind: 'ready', name: file.name, bytes };
}
