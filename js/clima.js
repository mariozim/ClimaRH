/* ==========================================================
   climaRH · clima.js
   Aba Clima.
   Funcionário: avalia o clima da empresa com uma barra (tenso, moderado,
   tranquilo), sem se identificar, para um dia, a semana ou o mês. A avaliação
   é obrigatória. Se quiser, envia um relato junto (relato só vai com avaliação).
   Cada dia avaliado vale +1% de desconto nos psicólogos, até 5%.
   Gestor: vê o resultado do conjunto em gráficos.
   ========================================================== */
(function () {
  'use strict';

  const { $, esc, toast } = CRH;
  const S = () => CRH.estado;
  const MINIMO = 5;   // com menos avaliações que isso, o gestor não vê resultado
  const NIVEIS = ['tenso', 'moderado', 'tranquilo'];

  /* ======================================================
     FUNCIONÁRIO · avaliação anônima + relato opcional
     ====================================================== */
  const PERIODOS = { dia: 'Um dia', semana: 'Semana', mes: 'Mês' };
  let escolheu = false;   // a pessoa já mexeu na barra? (a avaliação é obrigatória)

  function htmlRecompensa() {
    const b = CRH.bonusParticipacao(), max = CRH.BONUS_MAX;
    const passos = Array.from({ length: max }, (_, i) => `<i class="passo${i < b ? ' on' : ''}"></i>`).join('');
    return `<section class="pilha-s desconto-atual" aria-labelledby="rec-t">
      <div class="linha-sb"><h3 id="rec-t">Seu desconto atual</h3>${CRH.pill(b + '% de ' + max + '%', 'mudo')}</div>
      <div class="passos" role="img" aria-label="${b} de ${max} etapas">${passos}</div></section>`;
  }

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
        <label for="clima-barra">Como você avalia o clima da empresa? (obrigatório)</label>
        <input type="range" id="clima-barra" class="sem-escolha" min="0" max="100" step="1" value="50">
        <div class="clima-rotulos" aria-hidden="true"><span>Tenso</span><span>Moderado</span><span>Tranquilo</span></div>
      </div>
      <div class="clima-leitura" id="clima-leitura" aria-live="polite"></div>

      <fieldset class="campo bloco-relato">
        <legend>Quer contar mais? Envie um relato (opcional)</legend>
        <p class="small">Para enviar um relato, a avaliação do clima acima é obrigatória. Se quiser enviar só a avaliação, deixe o relato em branco.</p>
        <label for="clima-cat" class="small">Sobre o que é?</label>
        <select id="clima-cat">${CRH.CATEGORIAS.map(c => `<option>${c}</option>`).join('')}</select>
        <label for="clima-relato" class="small">O que está acontecendo?</label>
        <textarea id="clima-relato" maxlength="600" placeholder="Escreva do seu jeito. É anônimo."></textarea>
        <div class="contador"><span id="clima-conta">0</span>/600</div>
      </fieldset>

      <p class="erro" id="clima-erro" role="alert" hidden></p>
      <button type="submit" class="btn btn-primario btn-bloco" id="clima-enviar">Enviar avaliação anônima</button>
    </form>`;
  }

  function htmlEnviado() {
    const u = CRH.ui.climaUltimo;
    return `<div class="card pilha" id="clima-feito" tabindex="-1">
      <h2>Avaliação enviada</h2>
      <div>${CRH.pillNivel(u.nivel)}</div>
      <p class="lead">Obrigado. Sua avaliação entra no total da equipe e a gestão não vê quem enviou.</p>
      ${u.relato ? '<p class="lead">Seu relato foi enviado junto, sem nome. Se a gestão responder, a resposta aparece na aba Sugestões, em Respostas.</p>' : ''}
      <p class="lead">Seu desconto por participar agora é de <b>${CRH.bonusParticipacao()}%</b> (máximo ${CRH.BONUS_MAX}%).</p>
      <div class="btns"><button class="btn btn-neutro btn-sm" data-action="clima-outro">Avaliar outro período</button></div></div>`;
  }

  function renderClimaFunc() {
    escolheu = false;
    $('#pane-clima').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Clima</h1><p class="lead">Como está o clima na empresa? Sua avaliação é anônima: nenhum nome é pedido nem guardado.</p></div>
      ${htmlRecompensa()}
      ${CRH.ui.climaEnviado ? htmlEnviado() : htmlFormulario()}
      <p class="small">O desconto é cumulativo: cada dia avaliado nos últimos 30 dias soma 1% de desconto nos atendimentos psicológicos, até o máximo de ${CRH.BONUS_MAX}%. Guardamos apenas a participação, nunca suas respostas.</p></div>`;
    if (!CRH.ui.climaEnviado) atualizarFormulario();
  }

  function periodoMarcado() {
    const marcado = document.querySelector('input[name="clima-periodo"]:checked');
    return marcado ? marcado.value : 'semana';
  }
  function atualizarFormulario() {
    const periodo = periodoMarcado(), barra = $('#clima-barra');
    $('#clima-dia').hidden = periodo !== 'dia';
    $('#clima-ref').textContent = periodo === 'semana' ? 'Semana de ' + CRH.periodoAtual()
      : periodo === 'mes' ? 'Mês de ' + CRH.MESES[new Date().getMonth()] + ' de ' + new Date().getFullYear() : '';
    $('#clima-ref').hidden = periodo === 'dia';
    barra.classList.toggle('sem-escolha', !escolheu);
    if (escolheu) {
      const nivel = CRH.nivelDe(+barra.value);
      barra.setAttribute('aria-valuetext', CRH.NIVEIS[nivel].rotulo);
      $('#clima-leitura').innerHTML = CRH.pillNivel(nivel) + '<p class="lead">' + CRH.NIVEIS[nivel].texto + '</p>';
    } else {
      barra.setAttribute('aria-valuetext', 'Nenhuma opção escolhida');
      $('#clima-leitura').innerHTML = '<p class="lead">Deslize a barra para escolher. A avaliação do clima é obrigatória.</p>';
    }
    const temRelato = $('#clima-relato').value.trim().length > 0;
    $('#clima-enviar').textContent = temRelato ? 'Enviar avaliação e relato' : 'Enviar avaliação anônima';
  }

  document.addEventListener('change', e => { if (e.target.name === 'clima-periodo') atualizarFormulario(); });
  document.addEventListener('input', e => {
    if (e.target.id === 'clima-barra') { escolheu = true; $('#clima-erro').hidden = true; atualizarFormulario(); }
    if (e.target.id === 'clima-relato') { $('#clima-conta').textContent = e.target.value.length; atualizarFormulario(); }
  });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'clima-form') return;
    e.preventDefault();
    const s = S(), erro = $('#clima-erro'), relato = $('#clima-relato').value.trim();
    const falha = (msg, campo) => { erro.textContent = msg; erro.hidden = false; if (campo) campo.focus(); };
    if (!escolheu) { falha('Escolha o clima na barra antes de enviar. A avaliação é obrigatória, com ou sem relato.', $('#clima-barra')); return; }
    if (relato && relato.length < 10) { falha('Escreva pelo menos uma frase no relato, com 10 letras ou mais, ou deixe em branco.', $('#clima-relato')); return; }

    const periodo = periodoMarcado(), valor = +$('#clima-barra').value, nivel = CRH.nivelDe(valor);
    const ref = periodo === 'dia' ? ($('#clima-data').value || CRH.isoHoje())
      : periodo === 'semana' ? CRH.diaAtualIso(0) : CRH.mesAtualRef();
    s.clima.push({ periodo, ref, nivel, valor });                       // sem nome, sem identificação
    if (relato) {
      s.mensagens.unshift({ id: ++s.seqMsg, tipo: 'relato', cat: $('#clima-cat').value, texto: relato, ocorrido: null, quando: 'agora',
        autor: CRH.EU, exemplo: false, resposta: null, climaNivel: nivel, climaPeriodo: periodo, climaRef: ref });
    }
    if (!s.participacoes.includes(CRH.isoHoje())) s.participacoes.push(CRH.isoHoje());   // só a data da participação

    CRH.ui.climaEnviado = true;
    CRH.ui.climaUltimo = { nivel, relato: !!relato };
    renderClimaFunc();
    CRH.atualizarAbas();
    const feito = $('#clima-feito');
    if (feito) feito.focus();
    toast(relato ? 'Avaliação e relato enviados. Tudo é anônimo.' : 'Avaliação enviada. Ela é anônima.');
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

  function periodoRelatoClima(m) {
    if (m.climaPeriodo === 'dia') return 'Dia ' + CRH.fmtIso(m.climaRef);
    if (m.climaPeriodo === 'semana') return 'Semana de ' + CRH.fmtIso(m.climaRef);
    const mes = Number(m.climaRef.slice(5, 7)) - 1;
    return 'Mês de ' + CRH.MESES[mes] + ' de ' + m.climaRef.slice(0, 4);
  }

  function relatosClima() {
    const lista = S().mensagens.filter(m => m.climaNivel && m.climaPeriodo && m.climaRef);
    if (!lista.length) return '<p class="small">Nenhuma avaliação com relato foi enviada ainda.</p>';
    return lista.map(m => `<article class="pilha-s">
      <div class="linha-sb"><div class="tags">${CRH.pillNivel(m.climaNivel)}${CRH.pill(periodoRelatoClima(m), 'mudo')}${CRH.pill(esc(m.cat), 'mudo')}</div><span class="small">${esc(m.quando)}</span></div>
      <p class="citacao">${esc(m.texto)}</p>
    </article>`).join('');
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
      <section class="card pilha" aria-labelledby="c4">
        <h2 id="c4">Relatos das avaliações</h2>
        <p class="small">Motivos compartilhados junto às avaliações, sem identificação. São exibidas apenas avaliações que incluem um relato.</p>
        ${relatosClima()}
      </section>
      <p class="small">Dados de exemplo mais as avaliações enviadas na aba do funcionário. Ninguém é identificado. Os relatos enviados junto com a avaliação aparecem na aba Relatos.</p></div>`;
  }

  Object.assign(CRH.acoes, {
    'clima-outro': () => { CRH.ui.climaEnviado = false; renderClimaFunc(); CRH.atualizarAbas(); }
  });

  CRH.renderizadores.func.clima = renderClimaFunc;
  CRH.renderizadores.gestor.clima = renderClimaGestor;
})();
