/* lastmod do sitemap: git na fonte da página, sem depender do próprio sitemap.xml */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const vigencia = require('./regras-vigencia.js');

const EXTRA_SOURCES = {
  '/pj-vs-clt/': ['data/regras-2026.json', 'assets/pjclt.js'],
  '/salario-liquido/': ['data/regras-2026.json'],
  '/ir-investimentos/': ['data/regras-ir-2026.json', 'assets/ir.js'],
  '/poupanca/': ['data/taxas-2026.json'],
  '/renda-fixa/': ['data/taxas-2026.json']
};

function maxIso(a, b) {
  if (!a) return b || null;
  if (!b) return a;
  return a > b ? a : b;
}

function gitAvailable(root) {
  try {
    execFileSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: root, stdio: 'pipe' });
    return true;
  } catch (e) {
    return false;
  }
}

function gitLastmod(root, relFiles) {
  const existing = relFiles.filter(function (f) {
    return fs.existsSync(path.join(root, f));
  });
  if (!existing.length) return null;
  if (!gitAvailable(root)) return null;
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...existing], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null;
  } catch (e) {
    return null;
  }
}

function parseSitemapLastmods(xml) {
  const map = Object.create(null);
  const re = /<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]+)<\/lastmod>)?\s*<\/url>/g;
  let m;
  while ((m = re.exec(xml))) {
    let p = m[1].replace(/^https:\/\/quantovira\.com\.br/, '') || '/';
    if (!p.endsWith('/')) p += '/';
    map[p] = m[2] ? m[2].slice(0, 10) : null;
  }
  return map;
}

function sourcesForPath(pathUrl) {
  const sitePath = pathUrl.endsWith('/') ? pathUrl : pathUrl + '/';
  if (sitePath === '/') return ['index.html'];
  if (sitePath === '/artigos/') return ['content/artigos'];
  const m = /^\/artigos\/([^/]+)\/$/.exec(sitePath);
  if (m) return ['content/artigos/' + m[1] + '.md'];
  const dir = sitePath.slice(1, -1);
  const files = [dir + '/index.html'];
  const app = dir + '/app.js';
  files.push(app);
  const extra = EXTRA_SOURCES[sitePath];
  if (extra) extra.forEach(function (f) { files.push(f); });
  return files;
}

function lastmodForUrl(root, pathUrl, opts) {
  opts = opts || {};
  const fallbacks = opts.fallbacks || {};
  const files = sourcesForPath(pathUrl);
  let lm = gitLastmod(root, files);
  if (!lm && opts.articleUpdated) lm = opts.articleUpdated.slice(0, 10);
  if (!lm && fallbacks[pathUrl]) lm = fallbacks[pathUrl];
  if (vigencia.ANNUAL_PATHS.indexOf(pathUrl) >= 0 && opts.conferidoEm) {
    lm = maxIso(lm, opts.conferidoEm);
  }
  return lm;
}

module.exports = {
  EXTRA_SOURCES: EXTRA_SOURCES,
  gitLastmod: gitLastmod,
  gitAvailable: gitAvailable,
  parseSitemapLastmods: parseSitemapLastmods,
  sourcesForPath: sourcesForPath,
  lastmodForUrl: lastmodForUrl,
  maxIso: maxIso
};