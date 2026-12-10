<template>
  <a
    class="ms-store-badge"
    :href="href"
    target="_blank"
    rel="noopener noreferrer"
    :aria-label="`${t} Microsoft Store`"
  >
    <svg class="ms-store-logo" viewBox="0 0 23 23" aria-hidden="true" focusable="false">
      <rect width="10" height="10" fill="#f25022" />
      <rect x="12" width="10" height="10" fill="#7fba00" />
      <rect y="12" width="10" height="10" fill="#00a4ef" />
      <rect x="12" y="12" width="10" height="10" fill="#ffb900" />
    </svg>
    <span class="ms-store-text">
      <span class="ms-store-top">{{ t }}</span>
      <span class="ms-store-bottom">Microsoft Store</span>
    </span>
  </a>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useData } from 'vitepress';

const href = 'https://apps.microsoft.com/detail/9NWL11S50L1F';

const STRINGS: Record<string, string> = {
  en: 'Get it from',
  de: 'Erhältlich im',
  es: 'Consíguelo en',
  fr: 'Obtenir sur',
  hi: 'यहाँ से पाएं',
  'pt-BR': 'Obtenha na',
  pt: 'Obtenha na',
  'zh-CN': '立即获取',
  zh: '立即获取',
};

const { lang } = useData();
const t = computed(() => STRINGS[lang.value] ?? STRINGS.en);
</script>

<style scoped>
.ms-store-badge {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 5px 18px 5px 13px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 8px;
  background: #1f1f1f;
  color: #fff !important;
  line-height: 1;
  text-decoration: none;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
  transition:
    background-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.ms-store-badge:hover {
  background: #2c2c2c;
  transform: translateY(-1px);
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.28);
}

:global(.dark) .ms-store-badge {
  border-color: rgba(0, 0, 0, 0.08);
  background: #fff;
  color: #111 !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}

:global(.dark) .ms-store-badge:hover {
  border-color: rgba(0, 0, 0, 0.14);
  background: #ededed;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.42);
}

.ms-store-badge:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 3px;
}

.ms-store-logo {
  width: 22px;
  height: 22px;
  flex: none;
}

.ms-store-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}

.ms-store-top {
  font-size: 10.5px;
  font-weight: 500;
  letter-spacing: 0.02em;
  opacity: 0.82;
}

.ms-store-bottom {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
</style>
