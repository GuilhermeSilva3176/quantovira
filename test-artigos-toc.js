#!/usr/bin/env node
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const B = require('./scripts/build-artigos.js');

const root = path.resolve(__dirname);
const artigosDir = path.join(root, 'artigos');

let ok = 0;
const t = (n, f) => { f(); ok++; console.log('ok -', n); };

function stripTags(html) {
  return B.stripHtmlToText(html);
}

function h2sInArticle(html) {
  const m = /<article class="card page prose">([\s\S]*?)<\/article>/.exec(html);
  assert.ok(m, 'article principal ausente');
  const body = m[1];
  const re = /<h2[^>]*id=["']([^"']+)["'][^>]*>([\s\S]*?)<\/h2>/gi;
  const list = [];
  let hit;
  while ((hit = re.exec(body)) !== null) {
    list.push({ id: hit[1], text: stripTags(hit[2]) });
  }
  return list;
}

function tocBlock(html) {
  const m = /<nav class="artigo-toc"[\s\S]*?<\/nav>/.exec(html);
  return m ? m[0] : '';
}

function tocLinks(html) {
  const block = tocBlock(html);
  if (!block) return [];
  const re = /<a href="#([^"]+)">([^<]*)<\/a>/g;
  const links = [];
  let hit;
  while ((hit = re.exec(block)) !== null) {
    links.push({ id: hit[1], text: hit[2] });
  }
  return links;
}

function articleInner(html) {
  const art = /<article class="card page prose">([\s\S]*?)<\/article>/.exec(html);
  assert.ok(art, 'article principal ausente');
  return art[1];
}

t('regras de exclusão do sumário', () => {
  assert.strictEqual(B.headingExcludedFromToc('Fontes'), true);
  assert.strictEqual(B.headingExcludedFromToc('Mais sobre Simulador FIRE'), true);
  assert.strictEqual(B.headingExcludedFromToc('Artigos relacionados'), true);
  assert.strictEqual(B.headingExcludedFromToc('O que o estudo mediu'), false);
});

t('slug de título com acento', () => {
  assert.strictEqual(B.slugifyHeading('A Selic do dia é juro nominal'), 'a-selic-do-dia-e-juro-nominal');
});

const slugs = fs.readdirSync(artigosDir).filter(function (n) {
  return fs.statSync(path.join(artigosDir, n)).isDirectory();
});

t('todos os artigos publicados têm âncoras e sumário coerente', () => {
  assert.ok(slugs.length >= 10, 'esperado vários artigos');
  slugs.forEach(function (slug) {
    const file = path.join(artigosDir, slug, 'index.html');
    if (!fs.existsSync(file)) return;
    const html = fs.readFileSync(file, 'utf8');
    const headings = h2sInArticle(html);
    assert.ok(headings.length >= 1, slug + ': sem h2');
    const ids = new Set();
    headings.forEach(function (h) {
      assert.ok(h.id && h.id.trim(), slug + ': h2 sem id');
      assert.ok(!ids.has(h.id), slug + ': id duplicado ' + h.id);
      ids.add(h.id);
    });

    const contentHeadings = headings.filter(function (h) {
      return !B.headingExcludedFromToc(h.text);
    });
    const links = tocLinks(html);
    const nav = tocBlock(html);

    if (contentHeadings.length < 2) {
      assert.strictEqual(nav, '', slug + ': sumário não deveria aparecer');
      return;
    }

    assert.ok(nav.includes('Nesta página'), slug);
    assert.ok(nav.includes('<details'), slug);
    assert.ok(nav.includes(' open'), slug + ': details deve vir aberto');
    assert.strictEqual(links.length, contentHeadings.length, slug + ': contagem do sumário');

    const inner = articleInner(html);
    const leadEnd = inner.indexOf('</p>', inner.indexOf('class="lead"'));
    const tocStart = inner.indexOf('class="artigo-toc"');
    const calloutStart = inner.indexOf('class="callout"');
    const firstH2 = inner.search(/<h2\b/i);
    assert.ok(tocStart > leadEnd, slug + ': sumário após o lead');
    assert.ok(tocStart < calloutStart, slug + ': sumário antes do callout');
    assert.ok(firstH2 < 0 || tocStart < firstH2, slug + ': sumário antes do primeiro h2');

    const byId = Object.create(null);
    headings.forEach(function (h) { byId[h.id] = h.text; });
    links.forEach(function (lnk) {
      assert.ok(byId[lnk.id], slug + ': link órfão #' + lnk.id);
      assert.strictEqual(lnk.text, byId[lnk.id], slug + ': texto do link não bate com o h2');
      assert.strictEqual(B.headingExcludedFromToc(lnk.text), false, slug + ': item excluído no sumário: ' + lnk.text);
    });
  });
});

console.log('\n' + ok + ' testes artigo-toc ok');