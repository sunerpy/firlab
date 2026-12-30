<script setup lang="ts">
/**
 * The home page under its keyboard (theme/data/home-schema.ts, HomeV3): every band in the page's
 * order. A page names this one component and puts the install commands inside it, as Markdown, so
 * the code group keeps VitePress's tabs and copy button. The words are all in the page's `home:`.
 */
import { withBase } from 'vitepress';
import VtIcon from '../VtIcon.vue';
import { heading, inline, isExternal } from '../inline';
import { useHomeV3 } from '../useHome';
import ModeBand from './ModeBand.vue';
import PhoneBand from './PhoneBand.vue';
import PolishBand from './PolishBand.vue';
import PresetBand from './PresetBand.vue';
import PromptBand from './PromptBand.vue';
import SceneStage from './SceneStage.vue';
import WayBand from './WayBand.vue';

const home = useHomeV3();
const href = (link: string): string => (isExternal(link) ? link : withBase(link));
</script>

<template>
  <div v-if="home" class="hp">
    <PolishBand />
    <SceneStage />
    <PromptBand />
    <WayBand />
    <PresetBand />
    <ModeBand />
    <PhoneBand />

    <section class="hp-wrap hp-more-band" :aria-label="home.more.label">
      <ul class="hp-columns hp-columns-4">
        <li v-for="item in home.more.items" :key="item.title">
          <h3><a :href="withBase(item.link)">{{ item.title }}</a></h3>
          <p>{{ item.text }}</p>
        </li>
      </ul>
    </section>

    <section class="hp-wrap hp-band hp-install" aria-labelledby="hp-install-title">
      <h2 id="hp-install-title" v-html="heading(home.install.title)" />
      <div class="vp-doc"><slot /></div>
      <dl class="hp-columns hp-columns-4">
        <div v-for="card in home.install.cards" :key="card.name">
          <dt>{{ card.name }}</dt>
          <dd v-for="line in card.lines" :key="line">{{ line }}</dd>
        </div>
      </dl>
      <p v-if="home.install.note" class="hp-note" v-html="inline(home.install.note, withBase)" />
    </section>

    <section class="hp-wrap hp-band hp-questions" aria-labelledby="hp-questions-title">
      <div>
        <h2 id="hp-questions-title" v-html="heading(home.faq.title)" />
        <p v-if="home.faq.intro" v-html="inline(home.faq.intro, withBase)" />
      </div>
      <div>
        <details v-for="item in home.faq.items" :key="item.q">
          <summary><span>{{ item.q }}</span><VtIcon name="chevron" :size="20" /></summary>
          <p v-html="inline(item.a, withBase)" />
        </details>
      </div>
    </section>

    <section class="hp-closer" aria-labelledby="hp-closer-title">
      <div class="hp-wrap">
        <h2 id="hp-closer-title" v-html="heading(home.closer.title)" />
        <p class="hp-lead">{{ home.closer.body }}</p>
        <div class="hp-actions">
          <a
            v-for="action in home.closer.actions"
            :key="action.link"
            class="hp-button"
            :class="action.theme === 'brand' ? 'hp-button-ink' : 'hp-button-line'"
            :href="href(action.link)"
            :target="isExternal(action.link) ? '_blank' : undefined"
            :rel="isExternal(action.link) ? 'noreferrer' : undefined"
          >
            <VtIcon v-if="action.theme === 'brand'" name="download" />
            {{ action.text }}
          </a>
          <a v-if="home.film" class="hp-film-link" href="#film">
            {{ home.film.link }}<VtIcon name="down" :size="16" />
          </a>
        </div>
      </div>
      <img
        v-for="theme in ['light', 'dark']"
        :key="theme"
        :class="`vt-only-${theme}`"
        :src="withBase(`/keyboard/rest-${theme}.webp`)"
        width="2400"
        height="640"
        alt=""
        loading="lazy"
        decoding="async"
      />
    </section>
  </div>
</template>
