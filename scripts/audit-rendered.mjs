#!/usr/bin/env node
/**
 * @fileoverview Rendered-DOM site audit for the built VitePress output.
 *
 * Serves `site/.vitepress/dist` with GitHub Pages-style pretty URLs, loads a
 * sample of pages in headless Chromium and reports the SEO signals that only
 * exist after rendering (title, meta description, canonical, robots, headings,
 * image alt text, link counts) plus Core Web Vitals style timings (LCP, CLS,
 * DOMContentLoaded, load).
 *
 * Usage:
 *   npm run docs:render-audit          # audit the current build
 *   node scripts/audit-rendered.mjs     # same
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'site', '.vitepress', 'dist');

const SAMPLE = [
  '/',
  '/download/',
  '/video-converter/',
  '/ffmpeg-gui/',
  '/mcp/',
  '/video-compressor/',
  '/extract-audio-from-video/',
  '/audio-converter/',
  '/features/',
  '/cli/',
  '/use-cases/',
  '/convert/mkv-to-mp4/',
  '/convert/webm-to-mp4/',
  '/codecs/av1/',
  '/extract/mp3-from-video/',
  '/platforms/windows/',
  '/learn/what-is-ffmpeg/',
  '/blog/',
  '/blog/posts/how-to-convert-mkv-to-mp4/',
  '/blog/releases/1.0.0-beta.12/',
  '/docs/cli/',
  '/docs/architecture/',
  '/de/',
  '/de/download/',
  '/de/convert/mkv-to-mp4/',
  '/de/docs/cli/',
];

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

function resolveRequest(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const candidates = [path.join(DIST, clean), path.join(DIST, clean, 'index.html'), path.join(DIST, `${clean}.html`)];
  for (const candidate of candidates) {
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
        fs.createReadStream(fs.existsSync(notFound) ? notFound : path.join(DIST, 'index.html')).pipe(res);
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

function collectMetrics() {
  return new Promise((resolve) => {
    const nav = performance.getEntriesByType('navigation')[0];
    let lcp = 0;
    let cls = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) lcp = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) cls += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}
    setTimeout(() => {
      const meta = (selector) => document.querySelector(selector)?.getAttribute('content') ?? null;
      const images = Array.from(document.images);
      resolve({
        title: document.title,
        description: meta('meta[name="description"]'),
        canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
        robots: meta('meta[name="robots"]'),
        h1: Array.from(document.querySelectorAll('h1')).map((h) => (h.textContent || '').trim().slice(0, 80)),
        images: images.length,
        imagesMissingAlt: images.filter((img) => !img.hasAttribute('alt')).length,
        internalLinks: Array.from(document.querySelectorAll('a[href^="/"]')).length,
        lcp: Math.round(lcp),
        cls: Number(cls.toFixed(3)),
        domContentLoaded: Math.round(nav?.domContentLoadedEventEnd ?? 0),
        load: Math.round(nav?.loadEventEnd ?? 0),
        transferBytes: nav?.transferSize ?? 0,
      });
    }, 1200);
  });
}

async function main() {
  if (!fs.existsSync(DIST)) {
    console.error('[render-audit] build output not found; run `npm run docs:build` first.');
    return 2;
  }

  const server = await startServer();
  const { port } = server.address();
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();
  const failures = [];
  const rows = [];

  for (const route of SAMPLE) {
    const response = await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: 'load' });
    const metrics = await page.evaluate(collectMetrics);
    const status = response?.status() ?? 0;
    rows.push({ route, status, ...metrics });
    if (status !== 200) failures.push(`${route}: HTTP ${status}`);
    if (!metrics.title) failures.push(`${route}: empty title`);
    if (!metrics.description) failures.push(`${route}: missing meta description`);
    if (!metrics.canonical) failures.push(`${route}: missing canonical`);
    if (metrics.h1.length !== 1) failures.push(`${route}: ${metrics.h1.length} <h1> elements`);
    if (metrics.imagesMissingAlt) failures.push(`${route}: ${metrics.imagesMissingAlt} image(s) without alt`);
    const isLocaleDoc = /^\/(de|es|fr|hi|pt|zh)\/docs\//.test(route);
    if (isLocaleDoc && !/noindex/i.test(metrics.robots ?? '')) failures.push(`${route}: locale doc is missing noindex`);
    if (!isLocaleDoc && /noindex/i.test(metrics.robots ?? '')) failures.push(`${route}: indexable page is noindex`);
  }

  await browser.close();
  server.close();

  console.log('route                             status  title  desc  canon  h1  imgs/no-alt  links  LCP  CLS');
  for (const r of rows) {
    console.log(
      `${r.route.padEnd(34)} ${String(r.status).padEnd(6)} ${String(r.title.length).padEnd(5)} ` +
        `${String((r.description || '').length).padEnd(4)} ${(r.canonical ? 'ok' : '-').padEnd(5)} ` +
        `${String(r.h1.length).padEnd(3)} ${String(r.images).padEnd(4)}/${String(r.imagesMissingAlt).padEnd(2)} ` +
        `${String(r.internalLinks).padEnd(6)} ${String(r.lcp).padEnd(4)} ${r.cls}`,
    );
  }

  const lcpValues = rows.map((r) => r.lcp).filter((v) => v > 0);
  const avgLcp = lcpValues.length ? Math.round(lcpValues.reduce((a, b) => a + b, 0) / lcpValues.length) : 0;
  console.log(`\n[render-audit] pages: ${rows.length}, average LCP: ${avgLcp} ms, max CLS: ${Math.max(...rows.map((r) => r.cls))}`);

  if (failures.length) {
    console.error(`[render-audit] ${failures.length} failure(s):`);
    for (const f of failures) console.error(`  ${f}`);
    return 1;
  }
  console.log('[render-audit] ok');
  return 0;
}

const isMain = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) process.exit(await main());
