<script setup lang="ts">
/** A sentence as it was said: the words polish drops are struck through, and stay readable. `--n`
 *  numbers the strokes, so a style sheet can draw them one after another. */
import { computed } from 'vue';
import { struck } from '../inline';

const props = defineProps<{ text: string }>();
const parts = computed(() => {
  let n = 0;
  return struck(props.text).map((part) => ({ ...part, n: part.gone ? n++ : 0 }));
});
</script>

<template>
  <template v-for="(part, i) in parts" :key="i"
    ><del v-if="part.gone" :style="{ '--n': part.n }">{{ part.text }}</del
    ><template v-else>{{ part.text }}</template></template
  >
</template>
