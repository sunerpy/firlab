import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';

/** Whether a media query matches; false on the server and until the page is mounted. */
export function useMedia(query: string): Ref<boolean> {
  const matches = ref(false);
  let list: MediaQueryList | undefined;
  const read = (): void => {
    matches.value = list?.matches ?? false;
  };
  onMounted(() => {
    list = window.matchMedia(query);
    list.addEventListener('change', read);
    read();
  });
  onBeforeUnmount(() => list?.removeEventListener('change', read));
  return matches;
}

/** Whether the reader asked for less motion, read at the moment it matters. */
export const lessMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Calls `seen` once, when `target` has come into view by `share` of its height. */
export function useSeen(target: Ref<HTMLElement | null>, seen: () => void, share = 0.6): void {
  let observer: IntersectionObserver | undefined;
  onMounted(() => {
    if (!target.value) return;
    observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer?.disconnect();
        seen();
      },
      { threshold: share },
    );
    observer.observe(target.value);
  });
  onBeforeUnmount(() => observer?.disconnect());
}
