const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vigencia = require('./scripts/regras-vigencia.js');
const genSitemap = require('./scripts/gen-sitemap.js');

const root = path.resolve(__dirname);

let ok = 0;
const t = (n, f) => { f(); ok++; console.log('ok -', n); };

const meta = vigencia.loadVigenciaMeta(root);
const badgeText = vigencia.vigenciaBadgeText(meta);

t('conferidoEm e vigência (ano) em regras-2026.json', () => {
  assert.strictEqual(meta.conferidoEm, '2026-12-14');
  assert.strictEqual(meta.vigencia, 2026);
});

t('badge de vigência nas 5 calculadoras anuais', () => {
  vigencia.ANNUAL_PAGE_FILES.forEach(function (rel) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.ok(html.includes('class="vigencia-badge"'), rel);
    assert.ok(html.includes(badgeText), rel + ' texto do badge');
    assert.ok(html.includes('<!-- qv:vigencia-start -->'), rel);
  });
});

t('dateModified no JSON-LD das 5 calculadoras', () => {
  vigencia.ANNUAL_PAGE_FILES.forEach(function (rel) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    const blocks = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || [];
    let found = null;
    blocks.forEach(function (block) {
      const inner = block.replace(/<script type="application\/ld\+json">|<\/script>/g, '');
      const obj = JSON.parse(inner);
      if (obj['@type'] === 'WebApplication') found = obj;
    });
    assert.ok(found, rel + ' WebApplication ld+json');
    assert.strictEqual(found.dateModified, meta.conferidoEm, rel);
  });
});

t('sitemap com lastmod YYYY-MM-DD em todas as URLs', () => {
  const xml = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const re = /<url>\s*<loc>[^<]+<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>\s*<\/url>/g;
  const dates = [];
  let m;
  let count = 0;
  while ((m = re.exec(xml))) {
    count++;
    dates.push(m[1]);
    const parts = m[1].split('-');
    const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    assert.strictEqual(dt.getUTCFullYear(), Number(parts[0]));
  }
  const locCount = (xml.match(/<loc>/g) || []).length;
  assert.strictEqual(count, locCount, 'cada URL precisa de lastmod');
  const unique = new Set(dates);
  assert.ok(unique.size > 1, 'lastmod não deve ser idêntico em todas as URLs');
});

t('404.html fora do sitemap', () => {
  const xml = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.ok(!xml.includes('404.html'));
});

t('gerar sitemap duas vezes não altera o arquivo', () => {
  const antes = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  genSitemap.writeSitemap(root);
  const depois = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.strictEqual(depois, antes);
});

console.log(ok + ' testes passaram');