#!/usr/bin/env node
/**
 * @fileoverview Built-site SEO regression gate.
 *
 * Verifies the VitePress build output (`site/.vitepress/dist`) for canonical
 * metadata, duplicate titles/descriptions, JSON-LD validity, indexation rules,
 * and sitemap/URL parity. Works on both flat (`docs:build`) and normalized
 * (`docs:build:gh`) output layouts. Exits non-zero on any violation so CI
 * catches SEO regressions before deploy.
 *
 * Usage:
 *   node scripts/check-site-seo.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const SITE_URL = 'https://encodex.in';
const LOCALES = ['de', 'es', 'fr', 'hi', 'pt', 'zh'];
const LOCALE_DOCS = /^\/(?:de|es|fr|hi|pt|zh)\/docs\//;
const MONEY_PAGES = new Set([
  '/',
  '/download/',
  '/video-converter/',
  '/ffmpeg-gui/',
  '/mcp/',
  '/video-compressor/',
  '/extract-audio-from-video/',
  '/audio-converter/',
  '/handbrake-alternative/',
  '/cli/',
  '/features/',
  '/use-cases/',
]);

function walk(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/**
 * Maps a built HTML file path to its canonical site-relative URL.
 * @param {string} distDir - Build output directory.
 * @param {string} file - Absolute path to an HTML file inside `distDir`.
 * @returns {string | null} Canonical path or null for non-page files.
 */
export function pageUrl(distDir, file) {
  const rel = path.relative(distDir, file).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html') return '/404/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  if (rel.endsWith('.html')) return `/${rel.slice(0, -'.html'.length)}/`;
  return null;
}

function match(html, re) {
  const m = html.match(re);
  return m ? m[1] : null;
}

/**
 * Counts the visible characters of an HTML-escaped string. Entities are
 * counted as a single character instead of being decoded, so the value keeps
 * its original form and is never unescaped twice.
 * @param {string} value - HTML-escaped text.
 * @returns {number} Visible character count.
 */
function textLength(value) {
  return value.replace(/&(?:[a-z]+|#\d+|#x[0-9a-f]+);/gi, 'x').length;
}

/**
 * Checks a JSON-LD payload for the properties Google's rich result parsers
 * require. Local substitute for the Rich Results Test (the schema.org
 * validator API no longer accepts programmatic submissions).
 * @param {object} node - Parsed JSON-LD object.
 * @returns {string[]} Problem descriptions; empty when the payload is valid.
 */
export function validateJsonLd(node) {
  const problems = [];
  const type = node?.['@type'];
  const has = (key) => node?.[key] !== undefined && node?.[key] !== null && node?.[key] !== '';

  if (!type) {
    problems.push('JSON-LD without @type');
    return problems;
  }

  const required = {
    SoftwareApplication: ['name', 'url', 'applicationCategory', 'operatingSystem', 'offers'],
    Article: ['headline', 'datePublished', 'author', 'image', 'mainEntityOfPage'],
    BlogPosting: ['headline', 'datePublished', 'author', 'image', 'mainEntityOfPage'],
    BreadcrumbList: ['itemListElement'],
    FAQPage: ['mainEntity'],
    HowTo: ['name', 'step'],
    WebSite: ['name', 'url'],
  }[type];

  for (const key of required ?? []) {
    if (!has(key)) problems.push(`${type}: missing "${key}"`);
  }

  if (type === 'BreadcrumbList') {
    const items = node.itemListElement;
    if (!Array.isArray(items) || items.length === 0) problems.push('BreadcrumbList: itemListElement must be a non-empty array');
    else {
      items.forEach((item, index) => {
        if (!item?.name) problems.push(`BreadcrumbList: item ${index + 1} missing "name"`);
        if (!item?.item) problems.push(`BreadcrumbList: item ${index + 1} missing "item"`);
        if (item?.position !== index + 1) problems.push(`BreadcrumbList: item ${index + 1} has position ${item?.position}`);
      });
    }
  }

  if (type === 'FAQPage') {
    const entities = node.mainEntity;
    if (!Array.isArray(entities) || entities.length === 0) problems.push('FAQPage: mainEntity must be a non-empty array');
    else {
      entities.forEach((question, index) => {
        if (question?.['@type'] !== 'Question') problems.push(`FAQPage: entry ${index + 1} is not a Question`);
        if (!question?.name) problems.push(`FAQPage: entry ${index + 1} missing "name"`);
        const answer = question?.acceptedAnswer;
        if (!answer) problems.push(`FAQPage: entry ${index + 1} missing "acceptedAnswer"`);
        else {
          if (answer['@type'] !== 'Answer') problems.push(`FAQPage: entry ${index + 1} answer is not an Answer`);
          if (!answer.text) problems.push(`FAQPage: entry ${index + 1} answer missing "text"`);
        }
      });
    }
  }

  if (type === 'HowTo') {
    const steps = node.step;
    if (!Array.isArray(steps) || steps.length === 0) problems.push('HowTo: step must be a non-empty array');
    else {
      steps.forEach((step, index) => {
        if (step?.['@type'] !== 'HowToStep') problems.push(`HowTo: step ${index + 1} is not a HowToStep`);
        if (!step?.name) problems.push(`HowTo: step ${index + 1} missing "name"`);
        if (!step?.text) problems.push(`HowTo: step ${index + 1} missing "text"`);
      });
    }
  }

  return problems;
}

/**
 * Runs all SEO checks against a built site directory.
 * @param {string} distDir - Build output directory.
 * @returns {{ pages: number, titles: number, descriptions: number, failures: string[] }}
 */
export function checkBuild(distDir) {
  const failures = [];
  const titles = new Map();
  const descriptions = new Map();
  const canonicals = new Map();
  const builtUrls = new Set();
  const alternatesByUrl = new Map();
  const robotsByUrl = new Map();
  const inboundLinks = new Set();

  if (!fs.existsSync(distDir)) return { pages: 0, titles: 0, descriptions: 0, failures: ['build output not found'] };

  const files = walk(distDir).filter((f) => f.endsWith('.html'));

  for (const file of files) {
    const url = pageUrl(distDir, file);
    if (!url) continue;
    builtUrls.add(url);
    const html = fs.readFileSync(file, 'utf8');
    const title = match(html, /<title>([\s\S]*?)<\/title>/i) ?? '';
    const description = match(html, /<meta\s+name="description"\s+content="([^"]*)"/i) ?? '';
    const canonical = match(html, /<link\s+rel="canonical"\s+href="([^"]*)"/i);
    const robots = match(html, /<meta\s+name="robots"\s+content="([^"]*)"/i) ?? '';
    const isEn = !LOCALES.some((loc) => url === `/${loc}/` || url.startsWith(`/${loc}/`));

    const alternates = new Map();
    for (const alt of html.matchAll(/<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"/gi)) {
      alternates.set(alt[1], alt[2]);
    }
    alternatesByUrl.set(url, alternates);

    const h1Count = (html.match(/<h1[\s>]/gi) ?? []).length;
    if (url !== '/404/' && h1Count !== 1) failures.push(`${url}: expected exactly one <h1>, found ${h1Count}`);

    if (url !== '/404/') {
      for (const img of html.matchAll(/<img\b[^>]*>/gi)) {
        if (!/\balt\s*=/i.test(img[0])) failures.push(`${url}: <img> without alt attribute`);
      }
    }

    for (const anchor of html.matchAll(/<a\b[^>]*href="([^"]+)"/gi)) {
      const href = anchor[1];
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      if (
        /\.(xml|txt|json|webmanifest|ico|png|jpe?g|gif|webp|avif|svg|css|js|mjs|map|woff2?|ttf|otf|eot|pdf|zip|dmg|exe|deb|rpm|apk|yml|yaml)(\?|$)/i.test(
          href,
        )
      )
        continue;
      const target = href.split('#')[0].split('?')[0];
      if (!target) continue;
      inboundLinks.add(target);
    }

    if (!title) failures.push(`${url}: missing <title>`);
    if (/\|\s*EncodeX\s*\|\s*EncodeX/i.test(title)) failures.push(`${url}: duplicated brand suffix`);
    if (isEn) {
      const titleLength = textLength(title);
      const descriptionLength = textLength(description);
      if (titleLength > 65) failures.push(`${url}: title too long (${titleLength})`);
      if (descriptionLength > 170) failures.push(`${url}: description too long (${descriptionLength})`);
    }
    if (url !== '/404/') {
      if (!canonical) failures.push(`${url}: missing canonical`);
      else if (!/noindex/i.test(robots) && canonical !== `${SITE_URL}${url}`) {
        failures.push(`${url}: canonical ${canonical} != ${SITE_URL}${url}`);
      }
    }
    robotsByUrl.set(url, robots);

    if (isEn && title) {
      if (titles.has(title)) failures.push(`${url}: duplicate title with ${titles.get(title)}`);
      else titles.set(title, url);
    }
    if (isEn && description) {
      if (descriptions.has(description)) failures.push(`${url}: duplicate description with ${descriptions.get(description)}`);
      else descriptions.set(description, url);
    }
    canonicals.set(url, canonical);

    if (MONEY_PAGES.has(url) && /noindex/i.test(robots)) failures.push(`${url}: money page is noindex`);
    if (LOCALE_DOCS.test(url) && !/noindex/i.test(robots)) failures.push(`${url}: locale docs missing noindex`);

    for (const block of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
      let parsed;
      try {
        parsed = JSON.parse(block[1]);
      } catch {
        failures.push(`${url}: invalid JSON-LD`);
        continue;
      }
      for (const problem of validateJsonLd(parsed)) failures.push(`${url}: ${problem}`);
    }
  }

  const sitemapPath = path.join(distDir, 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) {
    failures.push('sitemap.xml missing');
  } else {
    const sitemap = fs.readFileSync(sitemapPath, 'utf8');
    const blocks = sitemap.match(/<url>[\s\S]*?<\/url>/g) ?? [];
    const sitemapUrls = new Set();
    let lastmodMissing = 0;
    let xDefaultMissing = 0;

    for (const block of blocks) {
      const loc = match(block, /<loc>([^<]*)<\/loc>/);
      if (!loc) {
        failures.push('sitemap: <url> block missing <loc>');
        continue;
      }
      const u = new URL(loc).pathname;
      sitemapUrls.add(u);
      if (!/<lastmod>[^<]+<\/lastmod>/.test(block)) lastmodMissing++;
      const isEnDocs = u === '/docs/' || u.startsWith('/docs/');
      if (!LOCALE_DOCS.test(u) && !isEnDocs && u !== '/404/' && !block.includes('hreflang="x-default"')) xDefaultMissing++;
      if (LOCALE_DOCS.test(u)) failures.push(`sitemap: locale doc ${u} should be excluded`);
      if (u === '/404/') failures.push('sitemap: 404 page should be excluded');
      if (!builtUrls.has(u)) failures.push(`sitemap: ${u} has no built page`);
      if (!LOCALE_DOCS.test(u) && canonicals.get(u) !== `${SITE_URL}${u}`) {
        failures.push(`sitemap: ${u} canonical mismatch`);
      }
    }

    for (const u of builtUrls) {
      if (u === '/404/' || LOCALE_DOCS.test(u)) continue;
      if (/noindex/i.test(robotsByUrl.get(u) ?? '')) continue;
      if (!sitemapUrls.has(u)) failures.push(`sitemap: missing indexable page ${u}`);
    }
    if (lastmodMissing) failures.push(`sitemap: ${lastmodMissing} URL(s) missing <lastmod>`);
    if (xDefaultMissing) failures.push(`sitemap: ${xDefaultMissing} URL(s) missing x-default hreflang`);
  }

  for (const locale of LOCALES) {
    if (!builtUrls.has(`/${locale}/`)) failures.push(`missing locale home /${locale}/`);
  }

  // hreflang reciprocity: every alternate target must exist and link back.
  for (const [url, alternates] of alternatesByUrl) {
    if (/noindex/i.test(robotsByUrl.get(url) ?? '')) continue;
    for (const [hreflang, href] of alternates) {
      if (hreflang === 'x-default') continue;
      const target = new URL(href).pathname;
      if (/noindex/i.test(robotsByUrl.get(target) ?? '')) continue;
      if (!builtUrls.has(target)) {
        failures.push(`${url}: hreflang ${hreflang} target ${target} has no built page`);
        continue;
      }
      const back = alternatesByUrl.get(target);
      if (!back || !back.has(hreflang)) {
        failures.push(`${url}: hreflang ${hreflang} -> ${target} is not reciprocated`);
      }
    }
  }

  // Orphan pages: indexable pages with no inbound internal link.
  for (const url of builtUrls) {
    if (url === '/404/' || LOCALE_DOCS.test(url)) continue;
    const normalized = url.replace(/\/$/, '') || '/';
    if (!inboundLinks.has(url) && !inboundLinks.has(normalized) && !inboundLinks.has(`${url}index.html`)) {
      failures.push(`${url}: orphan page (no inbound internal link)`);
    }
  }

  // Public files: every URL they advertise must exist in the build.
  const builtPaths = new Set([...builtUrls].map((u) => u.replace(/\/$/, '') || '/'));
  const llmsPath = path.join(distDir, 'llms.txt');
  if (fs.existsSync(llmsPath)) {
    const llms = fs.readFileSync(llmsPath, 'utf8');
    for (const href of llms.matchAll(/https:\/\/encodex\.in(\/[^)\s]*)/g)) {
      const target = href[1].replace(/\/$/, '') || '/';
      if (!builtPaths.has(target)) failures.push(`llms.txt: ${href[1]} has no built page`);
    }
  }

  const robotsPath = path.join(distDir, 'robots.txt');
  if (fs.existsSync(robotsPath)) {
    const robots = fs.readFileSync(robotsPath, 'utf8');
    const sitemapRef = robots.match(/^Sitemap:\s*(\S+)$/m);
    if (!sitemapRef) failures.push('robots.txt: no Sitemap directive');
    else if (sitemapRef[1] !== `${SITE_URL}/sitemap.xml`) failures.push(`robots.txt: unexpected sitemap ${sitemapRef[1]}`);
  }

  const feedPath = path.join(distDir, 'feed.xml');
  if (fs.existsSync(feedPath)) {
    const feed = fs.readFileSync(feedPath, 'utf8');
    for (const href of feed.matchAll(/<link>(https:\/\/encodex\.in[^<]*)<\/link>/g)) {
      const target = new URL(href[1]).pathname.replace(/\/$/, '') || '/';
      if (!builtPaths.has(target)) failures.push(`feed.xml: ${href[1]} has no built page`);
    }
  }

  return { pages: builtUrls.size, titles: titles.size, descriptions: descriptions.size, failures };
}

function main() {
  const distDir = process.env.SITE_SEO_DIST ?? path.join(process.cwd(), 'site', '.vitepress', 'dist');
  const result = checkBuild(distDir);
  console.log(`[site-seo] pages: ${result.pages}, titles: ${result.titles}, descriptions: ${result.descriptions}`);
  if (result.failures.length) {
    console.error(`[site-seo] ${result.failures.length} failure(s):`);
    for (const f of result.failures) console.error(`  ${f}`);
    return 1;
  }
  console.log('[site-seo] ok');
  return 0;
}

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exit(main());
