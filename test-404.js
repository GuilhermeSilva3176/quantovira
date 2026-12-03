const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname);
let ok = 0;
const t = (n, f) => { f(); ok++; console.log('ok -', n); };

const file = path.join(root, '404.html');

t('404.html existe na raiz', () => {
  assert.ok(fs.existsSync(file), '404.html ausente');
});

t('404.html tem noindex', () => {
  const html = fs.readFileSync(file, 'utf8');
  assert.match(html, /<meta\s+name="robots"\s+content="noindex"/i);
  assert.ok(!/<link\s+rel="canonical"/i.test(html), 'canonical não deve existir na 404');
});

t('404.html sem breadcrumbs injetados', () => {
  const html = fs.readFileSync(file, 'utf8');
  assert.ok(!html.includes('qv:breadcrumb'), 'sem marcadores de breadcrumb');
});

t('href e src internos só absolutos', () => {
  const html = fs.readFileSync(file, 'utf8');
  const re = /\s(?:href|src)=["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const v = m[1];
    if (/^(https?:|mailto:|#)/i.test(v)) continue;
    assert.ok(v.startsWith('/'), 'URL relativa ou inválida: ' + v);
    assert.ok(!v.startsWith('//'), 'protocol-relative: ' + v);
  }
});

t('404.html fora do sitemap.xml', () => {
  const mapa = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.ok(!mapa.includes('404.html'));
  assert.ok(!mapa.includes('/404/'));
});

console.log('\n' + ok + ' testes passaram');