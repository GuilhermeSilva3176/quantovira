const assert = require('assert');
const fs = require('fs');
const path = require('path');
const regras = require('./data/regras-2026.json');
const P = require('./assets/pjclt.js');

const root = path.resolve(__dirname);
let ok = 0;
const t = (n, f) => { f(); ok++; console.log('ok -', n); };

function calc(bruto, dep, outros) {
  return P.calcSalarioLiquidoClt(
    { bruto: bruto, dependentes: dep, outrosDescontos: outros || 0 },
    regras
  );
}

/* Valores conferidos na tabela INSS 2026 e tabela/redução IRRF em regras-2026.json */
t('salário mínimo 2026 (R$ 1.621), 0 dependentes', () => {
  const r = calc(1621, 0);
  assert.strictEqual(r.inss, 121.58);
  assert.strictEqual(r.irrf.devido, 0);
  assert.strictEqual(r.liquido, 1499.42);
});

t('R$ 3.000 bruto, 0 dependentes', () => {
  const r = calc(3000, 0);
  assert.strictEqual(r.inss, 248.6);
  assert.strictEqual(r.irrf.devido, 0);
  assert.strictEqual(r.liquido, 2751.4);
});

t('R$ 5.000: IRRF zero com redução 2026', () => {
  const r = calc(5000, 0);
  assert.strictEqual(r.inss, 501.51);
  assert.strictEqual(r.irrf.impostoTabela, 312.89);
  assert.strictEqual(r.irrf.reducao, 312.89);
  assert.strictEqual(r.irrf.devido, 0);
  assert.strictEqual(r.liquido, 4498.49);
});

t('R$ 6.000: faixa parcial da redução', () => {
  const r = calc(6000, 0);
  assert.strictEqual(r.inss, 641.51);
  assert.strictEqual(r.irrf.impostoTabela, 564.85);
  assert.strictEqual(r.irrf.reducao, 179.75);
  assert.strictEqual(r.irrf.devido, 385.1);
  assert.strictEqual(r.liquido, 4973.39);
});

t('R$ 6.000 com 1 dependente', () => {
  const r = calc(6000, 1);
  assert.strictEqual(r.deducaoLegal, 831.1);
  assert.strictEqual(r.irrf.devido, 332.97);
  assert.strictEqual(r.liquido, 5025.52);
});

t('R$ 6.000 com 2 dependentes', () => {
  const r = calc(6000, 2);
  assert.strictEqual(r.deducaoLegal, 1020.69);
  assert.strictEqual(r.irrf.devido, 280.83);
  assert.strictEqual(r.liquido, 5077.66);
});

t('R$ 10.000', () => {
  const r = calc(10000, 0);
  assert.strictEqual(r.inss, 988.09);
  assert.strictEqual(r.irrf.devido, 1569.55);
  assert.strictEqual(r.liquido, 7442.36);
});

t('acima do teto INSS (R$ 20.000)', () => {
  const r = calc(20000, 0);
  assert.strictEqual(r.inss, 988.09);
  assert.strictEqual(r.irrf.devido, 4319.55);
  assert.strictEqual(r.liquido, 14692.36);
});

t('outros descontos depois dos tributos', () => {
  const r = calc(5000, 0, 200);
  assert.strictEqual(r.irrf.devido, 0);
  assert.strictEqual(r.liquido, 4298.49);
});

t('página HTML: SEO, máscara e links', () => {
  const html = fs.readFileSync(path.join(root, 'salario-liquido', 'index.html'), 'utf8');
  assert.ok(!html.includes('noindex'), 'sem noindex');
  assert.ok(html.includes('rel="canonical" href="https://quantovira.com.br/salario-liquido/"'));
  assert.ok(/Salário líquido 2026/i.test(html));
  assert.ok(html.includes('data-qv-kind="money"') && html.includes('id="bruto"'));
  assert.ok(html.includes('id="dependentes"') && html.includes('inputmode="numeric"'));
  assert.ok(html.includes('href="/pj-vs-clt/"'));
  assert.ok(html.includes('href="/artigos/isencao-ir-5-mil-2026-clt-pro-labore/"'));
  assert.ok(html.includes('Equipe Quanto Vira'));
});

console.log('\n' + ok + ' testes salário líquido ok');