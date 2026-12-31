/**
 * @fileoverview Tests for the built-site SEO regression gate.
 *
 * Run with: npm run docs:seo-check:test
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { checkBuild, pageUrl, validateJsonLd } from './check-site-seo.mjs';

function makeFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-seo-'));
  const write = (rel, html) => {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, html, 'utf8');
  };
  const page = (title, description, url, robots = '', body = '') =>
    `<html><head><title>${title}</title><meta name="description" content="${description}">` +
    `<link rel="canonical" href="https://encodex.in${url}">` +
    (robots ? `<meta name="robots" content="${robots}">` : '') +
    '</head><body>' +
    (body || `<h1>${title}</h1>`) +
    '</body></html>';

  const locales = ['de', 'es', 'fr', 'hi', 'pt', 'zh'];
  const alternates = (url, targets) =>
    targets.map(([lang, href]) => `<link rel="alternate" hreflang="${lang}" href="https://encodex.in${href}">`).join('');
  for (const loc of locales) {
    const hrefs = [
      ['en', '/'],
      ['es', '/es/'],
      ['fr', '/fr/'],
      ['de', '/de/'],
      ['pt-BR', '/pt/'],
      ['zh-CN', '/zh/'],
      ['hi', '/hi/'],
    ];
    write(`${loc}/index.html`, page(`Home ${loc}`, `Home ${loc}`, `/${loc}/`, '', `<h1>Home ${loc}</h1>${alternates(`/${loc}/`, hrefs)}`));
  }
  write(
    'index.html',
    page(
      'EncodeX — Free FFmpeg Converter',
      'Free, open-source FFmpeg GUI.',
      '/',
      '',
      `<h1>EncodeX</h1>${alternates('/', [
        ['en', '/'],
        ['es', '/es/'],
        ['fr', '/fr/'],
        ['de', '/de/'],
        ['pt-BR', '/pt/'],
        ['zh-CN', '/zh/'],
        ['hi', '/hi/'],
      ])}<a href="/download/">Download</a>${locales.map((loc) => `<a href="/${loc}/">${loc}</a>`).join('')}`,
    ),
  );
  write(
    'download/index.html',
    page('Download EncodeX', 'Download EncodeX for free.', '/download/', '', '<h1>Download</h1><a href="/">Home</a>'),
  );
  write('404.html', '<html><head><title>Not found</title></head><body></body></html>');
  write(
    'sitemap.xml',
    '<?xml version="1.0" encoding="UTF-8"?><urlset>' +
      '<url><loc>https://encodex.in/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod>' +
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://encodex.in/"/></url>' +
      '<url><loc>https://encodex.in/download/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod>' +
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://encodex.in/download/"/></url>' +
      locales
        .map(
          (loc) =>
            `<url><loc>https://encodex.in/${loc}/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod>` +
            `<xhtml:link rel="alternate" hreflang="x-default" href="https://encodex.in/${loc}/"/></url>`,
        )
        .join('') +
      '</urlset>',
  );
  return { dir, write, page };
}

test('pageUrl supports flat and normalized layouts', () => {
  const dir = '/dist';
  assert.equal(pageUrl(dir, path.join(dir, 'index.html')), '/');
  assert.equal(pageUrl(dir, path.join(dir, '404.html')), '/404/');
  assert.equal(pageUrl(dir, path.join(dir, 'download.html')), '/download/');
  assert.equal(pageUrl(dir, path.join(dir, 'download', 'index.html')), '/download/');
});

test('checkBuild accepts a clean fixture', () => {
  const { dir } = makeFixture();
  try {
    const result = checkBuild(dir);
    assert.deepEqual(result.failures, []);
    assert.equal(result.pages, 9);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkBuild detects duplicate titles, long descriptions, and double brands', () => {
  const { dir, write, page } = makeFixture();
  try {
    write('video-converter/index.html', page('Download EncodeX', 'x'.repeat(200), '/video-converter/'));
    write('features.html', page('Features | EncodeX | EncodeX', 'Short description.', '/features/'));
    const { failures } = checkBuild(dir);
    assert.ok(failures.some((f) => f.includes('duplicate title')));
    assert.ok(failures.some((f) => f.includes('description too long')));
    assert.ok(failures.some((f) => f.includes('duplicated brand suffix')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkBuild detects bad canonicals, noindex money pages, and invalid JSON-LD', () => {
  const { dir, write } = makeFixture();
  try {
    write(
      'mcp.html',
      '<html><head><title>MCP Server</title><meta name="description" content="Local MCP server.">' +
        '<link rel="canonical" href="https://www.encodex.in/mcp/">' +
        '<meta name="robots" content="noindex">' +
        '</head><body><script type="application/ld+json">{bad json</script></body></html>',
    );
    write(
      'sitemap.xml',
      '<?xml version="1.0" encoding="UTF-8"?><urlset>' +
        '<url><loc>https://encodex.in/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod>' +
        '<xhtml:link rel="alternate" hreflang="x-default" href="https://encodex.in/"/></url>' +
        '<url><loc>https://encodex.in/download/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod>' +
        '<xhtml:link rel="alternate" hreflang="x-default" href="https://encodex.in/download/"/></url>' +
        '<url><loc>https://encodex.in/mcp/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod>' +
        '<xhtml:link rel="alternate" hreflang="x-default" href="https://encodex.in/mcp/"/></url>' +
        ['de', 'es', 'fr', 'hi', 'pt', 'zh']
          .map(
            (loc) =>
              `<url><loc>https://encodex.in/${loc}/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod>` +
              `<xhtml:link rel="alternate" hreflang="x-default" href="https://encodex.in/${loc}/"/></url>`,
          )
          .join('') +
        '</urlset>',
    );
    const { failures } = checkBuild(dir);
    assert.ok(failures.some((f) => f.includes('canonical')));
    assert.ok(failures.some((f) => f.includes('money page is noindex')));
    assert.ok(failures.some((f) => f.includes('invalid JSON-LD')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkBuild detects missing sitemap lastmod, x-default, and excluded routes', () => {
  const { dir, write } = makeFixture();
  try {
    write(
      'sitemap.xml',
      '<?xml version="1.0" encoding="UTF-8"?><urlset>' +
        '<url><loc>https://encodex.in/</loc></url>' +
        '<url><loc>https://encodex.in/de/docs/cli/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod></url>' +
        '<url><loc>https://encodex.in/404/</loc><lastmod>2026-01-01T00:00:00.000Z</lastmod></url>' +
        '</urlset>',
    );
    const { failures } = checkBuild(dir);
    assert.ok(failures.some((f) => f.includes('missing <lastmod>')));
    assert.ok(failures.some((f) => f.includes('missing x-default')));
    assert.ok(failures.some((f) => f.includes('locale doc')));
    assert.ok(failures.some((f) => f.includes('404 page should be excluded')));
    assert.ok(failures.some((f) => f.includes('missing indexable page')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkBuild detects orphan pages', () => {
  const { dir, write } = makeFixture();
  try {
    write(
      'orphan/index.html',
      '<html><head><title>Orphan</title><meta name="description" content="Nothing links here.">' +
        '<link rel="canonical" href="https://encodex.in/orphan/"></head><body><h1>Orphan</h1></body></html>',
    );
    const { failures } = checkBuild(dir);
    assert.ok(failures.some((f) => f.includes('orphan page')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkBuild detects broken hreflang reciprocity', () => {
  const { dir, write } = makeFixture();
  try {
    write(
      'index.html',
      '<html><head><title>Home</title><meta name="description" content="Home.">' +
        '<link rel="canonical" href="https://encodex.in/">' +
        '<link rel="alternate" hreflang="de" href="https://encodex.in/de/"></head>' +
        '<body><h1>Home</h1><a href="/download/">Download</a></body></html>',
    );
    const { failures } = checkBuild(dir);
    assert.ok(failures.some((f) => f.includes('not reciprocated')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkBuild detects missing or duplicate h1 and images without alt', () => {
  const { dir, write } = makeFixture();
  try {
    write(
      'features/index.html',
      '<html><head><title>Features</title><meta name="description" content="Features.">' +
        '<link rel="canonical" href="https://encodex.in/features/"></head>' +
        '<body><h1>Features</h1><h1>Features again</h1><img src="/images/a.webp"></body></html>',
    );
    const { failures } = checkBuild(dir);
    assert.ok(failures.some((f) => f.includes('exactly one <h1>')));
    assert.ok(failures.some((f) => f.includes('without alt')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('validateJsonLd accepts complete payloads', () => {
  assert.deepEqual(
    validateJsonLd({
      '@type': 'SoftwareApplication',
      name: 'EncodeX',
      url: 'https://encodex.in/',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Windows',
      offers: { '@type': 'Offer', price: '0' },
    }),
    [],
  );
  assert.deepEqual(
    validateJsonLd({
      '@type': 'Article',
      headline: 'Post',
      datePublished: '2026-01-01',
      author: { '@type': 'Person', name: 'Author' },
      image: 'https://encodex.in/images/banner.webp',
      mainEntityOfPage: { '@type': 'WebPage', '@id': 'https://encodex.in/blog/' },
    }),
    [],
  );
  assert.deepEqual(
    validateJsonLd({
      '@type': 'BreadcrumbList',
      itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: 'https://encodex.in/' }],
    }),
    [],
  );
});

test('validateJsonLd reports missing and malformed properties', () => {
  assert.ok(validateJsonLd({ '@type': 'Article', headline: 'Post' }).some((p) => p.includes('datePublished')));
  assert.ok(
    validateJsonLd({ '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: 'Q?' }] }).some((p) => p.includes('acceptedAnswer')),
  );
  assert.ok(
    validateJsonLd({ '@type': 'HowTo', name: 'Steps', step: [{ '@type': 'HowToStep', position: 1, name: 'Step' }] }).some((p) =>
      p.includes('text'),
    ),
  );
  assert.ok(
    validateJsonLd({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 2, name: 'Home' }] }).some((p) =>
      p.includes('position'),
    ),
  );
  assert.ok(validateJsonLd({ name: 'no type' }).some((p) => p.includes('@type')));
});

test('checkBuild detects broken links in llms.txt, robots.txt and feed.xml', () => {
  const { dir, write } = makeFixture();
  try {
    write('llms.txt', '# EncodeX\n\n- [Home](https://encodex.in/): home\n- [Gone](https://encodex.in/gone/): missing page\n');
    write('robots.txt', 'User-agent: *\nAllow: /\n');
    write('feed.xml', '<?xml version="1.0"?><rss><channel><item><link>https://encodex.in/missing/</link></item></channel></rss>');
    const { failures } = checkBuild(dir);
    assert.ok(failures.some((f) => f.startsWith('llms.txt:')));
    assert.ok(failures.some((f) => f.startsWith('robots.txt:')));
    assert.ok(failures.some((f) => f.startsWith('feed.xml:')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('checkBuild accepts public files that point at built pages', () => {
  const { dir, write } = makeFixture();
  try {
    write('llms.txt', '# EncodeX\n\n- [Home](https://encodex.in/): home\n- [Download](https://encodex.in/download/): install\n');
    write('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: https://encodex.in/sitemap.xml\n');
    write('feed.xml', '<?xml version="1.0"?><rss><channel><item><link>https://encodex.in/</link></item></channel></rss>');
    const { failures } = checkBuild(dir);
    assert.deepEqual(failures, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
