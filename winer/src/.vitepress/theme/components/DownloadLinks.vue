<script setup lang="ts">
/**
 * The two ways to get the Windows installer, on the home hero and atop the install page
 * (theme/index.ts). The first reads download.firlab.app and saves the installer only once its SHA-256
 * matches, or else goes to GitHub (download.ts); the second goes to GitHub directly. Nothing is
 * requested until one is chosen, and without JavaScript the GitHub link still works.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useData } from 'vitepress';
import {
  downloadInstaller,
  githubInstaller,
  GITHUB_LATEST,
  type Phase,
  type Reason,
} from '../download';

const { lang } = useData();
const copy = computed(() =>
  lang.value.startsWith('en')
    ? {
        title: 'Download winer',
        download: 'Download for Windows',
        github: 'Download from GitHub',
        idle: 'Downloads from download.firlab.app and checks the SHA-256. If either fails, it switches to GitHub.',
        manifest: 'Checking the latest version on download.firlab.app…',
        installer: 'Downloading the Windows installer from download.firlab.app…',
        verify: 'Checking the installer’s SHA-256…',
        ready: 'Integrity checked (SHA-256). Check your browser’s downloads for the installer.',
        release: 'Checking the latest release on GitHub…',
        file: 'Downloading from GitHub. Check your browser’s downloads for the installer.',
        page: 'Opening the release page on GitHub…',
        network: 'download.firlab.app is not available right now. ',
        check: 'The download from download.firlab.app did not pass its check. ',
        choice: '',
        unavailable: 'Your browser could not save the installer. Choose Download from GitHub.',
      }
    : {
        title: '下载 winer',
        download: '下载 Windows 版',
        github: '从 GitHub 下载',
        idle: '优先从 download.firlab.app 下载并校验 SHA-256，下载或校验失败时自动改用 GitHub。',
        manifest: '正在从 download.firlab.app 获取最新版本…',
        installer: '正在从 download.firlab.app 下载 Windows 安装包…',
        verify: '正在校验安装包的 SHA-256…',
        ready: '完整性校验通过（SHA-256），请在浏览器的下载列表中查看安装包。',
        release: '正在从 GitHub 获取最新版本…',
        file: '正在从 GitHub 下载，请在浏览器的下载列表中查看安装包。',
        page: '正在打开 GitHub 发布页…',
        network: '暂时无法从 download.firlab.app 下载。',
        check: '从 download.firlab.app 下载的文件未通过校验。',
        choice: '',
        unavailable: '浏览器无法保存安装包，请选择「从 GitHub 下载」。',
      },
);

type Status = 'idle' | Phase | 'ready' | 'unavailable' | { url: string; reason: Reason };
const mounted = ref(false);
const status = ref<Status>('idle');
const done = ref<number>();
const busy = computed(() => ['manifest', 'installer', 'verify', 'release'].includes(status.value as string));
const message = computed(() => {
  const value = status.value;
  if (typeof value === 'string') return copy.value[value];
  return copy.value[value.reason] + copy.value[value.url === GITHUB_LATEST ? 'page' : 'file'];
});
const percent = computed(() =>
  status.value === 'installer' && done.value !== undefined ? Math.floor(done.value * 100) + '%' : '',
);
let active: AbortController | undefined;

onMounted(() => {
  mounted.value = true;
});
onBeforeUnmount(cancel);

function cancel() {
  active?.abort();
  active = undefined;
  status.value = 'idle';
}

function chooseGitHub(event: MouseEvent) {
  // Leave modified clicks (a new tab or window) to the native release link.
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    cancel();
    return;
  }
  event.preventDefault();
  if (status.value === 'release') return;
  cancel();
  void download(githubInstaller);
}

function save(name: string, bytes: ArrayBuffer) {
  const link = document.createElement('a');
  link.download = name;
  link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to take ownership of the download before releasing the data.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

async function download(start: typeof downloadInstaller) {
  if (active) return;
  const controller = new AbortController();
  active = controller;
  try {
    const result = await start(controller.signal, (phase, share) => {
      status.value = phase;
      done.value = share;
    });
    if (controller.signal.aborted || result.kind === 'cancelled') return;
    if (result.kind === 'fallback') {
      status.value = { url: result.url, reason: result.reason };
      window.location.assign(result.url);
    } else {
      save(result.name, result.bytes);
      status.value = 'ready';
    }
  } catch {
    if (!controller.signal.aborted) status.value = 'unavailable';
  } finally {
    if (active === controller) active = undefined;
  }
}
</script>

<template>
  <section id="download" tabindex="-1" class="wn-download" :aria-label="copy.title">
    <div class="wn-sources">
      <button
        type="button"
        class="wn-windows"
        :disabled="!mounted"
        :aria-disabled="!mounted || busy"
        :aria-busy="busy"
        aria-describedby="wn-download-status"
        @click="download(downloadInstaller)"
      >
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
          <path
            d="M10 2v10m-4-4 4 4 4-4M3 13v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        {{ copy.download }}
      </button>
      <a
        class="wn-github"
        :href="GITHUB_LATEST"
        :aria-busy="status === 'release'"
        @click="chooseGitHub"
        @auxclick.middle="cancel"
      >
        {{ copy.github }}
        <span aria-hidden="true">↗</span>
      </a>
    </div>
    <p class="wn-status">
      <span id="wn-download-status" role="status" aria-atomic="true">{{ message }}</span>
      <span v-if="percent" class="wn-percent" aria-hidden="true">{{ percent }}</span>
    </p>
  </section>
</template>

<style scoped>
.wn-download {
  margin-top: 24px;
  scroll-margin-top: calc(var(--vp-nav-height) + 56px);
  text-align: left;
}

/* Opening the page at #download focuses the section, so that the next Tab reaches its buttons;
 * the section itself needs no ring (the buttons keep theirs). */
.wn-download:focus {
  outline: none;
}

.VPDoc .wn-download {
  margin: 0 0 28px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--wn-rule);
}

.wn-sources {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.wn-sources > * {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  gap: 7px;
  padding: 0 18px;
  min-height: 42px;
  border-radius: var(--wn-radius-pill);
  font-size: 15px;
  font-weight: 500;
  line-height: 1.4;
}

.wn-windows {
  background: var(--wn-accent);
  color: var(--wn-accent-ink);
}

.wn-windows:hover {
  background: var(--wn-accent-hover);
}

.wn-windows[aria-disabled='true'] {
  cursor: progress;
}

.wn-github {
  background: var(--wn-fill);
  color: var(--wn-ink-900);
}

.wn-github:hover {
  background: var(--wn-fill-hover);
}

.wn-download p {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.55;
  color: var(--wn-ink-500);
  text-wrap: pretty;
}

.wn-percent {
  margin-left: 0.5em;
  color: var(--wn-ink-700);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 479px) {
  .wn-download {
    margin-top: 18px;
  }

  .wn-sources > * {
    flex-grow: 1;
    font-size: 14px;
    padding: 0 12px;
  }
}
</style>
