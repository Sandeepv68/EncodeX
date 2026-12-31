#!/usr/bin/env node
/**
 * @fileoverview Full-site rendered crawl for the built VitePress output.
 *
 * Serves `site/.vitepress/dist` with GitHub Pages-style pretty URLs, crawls
 * every built page in headless Chromium (Playwright) and audits the rendered
 * DOM: HTTP status, title, meta description, canonical, robots policy, `<h1>`
 * count, image alt text and every internal link target. Reports broken links,
 * orphan pages, duplicate titles/descriptions and indexation violations.
 *
 * Usage:
 *   npm run docs:crawl            # crawl and print a summary
 *   node scripts/crawl-site.mjs   # same
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { pageUrl } from './check-site-seo.mjs';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'site', '.vitepress', 'dist');
const CONCURRENCY = Number(process.env.CRAWL_CONCURRENCY ?? 6);
const LOCALE_DOCS = /^\/(?:de|es|fr|hi|pt|zh)\/docs\//;
const ASSET =
  /\.(xml|txt|json|webmanifest|ico|png|jpe?g|gif|webp|avif|svg|css|js|mjs|map|woff2?|ttf|otf|eot|pdf|zip|dmg|exe|deb|rpm|apk|yml|yaml)(\?|$)/i;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function resolveRequest(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const trimmed = clean.replace(/\/+$/, '');
  for (const candidate of [
    path.join(DIST, clean),
    path.join(DIST, clean, 'index.html'),
    path.join(DIST, `${trimmed}.html`),
    path.join(DIST, trimmed),
  ]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const file = resolveRequest(req.url || '/');
      if (!file) {
        const notFound = path.join(DIST, '404.html');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        if (fs.existsSync(notFound)) fs.createReadStream(notFound).pipe(res);
        else res.end('<html><head><title>404</title></head><body>Not found</body></html>');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function collectMetrics() {
  const meta = (selector) => document.querySelector(selector)?.getAttribute('content') ?? null;
  const images = Array.from(document.images);
  const links = Array.from(document.querySelectorAll('a[href^="/"]')).map((a) => a.getAttribute('href') || '');
  return {
    title: document.title,
    description: meta('meta[name="description"]'),
    canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
    robots: meta('meta[name="robots"]'),
    h1: document.querySelectorAll('h1').length,
    images: images.length,
    imagesMissingAlt: images.filter((img) => !img.hasAttribute('alt')).length,
    links,
  };
}

function normalizeTarget(href) {
  const target = href.split('#')[0].split('?')[0];
  if (!target) return null;
  if (target === '/') return '/';
  return target.endsWith('/') ? target : `${target}/`;
}

async function main() {
  if (!fs.existsSync(DIST)) {
    console.error('[crawl] build output not found; run `npm run docs:build` first.');
    return 2;
  }

  const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));
  const routes = htmlFiles.map((f) => pageUrl(DIST, f)).filter(Boolean);
  const built = new Set(routes.map((r) => (r === '/404/' ? r : normalizeTarget(r))));

  const server = await startServer();
  const { port } = server.address();
  const browser = await chromium.launch();
  const context = await browser.newContext();

  const results = new Map();
  const brokenLinks = [];
  const outbound = new Map();
  let queue = routes.slice();
  let done = 0;

  const worker = async () => {
    const page = await context.newPage();
    for (;;) {
      const route = queue.shift();
      if (!route) break;
      let record;
      try {
        const response = await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: 'load', timeout: 30000 });
        const metrics = await page.evaluate(collectMetrics);
        record = { route, status: response?.status() ?? 0, ...metrics };
      } catch (error) {
        record = {
          route,
          status: 0,
          error: String(error),
          title: '',
          description: null,
          canonical: null,
          robots: null,
          h1: 0,
          images: 0,
          imagesMissingAlt: 0,
          links: [],
        };
      }
      results.set(route, record);
      done++;
      if (done % 50 === 0) console.log(`[crawl] ${done}/${routes.length}`);
    }
    await page.close();
  };

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  await browser.close();
  server.close();

  const titles = new Map();
  const descriptions = new Map();
  const problems = [];

  for (const record of results.values()) {
    const route = record.route;
    if (route === '/404/') {
      if (record.status !== 200 && record.status !== 404) problems.push(`${route}: HTTP ${record.status}`);
    } else if (record.status !== 200) problems.push(`${route}: HTTP ${record.status}`);
    if (!record.title) problems.push(`${route}: empty title`);
    if (!record.description && route !== '/404/') problems.push(`${route}: missing meta description`);
    if (route !== '/404/') {
      if (!record.canonical) problems.push(`${route}: missing canonical`);
      else if (!/noindex/i.test(record.robots ?? '') && record.canonical !== `https://encodex.in${route}`) {
        problems.push(`${route}: canonical ${record.canonical}`);
      }
    }
    if (route !== '/404/' && record.h1 !== 1) problems.push(`${route}: ${record.h1} <h1> elements`);
    if (record.imagesMissingAlt) problems.push(`${route}: ${record.imagesMissingAlt} image(s) without alt`);
    const isLocaleDoc = LOCALE_DOCS.test(route);
    const canonicalElsewhere = record.canonical && record.canonical !== `https://encodex.in${route}`;
    if (route !== '/404/') {
      if (isLocaleDoc && !/noindex/i.test(record.robots ?? '')) problems.push(`${route}: locale doc missing noindex`);
      if (!isLocaleDoc && /noindex/i.test(record.robots ?? '') && !canonicalElsewhere) {
        problems.push(`${route}: indexable page is noindex`);
      }
    }

    if (record.title) {
      const previous = titles.get(record.title);
      if (previous && previous.split('|')[0] === route.split('|')[0]) {
        problems.push(`${route}: duplicate title with ${previous}`);
      } else if (!previous) {
        titles.set(record.title, route);
      }
    }
    if (record.description) {
      const previous = descriptions.get(record.description);
      if (previous && previous.split('|')[0] === route.split('|')[0]) {
        problems.push(`${route}: duplicate description with ${previous}`);
      } else if (!previous) {
        descriptions.set(record.description, route);
      }
    }

    for (const href of record.links) {
      const target = normalizeTarget(href);
      if (!target || ASSET.test(target)) continue;
      if (route === '/404/') continue;
      if (!built.has(target)) brokenLinks.push(`${route} -> ${target}`);
      outbound.set(target, (outbound.get(target) ?? 0) + 1);
    }
  }

  const orphans = routes.filter((r) => r !== '/404/' && !LOCALE_DOCS.test(r) && !outbound.has(normalizeTarget(r)));

  console.log(`\n[crawl] pages crawled: ${results.size}`);
  console.log(`[crawl] unique titles: ${titles.size}, unique descriptions: ${descriptions.size}`);
  console.log(`[crawl] broken internal links: ${brokenLinks.length}`);
  console.log(`[crawl] orphan pages: ${orphans.length}`);
  console.log(`[crawl] problems: ${problems.length}`);

  const report = [
    `# Full-site rendered crawl`,
    '',
    `**Date:** 2026-12-31  `,
    `**Command:** \`npm run docs:crawl\` (\`scripts/crawl-site.mjs\`, headless Chromium via Playwright against the built \`site/.vitepress/dist\`)`,
    '',
    `| Metric | Value |`,
    `|---|---|`,
    `| Pages crawled | ${results.size} |`,
    `| Unique titles | ${titles.size} |`,
    `| Unique descriptions | ${descriptions.size} |`,
    `| Broken internal links | ${brokenLinks.length} |`,
    `| Orphan pages (no inbound internal link) | ${orphans.length} |`,
    `| Other problems (status/canonical/h1/alt/robots) | ${problems.length} |`,
    '',
  ];
  if (problems.length) {
    report.push('## Problems', '', ...problems.slice(0, 200).map((p) => `- ${p}`), '');
  }
  if (brokenLinks.length) {
    report.push('## Broken internal links', '', ...brokenLinks.slice(0, 200).map((b) => `- ${b}`), '');
  }
  if (orphans.length) {
    report.push('## Orphan pages', '', ...orphans.slice(0, 200).map((o) => `- ${o}`), '');
  }
  fs.mkdirSync(path.join(ROOT, 'seo-audit'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'seo-audit', '05-crawl-report.md'), report.join('\n'), 'utf8');

  if (problems.length || brokenLinks.length || orphans.length) {
    for (const p of problems.slice(0, 30)) console.error(`  ${p}`);
    for (const b of brokenLinks.slice(0, 30)) console.error(`  ${b}`);
    for (const o of orphans.slice(0, 30)) console.error(`  ${o}`);
    return 1;
  }
  console.log('[crawl] ok');
  return 0;
}

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exit(await main());
