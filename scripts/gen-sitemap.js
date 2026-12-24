#!/usr/bin/env node
/* Gera sitemap.xml com <lastmod> real (git nas fontes; conferidoEm nas calculadoras anuais). */
const fs = require('fs');
const path = require('path');
const S = require('./site-shell.js');
const B = require('./build-artigos.js');
const lastmod = require('./lastmod-lib.js');
const vigencia = require('./regras-vigencia.js');

const SITE = S.SITE;

function escrever(arquivo, conteudo) {
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  const atual = fs.existsSync(arquivo) ? fs.readFileSync(arquivo, 'utf8') : null;
  if (atual !== conteudo) fs.writeFileSync(arquivo, conteudo);
}

function buildSitemapXml(root) {
  const sitemapPath = path.join(root, 'sitemap.xml');
  const prevXml = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';
  const fallbacks = prevXml ? lastmod.parseSitemapLastmods(prevXml) : {};
  let conferidoEm = null;
  try {
    conferidoEm = vigencia.loadVigenciaMeta(root).conferidoEm;
  } catch (e) {
    /* ok em ambiente mínimo de teste */
  }

  const artigos = B.lerArtigos(root).publicados;
  const linhas = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];

  B.PAGINAS_FIXAS.forEach(function (p) {
    const lm = lastmod.lastmodForUrl(root, p, { fallbacks: fallbacks, conferidoEm: conferidoEm });
    let row = '  <url><loc>' + SITE + p + '</loc>';
    if (lm) row += '<lastmod>' + lm + '</lastmod>';
    row += '</url>';
    linhas.push(row);
  });

  artigos.slice().sort(function (a, b) { return a.slug < b.slug ? -1 : 1; }).forEach(function (a) {
    const p = '/artigos/' + a.slug + '/';
    const lm = lastmod.lastmodForUrl(root, p, {
      fallbacks: fallbacks,
      articleUpdated: a.updated || a.date
    });
    let row = '  <url><loc>' + SITE + p + '</loc>';
    if (lm) row += '<lastmod>' + lm + '</lastmod>';
    row += '</url>';
    linhas.push(row);
  });

  linhas.push('</urlset>', '');
  return linhas.join('\n');
}

function writeSitemap(root) {
  const xml = buildSitemapXml(root);
  escrever(path.join(root, 'sitemap.xml'), xml);
  return xml;
}

if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  writeSitemap(root);
  console.log('ok sitemap.xml');
}

module.exports = { buildSitemapXml: buildSitemapXml, writeSitemap: writeSitemap };