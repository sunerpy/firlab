<script setup lang="ts">
/** The logo's strokes in the text colour, before the site's name in the nav bar. The logo file
 *  itself follows the browser's colour scheme, which is not always the one chosen on the site. */
import { LOGO_AT, LOGO_PATHS, LOGO_SIZE } from '../keyboard/logo';
</script>

<template>
  <svg class="vt-brand-mark" :viewBox="`0 0 ${LOGO_SIZE} ${LOGO_SIZE}`" fill="currentColor" aria-hidden="true">
    <g :transform="`translate(${LOGO_AT.x} ${LOGO_AT.y}) scale(${LOGO_AT.scale})`">
      <path v-for="d in LOGO_PATHS" :key="d" :d="d" />
    </g>
  </svg>
</template>

<style scoped>
.vt-brand-mark {
  flex: none;
  width: 28px;
  height: 28px;
  margin-right: 8px;
}
</style>
