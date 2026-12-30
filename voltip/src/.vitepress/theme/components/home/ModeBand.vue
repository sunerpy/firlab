<script setup lang="ts">
/** Where the speech is recognised (`home.modes`): three ways in columns, line by line; on a phone
 *  each line becomes a block that names the ways. Under it the vendors that can be used. */
import { computed } from 'vue';
import { withBase } from 'vitepress';
import { heading, inline } from '../inline';
import { useHomeV3 } from '../useHome';
import MarkList from './MarkList.vue';

const home = useHomeV3();
const band = computed(() => home.value?.modes);
</script>

<template>
  <section v-if="band" class="hp-wrap hp-band hp-modes" aria-labelledby="hp-modes-title">
    <h2 id="hp-modes-title" v-html="heading(band.title)" />
    <p class="hp-lead">{{ band.intro }}</p>
    <table class="hp-compare">
      <thead>
        <tr>
          <td></td>
          <th v-for="column in band.columns" :key="column.name" scope="col">{{ column.name }}<small v-if="column.tag">{{ column.tag }}</small></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in band.rows" :key="row.name">
          <th scope="row">{{ row.name }}</th>
          <td v-for="(cell, i) in row.cells" :key="i" :data-column="band.columns[i]?.name">{{ cell }}</td>
        </tr>
      </tbody>
    </table>
    <div class="hp-vendors">
      <h3>{{ band.vendors.title }}</h3>
      <MarkList :vendors="band.vendors.items" />
    </div>
    <p v-if="band.note" class="hp-note" v-html="inline(band.note, withBase)" />
  </section>
</template>
