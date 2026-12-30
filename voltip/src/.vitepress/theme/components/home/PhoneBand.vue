<script setup lang="ts">
/** The phone as the computer's microphone and keyboard (`home.phone`). */
import { computed } from 'vue';
import { withBase } from 'vitepress';
import VtImg from '../VtImg.vue';
import { heading, inline } from '../inline';
import { useHomeV3 } from '../useHome';

const home = useHomeV3();
const band = computed(() => home.value?.phone);
</script>

<template>
  <section v-if="band" class="hp-wrap hp-band hp-phone" aria-labelledby="hp-phone-title">
    <h2 id="hp-phone-title" v-html="heading(band.title)" />
    <p class="hp-lead">{{ band.intro }}</p>
    <div class="hp-phone-grid">
      <figure>
        <VtImg :img="band.image" :class="{ 'is-wide': band.narrow }" />
        <VtImg v-if="band.narrow" :img="band.narrow" class="is-narrow" />
        <figcaption class="hp-note">{{ band.caption }}</figcaption>
      </figure>
      <ul>
        <li v-for="item in band.items" :key="item.title">
          <h3>{{ item.title }}</h3>
          <p v-html="inline(item.text, withBase)" />
        </li>
      </ul>
    </div>
  </section>
</template>
