import { computed } from 'vue';
import { useData } from 'vitepress';
import { isV2, isV3, type HomeV1, type HomeV2, type HomeV3 } from '../data/home-schema';

/** The current page's `home:` frontmatter in the first layout (validated at build time by
 *  `validateHome`). The components of that layout use it; the page's body decides which run. */
export function useHome() {
  const { frontmatter } = useData();
  return computed(() => frontmatter.value.home as HomeV1);
}

/** The current page's `home:` frontmatter in the scene layout, or undefined on any other page,
 *  so a band of that layout renders nothing where its data is absent. */
export function useHomeV2() {
  const { frontmatter } = useData();
  return computed<HomeV2 | undefined>(() => (isV2(frontmatter.value.home) ? frontmatter.value.home : undefined));
}

/** The same in the keyboard layout (theme/components/HomePage.vue). */
export function useHomeV3() {
  const { frontmatter } = useData();
  return computed<HomeV3 | undefined>(() => (isV3(frontmatter.value.home) ? frontmatter.value.home : undefined));
}
