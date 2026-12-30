import { nextTick, ref, useId } from 'vue';

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** A row of tabs with one panel each: what the buttons and the panels need to be tabs to a screen
 *  reader and to the arrow keys. */
export function useTabs(count: () => number) {
  const id = useId();
  const current = ref(0);
  const tab = (i: number) => ({
    id: `${id}-tab-${i}`,
    type: 'button' as const,
    role: 'tab',
    'aria-controls': `${id}-panel-${i}`,
    'aria-selected': i === current.value,
    tabindex: i === current.value ? 0 : -1,
    onClick: () => {
      current.value = i;
    },
    onKeydown: (event: KeyboardEvent) => {
      const step = STEP[event.key];
      if (!step) return;
      event.preventDefault();
      current.value = (current.value + step + count()) % count();
      void nextTick(() => document.getElementById(`${id}-tab-${current.value}`)?.focus());
    },
  });
  const panel = (i: number) => ({
    id: `${id}-panel-${i}`,
    role: 'tabpanel',
    'aria-labelledby': `${id}-tab-${i}`,
    hidden: i !== current.value,
  });
  return { current, tab, panel };
}
