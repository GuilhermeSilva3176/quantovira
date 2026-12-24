/* Metadados de vigência anual — fonte única: data/regras-2026.json */
const fs = require('fs');
const path = require('path');

const ANNUAL_PAGE_FILES = [
  'pj-vs-clt/index.html',
  'salario-liquido/index.html',
  'ir-investimentos/index.html',
  'poupanca/index.html',
  'renda-fixa/index.html'
];

const ANNUAL_PATHS = ANNUAL_PAGE_FILES.map(function (f) {
  return '/' + f.replace(/\/index\.html$/, '/') ;
});

function isoValida(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function loadVigenciaMeta(root) {
  const file = path.join(root || path.resolve(__dirname, '..'), 'data/regras-2026.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const conferidoEm = data.conferidoEm;
  if (!isoValida(conferidoEm)) {
    throw new Error('conferidoEm inválido ou ausente em data/regras-2026.json (use ISO YYYY-MM-DD)');
  }
  const vigencia = data.vigencia != null ? data.vigencia : data.ano;
  if (vigencia == null) throw new Error('ano (vigência) ausente em data/regras-2026.json');
  return { conferidoEm: conferidoEm, vigencia: vigencia };
}

function conferidoEmPtBr(iso) {
  const p = String(iso).slice(0, 10).split('-');
  return p[2] + '/' + p[1] + '/' + p[0];
}

function vigenciaBadgeText(meta) {
  return 'Regras válidas em ' + meta.vigencia + ' · conferido em ' + conferidoEmPtBr(meta.conferidoEm);
}

function vigenciaBadgeHtml(meta) {
  return '<p class="vigencia-badge" role="note">' + vigenciaBadgeText(meta) + '</p>';
}

function patchVigenciaBadge(html, badgeHtml) {
  const inner = '\n<!-- qv:vigencia-start -->\n' + badgeHtml + '\n<!-- qv:vigencia-end -->\n';
  const re = /<!-- qv:vigencia-start -->[\s\S]*?<!-- qv:vigencia-end -->\n?/;
  if (re.test(html)) return html.replace(re, inner.trimEnd() + '\n');
  return html.replace(/(<p class="lead">[\s\S]*?<\/p>)/, '$1' + inner);
}

module.exports = {
  ANNUAL_PAGE_FILES: ANNUAL_PAGE_FILES,
  ANNUAL_PATHS: ANNUAL_PATHS,
  isoValida: isoValida,
  loadVigenciaMeta: loadVigenciaMeta,
  conferidoEmPtBr: conferidoEmPtBr,
  vigenciaBadgeText: vigenciaBadgeText,
  vigenciaBadgeHtml: vigenciaBadgeHtml,
  patchVigenciaBadge: patchVigenciaBadge
};