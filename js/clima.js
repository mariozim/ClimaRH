/* ==========================================================
   climaRH · clima.js
   Aba Clima. Funcionário: avalia o clima da empresa com uma barra
   (tenso, moderado, tranquilo), sem se identificar, para um dia, a semana
   ou o mês. Gestor: vê o resultado do conjunto em gráficos.
   ========================================================== */
(function () {
  'use strict';

  const { $, esc, toast } = CRH;
  const S = () => CRH.estado;
  const MINIMO = 5;   // com menos avaliações que isso, o gestor não vê resultado
  const NIVEIS = ['tenso', 'moderado', 'tranquilo'];

  /* ======================================================
     FUNCIONÁRIO · avaliação anônima
     ====================================================== */
  const PERIODOS = { dia: 'Um dia', semana: 'Semana', mes: 'Mês' };

  function htmlFormulario() {
    const hoje = CRH.isoHoje();
    const periodos = Object.keys(PERIODOS).map(p =>
      `<input type="radio" name="clima-periodo" id="per-${p}" value="${p}"${p === 'semana' ? ' checked' : ''}><label for="per-${p}">${PERIODOS[p]}</label>`).join('');
    return `<form id="clima-form" class="card pilha" novalidate>
      <fieldset class="campo"><legend>Qual período você quer avaliar?</legend><div class="seg">${periodos}</div></fieldset>
      <div class="campo" id="clima-dia" hidden>
        <label for="clima-data">Qual dia?</label>
        <input type="date" id="clima-data" value="${hoje}" max="${hoje}" min="${CRH.isoDiasAtras(60)}">
      </div>
      <p class="small" id="clima-ref"></p>
      <div class="campo">
        <label for="clima-barra">Como você avalia o clima da empresa?</label>
        <input type="range" id="clima-barra" min="0" max="100" step="1" value="50">
        <div class="clima-rotulos" aria-hidden="true"><span>Tenso</span><span>Moderado</span><span>Tranquilo</span></div>
      </div>
      <div class="clima-leitura" id="clima-leitura" aria-live="polite"></div>
      <button type="submit" class="btn btn-primario btn-bloco">Enviar avaliação anônima</button>
    </form>`;
  }

  function htmlEnviado() {
    const u = CRH.ui.climaUltimo;
    return `<div class="card pilha" id="clima-feito" tabindex="-1">
      <h2>Avaliação enviada</h2>
      <div>${CRH.pillNivel(u.nivel)}</div>
      <p class="lead">Obrigado. Sua avaliação entra no total da equipe e a gestão não vê quem enviou.</p>
      <div class="btns"><button class="btn btn-neutro btn-sm" data-action="clima-outro">Avaliar outro período</button></div></div>`;
  }

  function renderClimaFunc() {
    $('#pane-clima').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Clima</h1><p class="lead">Como está o clima na empresa? Sua avaliação é anônima: nenhum nome é pedido nem guardado.</p></div>
      ${CRH.ui.climaEnviado ? htmlEnviado() : htmlFormulario()}
      <p class="small">A gestão vê só o resultado do conjunto, e apenas quando há avaliações suficientes para não expor ninguém.</p></div>`;
    if (!CRH.ui.climaEnviado) atualizarFormulario();
  }

  function periodoMarcado() {
    const marcado = document.querySelector('input[name="clima-periodo"]:checked');
    return marcado ? marcado.value : 'semana';
  }
  function atualizarFormulario() {
    const periodo = periodoMarcado(), barra = $('#clima-barra');
    const nivel = CRH.nivelDe(+barra.value), info = CRH.NIVEIS[nivel];
    $('#clima-dia').hidden = periodo !== 'dia';
    $('#clima-ref').textContent = periodo === 'semana' ? 'Semana de ' + CRH.periodoAtual()
      : periodo === 'mes' ? 'Mês de ' + CRH.MESES[new Date().getMonth()] + ' de ' + new Date().getFullYear() : '';
    $('#clima-ref').hidden = periodo === 'dia';
    barra.setAttribute('aria-valuetext', info.rotulo);
    $('#clima-leitura').innerHTML = CRH.pillNivel(nivel) + '<p class="lead">' + info.texto + '</p>';
  }

  document.addEventListener('change', e => { if (e.target.name === 'clima-periodo') atualizarFormulario(); });
  document.addEventListener('input', e => { if (e.target.id === 'clima-barra') atualizarFormulario(); });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'clima-form') return;
    e.preventDefault();
    const periodo = periodoMarcado(), valor = +$('#clima-barra').value, nivel = CRH.nivelDe(valor);
    const ref = periodo === 'dia' ? ($('#clima-data').value || CRH.isoHoje())
      : periodo === 'semana' ? CRH.diaAtualIso(0) : CRH.mesAtualRef();
    S().clima.push({ periodo, ref, nivel, valor });      // sem nome, sem identificação
    CRH.ui.climaEnviado = true;
    CRH.ui.climaUltimo = { nivel };
    renderClimaFunc();
    CRH.atualizarAbas();
    const feito = $('#clima-feito');
    if (feito) feito.focus();
    toast('Avaliação enviada. Ela é anônima.');
  });

  /* ======================================================
     GESTOR · gráficos do clima
     ====================================================== */
  const pct = (res, k) => (res.n ? Math.round(res[k] / res.n * 100) : 0);

  /* barra de 100% dividida entre tenso, moderado e tranquilo */
  function distribuicao(res) {
    const texto = NIVEIS.map(k => CRH.NIVEIS[k].rotulo + ' ' + pct(res, k) + '%').join(', ');
    return `<div class="dist" role="img" aria-label="${texto}">${NIVEIS.map(k => `<i class="c-${k}" style="flex:${res[k]} 1 0"></i>`).join('')}</div>` +
      `<div class="dist-leg">${NIVEIS.map(k => `<span><i class="pt c-${k}"></i>${CRH.NIVEIS[k].rotulo} ${pct(res, k)}%</span>`).join('')}</div>`;
  }

  /* barra com uma marca na média */
  function medidor(res) {
    const marca = Math.min(96, Math.max(4, Math.round(res.media)));
    return `<div class="medidor" role="img" aria-label="Clima médio: ${CRH.NIVEIS[CRH.nivelDe(res.media)].rotulo}"><i class="medidor-marca" style="left:${marca}%"></i></div>` +
      '<div class="clima-rotulos" aria-hidden="true"><span>Tenso</span><span>Moderado</span><span>Tranquilo</span></div>';
  }

  const semanaAtual = () => S().clima.filter(CRH.naSemanaAtual);

  /* cartão usado também na Home do gestor */
  CRH.blocoClimaResumo = () => {
    const res = CRH.resumoClima(semanaAtual()), ok = res.n >= MINIMO;
    return `<section class="card pilha" aria-labelledby="clima-resumo">
      <div class="linha-sb"><h2 id="clima-resumo">Clima da semana</h2>${ok ? CRH.pillNivel(CRH.nivelDe(res.media)) : CRH.pill('Poucas avaliações', 'mudo')}</div>
      ${ok ? medidor(res) : ''}
      <p class="small">${res.n} ${res.n === 1 ? 'avaliação anônima' : 'avaliações anônimas'} nesta semana.${ok ? '' : ' O mínimo para mostrar é ' + MINIMO + '.'}</p>
      <div class="btns"><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="clima">Ver clima</button></div></section>`;
  };

  function colunasPorDia() {
    const dias = CRH.DIAS_CURTOS.map((nome, i) => {
      const res = CRH.resumoClima(S().clima.filter(r => r.periodo === 'dia' && r.ref === CRH.diaAtualIso(i)));
      return { nome, res };
    });
    const max = Math.max(1, ...dias.map(d => d.res.n));
    return '<div class="colunas">' + dias.map(d => {
      const altura = Math.round(d.res.n / max * 100);
      const partes = ['tranquilo', 'moderado', 'tenso'].filter(k => d.res[k]).map(k => `<span class="c-${k}" style="flex-grow:${d.res[k]}" title="${CRH.NIVEIS[k].rotulo}: ${d.res[k]}"></span>`).join('');
      return `<div class="coluna"><b>${d.res.n || '–'}</b><div class="coluna-trilho"><div class="pilha-col" style="height:${altura}%">${partes}</div></div><span>${d.nome}</span></div>`;
    }).join('') + '</div>';
  }

  function linhaPeriodo(titulo, lista) {
    const res = CRH.resumoClima(lista), ok = res.n >= MINIMO;
    return `<div class="pilha-s"><div class="linha-sb"><b>${titulo}</b><span class="small">${res.n} ${res.n === 1 ? 'avaliação' : 'avaliações'}</span></div>` +
      (ok ? distribuicao(res) : `<p class="small">Poucas avaliações para mostrar. O mínimo é ${MINIMO}.</p>`) + '</div>';
  }

  function renderClimaGestor() {
    const s = S(), semana = semanaAtual(), res = CRH.resumoClima(semana), ok = res.n >= MINIMO;
    const nivel = CRH.nivelDe(res.media);
    $('#pane-clima').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Clima da empresa</h1><p class="lead">Avaliações anônimas da equipe, de ${CRH.periodoAtual()}. Você vê só o resultado do conjunto.</p></div>

      <section class="card pilha" aria-labelledby="c1">
        <div class="linha-sb"><h2 id="c1">Como está a semana</h2>${ok ? CRH.pillNivel(nivel) : CRH.pill('Poucas avaliações', 'mudo')}</div>
        ${ok ? medidor(res) + `<p class="lead">${CRH.NIVEIS[nivel].texto}</p>${distribuicao(res)}` : `<p class="small">Poucas avaliações para mostrar com segurança. O mínimo é ${MINIMO}.</p>`}
        <p class="small">${res.n} ${res.n === 1 ? 'avaliação' : 'avaliações'} nesta semana.</p>
      </section>

      <section class="card pilha" aria-labelledby="c2">
        <h2 id="c2">Dia a dia na semana</h2>
        ${colunasPorDia()}
        <div class="dist-leg">${['tranquilo', 'moderado', 'tenso'].map(k => `<span><i class="pt c-${k}"></i>${CRH.NIVEIS[k].rotulo}</span>`).join('')}</div>
        <p class="small">Cada coluna mostra as avaliações feitas para aquele dia. O número em cima é o total.</p>
      </section>

      <section class="card pilha" aria-labelledby="c3">
        <h2 id="c3">Por período avaliado</h2>
        ${linhaPeriodo('Dias da semana', s.clima.filter(r => r.periodo === 'dia' && r.ref >= CRH.diaAtualIso(0) && r.ref <= CRH.diaAtualIso(6)))}
        ${linhaPeriodo('Semana inteira', s.clima.filter(r => r.periodo === 'semana' && r.ref === CRH.diaAtualIso(0)))}
        ${linhaPeriodo('Mês inteiro', s.clima.filter(r => r.periodo === 'mes' && r.ref === CRH.mesAtualRef()))}
      </section>
      <p class="small">Dados de exemplo mais as avaliações enviadas na aba do funcionário. Ninguém é identificado.</p></div>`;
  }

  Object.assign(CRH.acoes, {
    'clima-outro': () => { CRH.ui.climaEnviado = false; renderClimaFunc(); CRH.atualizarAbas(); }
  });

  CRH.renderizadores.func.clima = renderClimaFunc;
  CRH.renderizadores.gestor.clima = renderClimaGestor;
})();
