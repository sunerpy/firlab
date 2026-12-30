<script setup lang="ts">
/** Vendors' or applications' marks in a line, each with its name beside it: the mark in its own
 *  colours at 20 px, with no ground. An owner's own icon file links to the owner's site when its
 *  terms ask for that (data/marks.ts, IMAGE_MARKS). */
import type { Chip, SceneApp } from '../../data/home-schema';
import { APP_MARK_DATA, IMAGE_MARKS, PROVIDER_MARKS } from '../../data/marks';
import AppMark from '../AppMark.vue';
import ProviderMark from '../ProviderMark.vue';
import VtIcon from '../VtIcon.vue';

defineProps<{ apps?: SceneApp[]; vendors?: Chip[] }>();
/** A mark of one colour takes its brand's, a black one the text's. */
const tint = (mark: { tint?: string } | undefined) => (mark?.tint ? { color: mark.tint } : undefined);
const drawn = (app: SceneApp) => APP_MARK_DATA[app.mark as keyof typeof APP_MARK_DATA];
const image = (app: SceneApp) => (app.mark && app.mark in IMAGE_MARKS ? IMAGE_MARKS[app.mark as keyof typeof IMAGE_MARKS] : undefined);
</script>

<template>
  <ul class="hp-marks">
    <li v-for="app in apps" :key="app.name">
      <a v-if="image(app)?.href" :href="image(app)?.href" target="_blank" rel="noreferrer">
        <img :src="image(app)?.src" width="20" height="20" alt="" loading="lazy" decoding="async" />
        <span>{{ app.name }}</span>
      </a>
      <template v-else>
        <img v-if="image(app)" :src="image(app)?.src" width="20" height="20" alt="" loading="lazy" decoding="async" />
        <AppMark v-else-if="app.mark" :name="app.mark as keyof typeof APP_MARK_DATA" :size="20" :style="tint(drawn(app))" />
        <VtIcon v-else-if="app.icon" :name="app.icon" :size="20" />
        <span>{{ app.name }}</span>
      </template>
    </li>
    <li v-for="vendor in vendors" :key="vendor.name">
      <ProviderMark v-if="vendor.mark" :name="vendor.mark" :size="20" :style="tint(PROVIDER_MARKS[vendor.mark])" />
      <VtIcon v-else-if="vendor.icon" :name="vendor.icon" :size="20" />
      <span>{{ vendor.name }}</span>
    </li>
  </ul>
</template>
