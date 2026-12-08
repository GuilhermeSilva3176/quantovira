(function () {
  var KEY = 'quantovira:salario-liquido:v1';
  var FIELDS = {
    bruto: { min: 0, max: 1e9, def: 6000 },
    dependentes: { min: 0, max: 99, def: 0 },
    outros: { min: 0, max: 1e9, def: 0 }
  };
  var P = QvToolParams.make(FIELDS);
  var regras = null;
  function el(id) { return document.getElementById(id); }
  function brl(n) {
    if (n == null || !isFinite(n)) return '—';
    return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
  function pct(a) {
    return (a * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + '%';
  }
  function load() {
    var stored = null;
    try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    var p = P.merge(stored, P.decode(location.search));
    QvMoneyInput.setInputValue(el('bruto'), p.bruto);
    QvMoneyInput.setInputValue(el('dependentes'), p.dependentes);
    QvMoneyInput.setInputValue(el('outros'), p.outros);
  }
  function read() {
    return {
      bruto: QvMoneyInput.readInput(el('bruto')),
      dependentes: QvMoneyInput.readInput(el('dependentes')),
      outrosDescontos: QvMoneyInput.readInput(el('outros'))
    };
  }
  function persist(p) {
    var enc = { bruto: p.bruto, dependentes: p.dependentes, outros: p.outrosDescontos };
    try { localStorage.setItem(KEY, JSON.stringify(enc)); } catch (e) {}
    history.replaceState(null, '', location.pathname + '?' + P.encode(enc));
  }
  function linhaInss(l) {
    return (
      '<tr><td>'
      + brl(l.de) + ' a ' + brl(l.ate)
      + '</td><td>' + pct(l.aliquota) + '</td><td>' + brl(l.base) + '</td><td>' + brl(l.contribuicao) + '</td></tr>'
    );
  }
  function textoDeducao(ir) {
    if (ir.usouDescontoSimplificado) {
      return 'Como o desconto simplificado de ' + brl(ir.descontoSimplificado) + ' é maior que as deduções legais de '
        + brl(ir.deducaoLegal) + ', a base usa o simplificado.';
    }
    return 'Deduções legais de ' + brl(ir.deducaoLegal) + ' (INSS + dependentes) são maiores que o simplificado de '
      + brl(ir.descontoSimplificado) + '.';
  }
  function textoReducao(bruto, ir) {
    var red = regras.irpf.reducaoMensal;
    if (bruto <= red.faixaZeraAte) {
      return 'Rendimento tributável ' + brl(bruto) + ' ≤ ' + brl(red.faixaZeraAte)
        + ': redução de até ' + brl(red.reducaoMaximaParaZerar) + ', aplicada ' + brl(ir.reducao) + '.';
    }
    if (bruto <= red.faixaParcialAte) {
      return 'Rendimento entre ' + brl(red.faixaZeraAte) + ' e ' + brl(red.faixaParcialAte)
        + ': redução ' + brl(red.constante) + ' − (' + (red.coeficiente * 100).toFixed(5).replace('.', ',')
        + '% × rendimento) = ' + brl(ir.reducao) + '.';
    }
    return 'Rendimento acima de ' + brl(red.faixaParcialAte) + ': sem redução da Lei nº 15.270/2025.';
  }
  function pintar(r) {
    el('kBruto').textContent = brl(r.bruto);
    el('kInss').textContent = '− ' + brl(r.inss);
    el('kIr').textContent = '− ' + brl(r.irrf.devido);
    el('kOutros').textContent = r.outrosDescontos > 0 ? '− ' + brl(r.outrosDescontos) : brl(0);
    el('kLiquido').textContent = brl(r.liquido);
    var inssHtml = '';
    r.inssMemoria.linhas.forEach(function (l) { inssHtml += linhaInss(l); });
    if (r.bruto > r.inssMemoria.teto) {
      inssHtml += '<tr><td colspan="4">Salário acima do teto ' + brl(r.inssMemoria.teto) + '; o INSS para na contribuição máxima.</td></tr>';
    }
    el('inssLinhas').innerHTML = inssHtml;
    el('inssTotal').textContent = brl(r.inss);
    var ir = r.irrf;
    el('irDeducao').textContent = textoDeducao(ir);
    el('irBase').textContent = brl(ir.base);
    el('irFaixa').textContent = pct(ir.faixaAliquota) + ' (parcela a deduzir ' + brl(ir.faixaDeducao) + ')';
    el('irTabela').textContent = brl(ir.impostoTabela);
    el('irReducao').textContent = textoReducao(r.bruto, ir);
    el('irDevido').textContent = brl(ir.devido);
  }
  function run(e) {
    if (e) e.preventDefault();
    if (!regras) return;
    var input = read();
    persist(input);
    pintar(PjClt.calcSalarioLiquidoClt(input, regras));
  }
  function copyLink() {
    var p = read();
    var enc = { bruto: p.bruto, dependentes: p.dependentes, outros: p.outrosDescontos };
    var url = location.origin + location.pathname + '?' + P.encode(enc);
    var done = function () {
      el('copyMsg').textContent = 'Link copiado!';
      setTimeout(function () { el('copyMsg').textContent = ''; }, 2500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { prompt('Copie:', url); });
    else prompt('Copie:', url);
  }
  fetch('/data/regras-2026.json')
    .then(function (r) { return r.json(); })
    .then(function (d) {
      regras = d;
      load();
      run();
    })
    .catch(function () {
      el('passos').innerHTML = '<p class="hint">Não foi possível carregar as regras de 2026.</p>';
    });
  el('f').addEventListener('submit', run);
  el('copy').addEventListener('click', copyLink);
  ['bruto', 'dependentes', 'outros'].forEach(function (id) {
    el(id).addEventListener('input', run);
  });
})();