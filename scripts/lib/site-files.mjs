/**
 * @fileoverview Static file helpers shared by the site audit scripts.
 *
 * The audit scripts serve the built site over a loopback HTTP server. Mapping
 * the URL space to files with an explicit table (instead of joining the
 * request path onto the output directory) keeps the served files limited to
 * what the build actually produced.
 */

import fs from 'fs';
import http from 'http';
import path from 'path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
};

/**
 * Lists every file in the build output.
 * @param {string} dir - Directory to walk.
 * @returns {string[]} Absolute file paths.
 */
export function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/**
 * Builds the URL-to-file table for a build output directory.
 * @param {string} distDir - Build output directory.
 * @returns {Map<string, string>} Request path to absolute file path.
 */
export function buildSiteFileMap(distDir) {
  const map = new Map();
  for (const file of walk(distDir)) {
    const rel = path.relative(distDir, file).replace(/\\/g, '/');
    if (rel === 'index.html') {
      map.set('/', file);
      map.set('/index.html', file);
      continue;
    }
    if (rel.endsWith('/index.html')) {
      const dir = `/${rel.slice(0, -'index.html'.length)}`;
      map.set(dir, file);
      map.set(`${dir}index.html`, file);
      map.set(dir.slice(0, -1), file);
      continue;
    }
    map.set(`/${rel}`, file);
    if (rel.endsWith('.html')) map.set(`/${rel.slice(0, -'.html'.length)}`, file);
  }
  return map;
}

/**
 * Normalizes a request path into the lookup key used by the file table.
 * @param {string} urlPath - Raw request URL.
 * @returns {string} Normalized path.
 */
export function normalizeSitePath(urlPath) {
  const withoutQuery = urlPath.split('?')[0].split('#')[0];
  let decoded = withoutQuery;
  try {
    decoded = decodeURIComponent(withoutQuery);
  } catch {
    return withoutQuery;
  }
  if (!decoded.startsWith('/')) decoded = `/${decoded}`;
  return decoded;
}

/**
 * Looks a request path up in the file table.
 * @param {Map<string, string>} fileMap - Table built by {@link buildSiteFileMap}.
 * @param {string} urlPath - Raw request URL.
 * @returns {string | null} Absolute file path or null when unknown.
 */
export function resolveSitePath(fileMap, urlPath) {
  const normalized = normalizeSitePath(urlPath);
  const withoutSlash = normalized.length > 1 && normalized.endsWith('/') ? normalized.slice(0, -1) : normalized;
  return fileMap.get(normalized) ?? fileMap.get(withoutSlash) ?? fileMap.get(`${withoutSlash}/index.html`) ?? null;
}

/**
 * Starts a loopback HTTP server for the built site.
 * @param {object} options - Server options.
 * @param {string} options.distDir - Build output directory.
 * @param {Map<string, string>} options.fileMap - Table built by {@link buildSiteFileMap}.
 * @returns {Promise<{ server: import('node:http').Server, port: number }>} The running server.
 */
export function startStaticServer({ distDir, fileMap }) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const file = resolveSitePath(fileMap, req.url || '/');
      if (!file) {
        const notFound = path.join(distDir, '404.html');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        if (fs.existsSync(notFound)) fs.createReadStream(notFound).pipe(res);
        else res.end('<html><head><title>404</title></head><body>Not found</body></html>');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}
