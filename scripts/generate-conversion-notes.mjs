#!/usr/bin/env node
/**
 * @fileoverview Generates the per-page "Technical notes" block on the
 * conversion pages from the app source tree.
 *
 * Every conversion page describes a specific container. The block adds the
 * facts that are unique to that container - which video codecs it can carry
 * and how many built-in conversion profiles output it - plus the quality
 * caveat that applies to every conversion. The numbers come from
 * `src/shared/codec-containers.ts` and `src/shared/profiles/builtin.ts`, so
 * they cannot drift away from the app.
 *
 * Usage:
 *   node scripts/generate-conversion-notes.mjs           # write the blocks
 *   node scripts/generate-conversion-notes.mjs --check   # fail if out of date
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const CONVERT_DIR = path.join(ROOT, 'site', 'convert');
const COMPRESS_DIR = path.join(ROOT, 'site', 'compress');
const CODEC_SOURCE = path.join(ROOT, 'src', 'shared', 'codec-containers.ts');
const PROFILE_SOURCE = path.join(ROOT, 'src', 'shared', 'profiles', 'builtin.ts');

const START_MARKER = '<!-- conversion-notes:start -->';
const END_MARKER = '<!-- conversion-notes:end -->';

const CONTAINER_LABELS = {
  mp4: 'MP4',
  mkv: 'MKV',
  mov: 'MOV',
  avi: 'AVI',
  webm: 'WebM',
  flv: 'FLV',
  wmv: 'WMV',
  m4v: 'M4V',
};

const LOCALE_STRINGS = {
  en: {
    support: 'Container support',
    presets: 'Ready-made presets',
    quality: 'Quality',
    supportText: (container, codecs) => `${container} output can carry ${codecs} video.`,
    presetsText: (count, container) => `EncodeX ships ${count} built-in conversion profiles that output ${container}.`,
    presetsNone: (container) => `EncodeX has no built-in profile that outputs ${container}; choose the codec and bitrate yourself.`,
    qualityText:
      'EncodeX re-encodes by default; a lossless stream copy is only possible when the source codecs already fit the target container.',
    heading: 'Technical notes',
  },
  de: {
    support: 'Container-Support',
    presets: 'Fertige Profile',
    quality: 'Qualität',
    supportText: (container, codecs) => `${container}-Ausgabe kann ${codecs}-Video enthalten.`,
    presetsText: (count, container) => `EncodeX bringt ${count} integrierte Konvertierungsprofile mit, die ${container} ausgeben.`,
    presetsNone: (container) => `EncodeX hat kein integriertes Profil für ${container}-Ausgabe; wähle Codec und Bitrate selbst.`,
    qualityText:
      'EncodeX kodiert standardmäßig neu; ein verlustfreier Stream-Kopiervorgang ist nur möglich, wenn die Quellcodecs bereits in den Zielcontainer passen.',
    heading: 'Technische Hinweise',
  },
  es: {
    support: 'Compatibilidad del contenedor',
    presets: 'Perfiles listos',
    quality: 'Calidad',
    supportText: (container, codecs) => `La salida ${container} admite vídeo ${codecs}.`,
    presetsText: (count, container) => `EncodeX incluye ${count} perfiles de conversión integrados que generan ${container}.`,
    presetsNone: (container) => `EncodeX no incluye ningún perfil integrado que genere ${container}; elige el códec y la tasa de bits.`,
    qualityText:
      'EncodeX vuelve a codificar por defecto; una copia de flujo sin pérdida solo es posible cuando los códecs de origen ya encajan en el contenedor de destino.',
    heading: 'Notas técnicas',
  },
  fr: {
    support: 'Prise en charge du conteneur',
    presets: 'Préréglages prêts',
    quality: 'Qualité',
    supportText: (container, codecs) => `La sortie ${container} peut contenir de la vidéo ${codecs}.`,
    presetsText: (count, container) => `EncodeX propose ${count} profils de conversion intégrés qui produisent du ${container}.`,
    presetsNone: (container) =>
      `EncodeX ne propose aucun profil intégré pour la sortie ${container} ; choisis toi-même le codec et le débit.`,
    qualityText:
      "EncodeX ré-encode par défaut ; une copie de flux sans perte n'est possible que si les codecs sources tiennent déjà dans le conteneur cible.",
    heading: 'Notes techniques',
  },
  pt: {
    support: 'Compatibilidade do contêiner',
    presets: 'Predefinições prontas',
    quality: 'Qualidade',
    supportText: (container, codecs) => `A saída ${container} pode conter vídeo ${codecs}.`,
    presetsText: (count, container) => `O EncodeX inclui ${count} perfis de conversão integrados que geram ${container}.`,
    presetsNone: (container) => `O EncodeX não inclui nenhum perfil integrado que gere ${container}; escolha o codec e a taxa de bits.`,
    qualityText:
      'O EncodeX recodifica por padrão; uma cópia de stream sem perdas só é possível quando os codecs de origem já cabem no contêiner de destino.',
    heading: 'Notas técnicas',
  },
  zh: {
    support: '容器支持',
    presets: '预设配置',
    quality: '画质',
    supportText: (container, codecs) => `${container} 输出可以承载 ${codecs} 视频。`,
    presetsText: (count, container) => `EncodeX 内置 ${count} 个输出 ${container} 的转换预设。`,
    presetsNone: (container) => `EncodeX 没有内置输出 ${container} 的预设；请自行选择编码器和码率。`,
    qualityText: 'EncodeX 默认重新编码；只有当源编码已经适配目标容器时，才可能进行无损流复制。',
    heading: '技术说明',
  },
  hi: {
    support: 'कंटेनर समर्थन',
    presets: 'तैयार प्रीसेट',
    quality: 'गुणवत्ता',
    supportText: (container, codecs) => `${container} आउटपुट ${codecs} वीडियो को वहन कर सकता है।`,
    presetsText: (count, container) => `EncodeX में ${count} बिल्ट-इन कन्वर्ज़न प्रोफ़ाइल हैं जो ${container} आउटपुट करते हैं।`,
    presetsNone: (container) => `${container} आउटपुट के लिए EncodeX में कोई बिल्ट-इन प्रोफ़ाइल नहीं है; कोडेक और बिटरेट खुद चुनें।`,
    qualityText:
      'EncodeX डिफ़ॉल्ट रूप से दोबारा एन्कोड करता है; लॉसलेस स्ट्रीम कॉपी तभी संभव है जब स्रोत कोडेक्स पहले से लक्ष्य कंटेनर में फिट हों।',
    heading: 'तकनीकी टिप्पणियाँ',
  },
};

const FAQ_HEADING = /FAQ|Fragen|Preguntas|Questions|प्रश्न|常见问题/;

const CODEC_LABELS = {
  h264: 'H.264',
  h265: 'H.265',
  vp8: 'VP8',
  vp9: 'VP9',
  av1: 'AV1',
  theora: 'Theora',
  prores: 'ProRes',
  dnx: 'DNxHD',
  mpeg1: 'MPEG-1',
  mpeg2: 'MPEG-2',
  mpeg4: 'MPEG-4',
  mjpeg: 'MJPEG',
};

/**
 * Reads the codec/container compatibility table and inverts it so that every
 * container lists the codec families that can be stored inside it.
 * @param {string} source - Contents of `src/shared/codec-containers.ts`.
 * @returns {Map<string, string[]>} Codec families per container extension.
 */
export function parseCodecContainers(source) {
  const byContainer = new Map();
  const entry = /^\s{2}(\w+):\s*\{[^}]*?containers:\s*\[([^\]]*)\]/gm;
  let match;
  while ((match = entry.exec(source)) !== null) {
    const family = match[1];
    const containers = [...match[2].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    for (const container of containers) {
      if (!byContainer.has(container)) byContainer.set(container, []);
      byContainer.get(container).push(family);
    }
  }
  return byContainer;
}

/**
 * Counts the built-in conversion profiles per output container.
 * @param {string} source - Contents of `src/shared/profiles/builtin.ts`.
 * @returns {Map<string, number>} Profile count per container extension.
 */
export function parseProfileCounts(source) {
  const counts = new Map();
  for (const match of source.matchAll(/container:\s*'([^']+)'/g)) {
    counts.set(match[1], (counts.get(match[1]) ?? 0) + 1);
  }
  return counts;
}

/**
 * Renders the technical notes block for one target container.
 * @param {string} container - Output container extension, e.g. `mp4`.
 * @param {Map<string, string[]>} codecsByContainer - Codec families per container.
 * @param {Map<string, number>} profileCounts - Built-in profiles per container.
 * @returns {string} Markdown block (without the surrounding markers).
 */
export function renderNotes(container, codecsByContainer, profileCounts, locale = 'en') {
  const strings = LOCALE_STRINGS[locale] ?? LOCALE_STRINGS.en;
  const label = CONTAINER_LABELS[container] ?? container.toUpperCase();
  const families = (codecsByContainer.get(container) ?? []).filter((family) => family !== 'other');
  const codecNames = families.map((family) => CODEC_LABELS[family] ?? family.toUpperCase());
  const profiles = profileCounts.get(container) ?? 0;

  const codecLine =
    codecNames.length > 0
      ? `- **${strings.support}** — ${strings.supportText(label, codecNames.join(', '))}`
      : `- **${strings.support}** — ${label} is a valid output container; pick the video codec explicitly.`;
  const profileLine =
    profiles > 0
      ? `- **${strings.presets}** — ${strings.presetsText(profiles, label)}`
      : `- **${strings.presets}** — ${strings.presetsNone(label)}`;

  return [`## ${strings.heading}`, '', codecLine, profileLine, `- **${strings.quality}** — ${strings.qualityText}`].join('\n');
}

/**
 * Returns the output container a conversion page is about.
 * @param {string} fileName - Markdown file name, e.g. `mkv-to-mp4.md`.
 * @returns {string | null} Container extension or null when not applicable.
 */
export function targetContainer(fileName, kind = 'convert') {
  const slug = fileName.replace(/\.md$/, '');
  const container = kind === 'compress' ? slug : slug.split('-to-').length === 2 ? slug.split('-to-')[1] : '';
  return CONTAINER_LABELS[container] ? container : null;
}

/**
 * Builds the full marked block for a page.
 * @param {string} container - Output container extension.
 * @param {Map<string, string[]>} codecsByContainer - Codec families per container.
 * @param {Map<string, number>} profileCounts - Built-in profiles per container.
 * @returns {string} Marked markdown block.
 */
export function buildBlock(container, codecsByContainer, profileCounts, locale = 'en') {
  return `${START_MARKER}\n${renderNotes(container, codecsByContainer, profileCounts, locale)}\n${END_MARKER}`;
}

/**
 * Inserts or replaces the notes block inside a page.
 * @param {string} source - Current markdown source.
 * @param {string} block - Marked block to place in the page.
 * @returns {string} Updated markdown source.
 */
export function applyBlock(source, block) {
  let body = source;
  const start = body.indexOf(START_MARKER);
  if (start !== -1) {
    const end = body.indexOf(END_MARKER, start);
    if (end !== -1) {
      let after = end + END_MARKER.length;
      while (after < body.length && body[after] === '\n') after++;
      body = body.slice(0, start) + body.slice(after);
    }
  }

  const headings = [...body.matchAll(/^## .*$/gm)];
  const faq = headings.find((m) => FAQ_HEADING.test(m[0]));
  const insertAt = faq ? faq.index : headings.length ? headings[headings.length - 1].index : body.length;

  const before = body.slice(0, insertAt).replace(/\s*$/, '');
  const after = body.slice(insertAt).replace(/^\n+/, '');
  return `${before}\n\n${block}\n\n${after}`;
}

const LOCALES = ['de', 'es', 'fr', 'hi', 'pt', 'zh'];

function collectPages() {
  const pages = [];
  const roots = [
    [CONVERT_DIR, 'convert'],
    [COMPRESS_DIR, 'compress'],
  ];
  for (const locale of LOCALES) {
    roots.push([path.join(ROOT, 'site', 'locales', locale, 'convert'), 'convert']);
    roots.push([path.join(ROOT, 'site', 'locales', locale, 'compress'), 'compress']);
  }
  for (const [dir, kind] of roots) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith('.md')) continue;
      const locale = dir.includes(`${path.sep}locales${path.sep}`)
        ? dir.split(`${path.sep}locales${path.sep}`)[1].split(path.sep)[0]
        : 'en';
      pages.push({ file: path.join(dir, name), kind, locale });
    }
  }
  return pages;
}

function main() {
  const check = process.argv.includes('--check');
  const codecsByContainer = parseCodecContainers(fs.readFileSync(CODEC_SOURCE, 'utf8'));
  const profileCounts = parseProfileCounts(fs.readFileSync(PROFILE_SOURCE, 'utf8'));

  let changed = 0;
  let stale = 0;

  for (const { file, kind, locale } of collectPages()) {
    const container = targetContainer(path.basename(file), kind);
    if (!container) continue;
    const source = fs.readFileSync(file, 'utf8');
    const block = buildBlock(container, codecsByContainer, profileCounts, locale);
    const updated = applyBlock(source, block);
    if (updated === source) continue;
    if (check) {
      stale++;
      console.error(`[conversion-notes] ${path.relative(ROOT, file)} is out of date`);
    } else {
      fs.writeFileSync(file, updated, 'utf8');
      changed++;
      console.log(`[conversion-notes] updated ${path.relative(ROOT, file)}`);
    }
  }

  if (check) {
    if (stale) {
      console.error(`[conversion-notes] ${stale} page(s) out of date. Run: node scripts/generate-conversion-notes.mjs`);
      return 1;
    }
    console.log('[conversion-notes] ok');
    return 0;
  }
  console.log(`[conversion-notes] ${changed} page(s) updated`);
  return 0;
}

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exit(main());
