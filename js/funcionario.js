/* ==========================================================
   climaRH · funcionario.js
   Telas do funcionário: Home (quadro de avisos), Escala (troca de folgas),
   Atendimento psicológico e Sugestões (sugestões e denúncias, com respostas).
   A avaliação do clima e o relato ficam em clima.js.
   ========================================================== */
(function () {
  'use strict';

  const { $, esc, icone, toast, abrirFolha, fecharFolha, radio, reais } = CRH;
  const S = () => CRH.estado;
  const EU = CRH.EU;

  /* ======================================================
     HOME · quadro de avisos
     ====================================================== */
  function montarAvisos() {
    const s = S(), lista = [];

    if (s.agendamento) {
      const psi = CRH.PSICOS.find(p => p.id === s.agendamento.pid);
      const [dia, hora] = psi.horarios[s.agendamento.horario];
      lista.push({
        tipo: 'atendimento',
        titulo: 'Atendimento psicológico agendado',
        texto: 'Você tem um atendimento psicológico agendado para ' + CRH.dataLonga(dia) + ', às ' + hora + ', com ' + psi.nome + ' (' + CRH.nomeModalidade(s.agendamento.mod).toLowerCase() + ').',
        acao: { rotulo: 'Ver atendimento', aba: 'atend' }
      });
    }

    const novas = CRH.respostasNaoLidas();
    if (novas) {
      lista.push({
        tipo: 'relato',
        titulo: novas === 1 ? 'A gestão respondeu uma mensagem' : 'A gestão respondeu ' + novas + ' mensagens',
        texto: 'As respostas estão na aba Sugestões, em Respostas.',
        acao: { rotulo: 'Ver respostas', aba: 'relatos', view: 'respostas' }
      });
    }

    CRH.minhasTrocas().forEach(r => {
      const info = CRH.infoTroca(r);
      lista.push({
        tipo: 'troca', titulo: info.titulo, texto: info.texto,
        acao: info.ciente ? null : { rotulo: 'Ver escala', aba: 'escala' },
        ciente: info.ciente ? r.id : null
      });
    });

    const combinam = s.pedidos.filter(r => CRH.elegiveis(r, EU).length && !s.dispensados.includes(r.id));
    if (combinam.length) {
      lista.push({
        tipo: 'troca',
        titulo: combinam.length === 1 ? 'Um colega pediu troca de folga' : combinam.length + ' colegas pediram troca de folga',
        texto: 'O pedido combina com as suas folgas. Você pode aceitar na escala.',
        acao: { rotulo: 'Ver pedidos', aba: 'escala' }
      });
    }

    if (!CRH.ui.climaEnviado) {
      lista.push({
        tipo: 'clima',
        titulo: 'Como está o clima na empresa?',
        texto: 'Avalie de forma anônima e ganhe 1% de desconto nos psicólogos por dia avaliado, até ' + CRH.BONUS_MAX + '%.',
        acao: { rotulo: 'Avaliar o clima', aba: 'clima' }
      });
    }

    s.avisos.forEach(a => lista.push({ tipo: 'gestao', titulo: a.titulo, texto: a.texto, quando: a.quando }));

    const bonus = CRH.bonusParticipacao();
    const extra = bonus ? ' Você também tem ' + bonus + '% de desconto por participar do clima.' : '';
    lista.push(s.subsidio > 0
      ? { tipo: 'plano', titulo: 'Sua empresa paga ' + s.subsidio + '% do seu atendimento', texto: 'Em cada sessão com os psicólogos parceiros, a empresa paga ' + s.subsidio + '% e você paga o resto.' + extra, acao: { rotulo: 'Ver psicólogos', aba: 'atend' } }
      : { tipo: 'plano', titulo: 'Desconto nos psicólogos parceiros', texto: 'Você tem desconto em todos os atendimentos da rede parceira.' + extra, acao: { rotulo: 'Ver psicólogos', aba: 'atend' } });

    return lista;
  }

  function renderHome() {
    const itens = montarAvisos();
    $('#pane-home').innerHTML = `
      <div class="pilha">
        <div class="hero">
          ${CRH.pill('Ana · Empresa Exemplo', 'prim')}
          <h1>Seja bem-vindo!</h1>
          <p class="lead">Um espaço criado para você.</p>
          <div class="selo">${icone('pulso')}</div>
          <h2>Seu bem-estar importa.</h2>
          <p class="lead">Aqui você encontra um espaço de acolhimento, comunicação e apoio para tornar sua experiência no trabalho melhor.</p>
        </div>
        <div class="card">
          <h3>Estamos aqui para ouvir você.</h3>
          <p class="lead">Conte com a climaRH para cuidar da sua saúde emocional e facilitar sua comunicação com o RH.</p>
        </div>
        <div class="cab-sec"><h2>Quadro de avisos</h2>${CRH.pill(itens.length, 'prim')}</div>
        ${itens.map(CRH.htmlAviso).join('')}
      </div>`;
  }

  /* ======================================================
     ESCALA · calendário da semana e troca de folgas
     ====================================================== */
  function notaTroca(r) {
    const info = CRH.infoTroca(r);
    return `<div class="nota${info.tom === 'go' ? ' go' : ''}"><h3>${info.titulo}</h3><p>${esc(info.texto)}</p>` +
      (info.cancelar ? `<button class="btn btn-neutro btn-sm" data-action="cancelar-pedido" data-id="${r.id}">Cancelar pedido</button>` : '') +
      (info.ciente ? `<button class="btn btn-neutro btn-sm" data-action="ciente" data-id="${r.id}">Entendi</button>` : '') + '</div>';
  }

  function btnDia(i) {
    const folga = S().pessoas[EU].folgas.includes(i);
    const temPedido = S().pedidos.some(r => CRH.ativo(r) && r.quer === i);
    const sel = CRH.ui.diaSel === i;
    return `<button class="dia${folga ? ' dia-folga' : ''}${sel ? ' dia-sel' : ''}" data-action="dia" data-dia="${i}" aria-pressed="${sel}" ` +
      `aria-label="${CRH.DIAS_LONGOS[i]} ${CRH.num(i)}, ${folga ? 'sua folga' : 'você trabalha'}${temPedido ? ', com pedido de troca' : ''}">` +
      `<span class="dia-n">${CRH.DIAS_CURTOS[i]}</span><span class="dia-d">${CRH.num(i)}</span><span class="dia-s">${folga ? 'Folga' : 'Turno'}</span>` +
      (temPedido ? '<i class="ponto" aria-hidden="true"></i>' : '') + '</button>';
  }

  function cartaoPedido(r) {
    const s = S(), meu = r.por === EU, por = s.pessoas[r.por];
    const titulo = meu ? 'Você pediu folga ' + CRH.NO_DIA[r.quer] : por.nome + ' quer folgar ' + CRH.NO_DIA[r.quer];
    const oferta = (meu ? 'Você oferece' : 'Oferece') + ' a folga ' + CRH.listaOu(r.oferece) + ' em troca.';
    let corpo = '';
    if (r.status === 'pendente') {
      const quem = r.aceito === EU ? 'Você' : s.pessoas[r.aceito].nome;
      corpo = CRH.pill('Troca solicitada, aguardando aprovação', 'quente') + `<p class="small">${quem} aceitou em troca da folga ${CRH.deDia(r.troca)}.</p>`;
    } else if (meu) {
      corpo = `<p class="small">Aguardando alguém aceitar.</p><div class="btns"><button class="btn btn-neutro btn-sm" data-action="cancelar-pedido" data-id="${r.id}">Cancelar pedido</button></div>`;
    } else if (s.dispensados.includes(r.id)) {
      corpo = `<p class="small">Você dispensou este pedido.</p><div class="btns"><button class="btn btn-neutro btn-sm" data-action="desfazer-dispensa" data-id="${r.id}">Desfazer</button></div>`;
    } else if (CRH.elegiveis(r, EU).length) {
      corpo = `<div class="btns"><button class="btn btn-primario btn-sm" data-action="aceitar" data-id="${r.id}">Aceitar troca</button><button class="btn btn-neutro btn-sm" data-action="dispensar" data-id="${r.id}">Agora não</button></div>`;
    } else if (CRH.trocaNaSemana(EU)) {
      corpo = '<p class="small">Você já tem uma troca nesta semana, então não pode aceitar outra.</p>';
    } else {
      corpo = `<p class="small">${s.pessoas[EU].folgas.includes(r.quer) ? 'As folgas oferecidas já são suas, então não dá para trocar.' : 'Só quem folga neste dia pode aceitar.'}</p>`;
    }
    return `<article class="pedido"><div class="pedido-cab">${CRH.avatar(r.por, CRH.classeAvatar(r.por))}<div><b>${esc(titulo)}</b><p class="small">${oferta}</p></div></div>${corpo}</article>`;
  }

  function detalheDia() {
    const s = S(), i = CRH.ui.diaSel, folga = s.pessoas[EU].folgas.includes(i);
    const nomes = Object.keys(s.pessoas).filter(id => s.pessoas[id].folgas.includes(i))
      .map(id => (id === EU ? 'Você' : s.pessoas[id].nome))
      .sort((a, b) => (a === 'Você' ? -1 : b === 'Você' ? 1 : 0));
    const pedidos = s.pedidos.filter(r => CRH.ativo(r) && r.quer === i);
    let h = `<section class="card pilha" aria-labelledby="dia-t"><h2 id="dia-t">${CRH.DIAS_LONGOS[i]}, ${CRH.num(i)} de ${CRH.MESES[CRH.data(i).getMonth()]}</h2>` +
      `<div>${folga ? CRH.pill('Sua folga', 'go') : CRH.pill('Você trabalha', 'mudo')}</div>` +
      `<p class="lead"><b>De folga neste dia:</b> ${nomes.length ? nomes.join(', ') : 'ninguém'}</p>`;
    pedidos.forEach(r => { h += cartaoPedido(r); });
    if (!folga) {
      if (CRH.meuPedidoAtivo()) {
        h += '<p class="small">Você já tem um pedido em andamento. Cancele ou espere a resposta para pedir outro.</p>';
      } else if (CRH.trocaNaSemana(EU)) {
        h += '<p class="small">Você já tem uma troca nesta semana. É permitida uma troca por semana, então não dá para pedir outra folga.</p>';
      } else {
        h += `<button class="btn btn-quente btn-bloco" data-action="pedir" data-dia="${i}">Quero folgar neste dia</button>`;
      }
    } else {
      h += '<p class="small">Esta é uma das suas folgas. Para folgar em outro dia, toque nele na semana.</p>';
    }
    return h + '</section>';
  }

  function renderEscala() {
    const s = S();
    let h = `<div class="pilha"><div class="titulo-bloco"><h1>Escala</h1><p class="lead">Semana de ${CRH.periodo()}. Você tem ${s.pessoas[EU].folgas.length} folgas na semana (escala 5×2). Cada pessoa pode fazer uma troca por semana.</p></div>`;
    CRH.minhasTrocas().forEach(r => { h += notaTroca(r); });
    const ajuda = s.pedidos.filter(r => CRH.elegiveis(r, EU).length && !s.dispensados.includes(r.id));
    if (ajuda.length) {
      h += `<button class="lembrete" data-action="dia" data-dia="${ajuda[0].quer}"><span><b>${ajuda.length === 1 ? '1 pedido de troca' : ajuda.length + ' pedidos de troca'}</b> combina${ajuda.length === 1 ? '' : 'm'} com as suas folgas</span><span class="lembrete-ir">Ver</span></button>`;
    }
    h += `<div class="semana" role="group" aria-label="Dias da semana">${[0, 1, 2, 3, 4, 5, 6].map(btnDia).join('')}</div>`;
    h += '<p class="legenda"><span><i class="lg lg-folga"></i>Sua folga</span><span><i class="lg lg-pedido"></i>Pedido de troca</span></p>';
    $('#pane-escala').innerHTML = h + detalheDia() + '</div>';
  }

  function abrirPedir(dia) {
    const opcoes = S().pessoas[EU].folgas.map(d => radio('oferta', String(d), 'Folga ' + CRH.deDia(d) + ' (' + CRH.num(d) + ')', '', false));
    opcoes.push(radio('oferta', 'qualquer', 'Qualquer uma das duas', 'Mais chance de alguém aceitar', true));
    abrirFolha(`<h2 id="folha-titulo">Pedir folga ${CRH.noDia(dia)}</h2>
      <p class="lead">Qual das suas folgas você oferece em troca?</p>
      <div class="radios">${opcoes.join('')}</div>
      <p class="small">A equipe vê o pedido na escala. Quando alguém aceitar, o gestor ainda precisa aprovar. Cada pessoa faz uma troca por semana.</p>
      <div class="folha-acoes"><button class="btn btn-neutro" data-action="fechar">Cancelar</button><button class="btn btn-quente" data-action="enviar-pedido" data-dia="${dia}">Enviar pedido</button></div>`);
  }

  function abrirAceitar(id) {
    const r = CRH.pedido(id), opcoes = CRH.elegiveis(r, EU);
    if (!opcoes.length) return;
    const linhas = opcoes.map((d, k) => radio('troca', String(d), 'Folga ' + CRH.deDia(d) + ' (' + CRH.num(d) + ')', '', k === 0));
    abrirFolha(`<h2 id="folha-titulo">Aceitar a troca de ${esc(S().pessoas[r.por].nome)}?</h2>
      <p class="lead">Você deixa de folgar ${CRH.noDia(r.quer)} e passa a folgar em:</p>
      <div class="radios">${linhas.join('')}</div>
      <p class="small">O gestor precisa aprovar antes de a troca valer. Depois de aceitar, você não poderá fazer outra troca nesta semana.</p>
      <div class="folha-acoes"><button class="btn btn-neutro" data-action="fechar">Voltar</button><button class="btn btn-primario" data-action="confirmar-aceite" data-id="${id}">Confirmar troca</button></div>`);
  }

  /* ======================================================
     ATENDIMENTO · psicólogos parceiros, subsídio da empresa e desconto por participar
     ====================================================== */
  const precoDe = psi => CRH.preco(psi, S().subsidio, CRH.bonusParticipacao());

  function blocoPreco(psi) {
    const pr = precoDe(psi);
    let h = `<div class="psi-precos"><div class="preco">${reais(pr.paga)}<s>${reais(pr.cheio)}</s></div>` + CRH.pill(pr.desconto + '% de desconto de parceiro', 'prim');
    if (pr.subsidio > 0) h += CRH.pill('A empresa paga ' + pr.subsidio + '% (' + reais(pr.empresa) + ') para você', 'go');
    h += `<p class="small">${pr.bonus ? 'Por sessão. Inclui ' + pr.bonus + '% por participar do clima.' : 'Por sessão.'}</p></div>`;
    return h;
  }

  function renderAtend() {
    const s = S(), bonus = CRH.bonusParticipacao();
    let h = '<div class="pilha"><div class="titulo-bloco"><h1>Atendimento psicológico</h1><p class="lead">Benefício da sua empresa. A empresa vê que você agendou e com qual profissional, mas nunca o motivo da procura nem o que é tratado nas sessões.</p></div>';
    h += s.subsidio > 0
      ? `<div class="nota go"><h3>Sua empresa paga ${s.subsidio}% do atendimento</h3><p>Em cada sessão com os psicólogos parceiros, a empresa paga ${s.subsidio}% e você paga o resto.</p></div>`
      : '<div class="nota go"><h3>Desconto nos psicólogos parceiros</h3><p>Você paga o valor com desconto da rede parceira.</p></div>';
    h += `<div class="card pilha"><div class="linha-sb"><h3>Desconto por participar do clima</h3>${CRH.pill(bonus + '% de ' + CRH.BONUS_MAX + '%', bonus ? 'go' : 'mudo')}</div>` +
      '<p class="small">Avalie o clima da empresa em dias diferentes e ganhe até ' + CRH.BONUS_MAX + '% a mais de desconto.</p>' +
      '<div class="btns"><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="clima">Avaliar o clima</button></div></div>';
    if (s.agendamento) {
      const psi = CRH.PSICOS.find(p => p.id === s.agendamento.pid), [dia, hora] = psi.horarios[s.agendamento.horario];
      h += `<div class="nota go"><h3>Atendimento agendado</h3><p>${psi.nome}<br>${CRH.horario(dia, hora)} · ${CRH.nomeModalidade(s.agendamento.mod)}<br>Você paga ${reais(precoDe(psi).paga)}. Um lembrete chega antes da sessão.</p><button class="btn btn-neutro btn-sm" data-action="cancelar-agenda">Cancelar agendamento</button></div>`;
    }
    h += '<div class="chips" role="group" aria-label="Filtrar por modalidade">' +
      [['todas', 'Todos'], ['online', 'Online'], ['presencial', 'Presencial']].map(m => `<button class="chip" data-action="modalidade" data-mod="${m[0]}" aria-pressed="${CRH.ui.modalidade === m[0]}">${m[1]}</button>`).join('') + '</div>';
    CRH.PSICOS.filter(p => CRH.ui.modalidade === 'todas' || p.mods.includes(CRH.ui.modalidade)).forEach((p, k) => {
      h += `<article class="card psi"><div class="psi-cab"><span class="avatar av${k % 3}" aria-hidden="true">${p.nome.split(' ')[1].charAt(0)}</span><div><b>${p.nome}</b><p class="small">${p.papel}</p></div></div>` +
        `<div class="tags">${p.temas.map(t => `<span class="tag">${t}</span>`).join('')}${p.mods.map(m => CRH.pill(CRH.nomeModalidade(m), 'prim')).join('')}</div>` +
        `<div class="psi-rodape">${blocoPreco(p)}<button class="btn btn-primario btn-sm" data-action="agendar" data-pid="${p.id}"${s.agendamento ? ' disabled' : ''}>Ver horários</button></div></article>`;
    });
    h += '<div class="card pilha"><h3>Não sabe quem escolher?</h3>' + (s.triagem
      ? '<p class="small">Pedido de triagem enviado. Um profissional da rede vai orientar a sua escolha.</p>'
      : '<p class="small">Peça uma conversa curta de triagem e receba uma indicação.</p><div class="btns"><button class="btn btn-neutro btn-sm" data-action="triagem">Pedir triagem</button></div>') + '</div>';
    h += '<p class="small">Profissionais e valores de exemplo para a demonstração. O site não faz diagnóstico.</p>' + CRH.linhaCVV() + '</div>';
    $('#pane-atend').innerHTML = h;
  }

  function abrirAgendar(pid) {
    const psi = CRH.PSICOS.find(p => p.id === pid), pr = precoDe(psi);
    const horarios = psi.horarios.map((hh, k) => radio('horario', String(k), CRH.horario(hh[0], hh[1]), '', k === 0));
    const mods = psi.mods.length > 1
      ? '<p class="lead">Como prefere?</p><div class="radios">' + psi.mods.map((m, k) => radio('mod', m, CRH.nomeModalidade(m), '', k === 0)).join('') + '</div>'
      : `<p class="lead">Atendimento ${CRH.nomeModalidade(psi.mods[0]).toLowerCase()}.</p>`;
    const custo = pr.subsidio > 0
      ? `O valor da sessão é ${reais(pr.valor)}${pr.bonus ? ' (já com ' + pr.bonus + '% por participar do clima)' : ''}. A empresa paga ${pr.subsidio}% (${reais(pr.empresa)}) e você paga ${reais(pr.paga)}.`
      : `Você paga ${reais(pr.paga)}${pr.bonus ? ', já com ' + pr.bonus + '% por participar do clima' : ''} (valor de mercado ${reais(psi.cheio)}).`;
    abrirFolha(`<h2 id="folha-titulo">Agendar com ${psi.nome}</h2>
      <p class="lead">Escolha um horário</p><div class="radios">${horarios.join('')}</div>${mods}
      <p class="small">${custo} Valores de exemplo. A empresa vê que você agendou e com quem, mas não o motivo.</p>
      <div class="folha-acoes"><button class="btn btn-neutro" data-action="fechar">Voltar</button><button class="btn btn-primario" data-action="confirmar-agenda" data-pid="${pid}">Agendar</button></div>`);
  }

  /* ======================================================
     SUGESTÕES · sugestões e denúncias anônimas, com respostas
     (a aba usa o id "relatos"; relatos agora são enviados na aba Clima)
     ====================================================== */
  const DICAS = {
    denuncia: 'Use para situações como assédio, constrangimento ou desrespeito. Descreva o que aconteceu, onde e com quem.',
    sugestao: 'Conte uma ideia para melhorar o trabalho de todos.'
  };
  const DICA_TEXTO = {
    denuncia: 'Descreva o fato com os detalhes que você se sentir à vontade para dar.',
    sugestao: 'Qual é a sua ideia?'
  };
  const ENVIADO = { denuncia: 'Denúncia enviada', sugestao: 'Sugestão enviada' };

  function htmlFormulario() {
    const tipos = ['sugestao', 'denuncia'].map((t, i) =>
      `<input type="radio" name="rel-tipo" id="tipo-${t}" value="${t}"${i === 0 ? ' checked' : ''}><label for="tipo-${t}">${CRH.TIPOS[t].rotulo}</label>`).join('');
    return `<form id="rel-form" class="card pilha" novalidate>
      <fieldset class="campo"><legend>O que você quer enviar?</legend><div class="seg seg-2">${tipos}</div></fieldset>
      <p class="small" id="rel-dica">${DICAS.sugestao}</p>
      <div class="campo"><label for="rel-cat">Sobre o que é?</label>
        <select id="rel-cat">${CRH.CATEGORIAS.map(c => `<option>${c}</option>`).join('')}</select></div>
      <div class="campo"><label for="rel-texto">O que você quer dizer?</label>
        <textarea id="rel-texto" maxlength="600" placeholder="${DICA_TEXTO.sugestao}"></textarea>
        <div class="contador"><span id="rel-conta">0</span>/600</div></div>
      <fieldset class="campo" id="rel-quando" hidden><legend>Quando aconteceu? (opcional)</legend>
        <div class="duas-col">
          <div class="campo"><label for="rel-data" class="small">Data</label><input type="date" id="rel-data" max="${CRH.isoHoje()}"></div>
          <div class="campo"><label for="rel-hora" class="small">Horário</label><input type="time" id="rel-hora"></div>
        </div>
        <p class="small">Informar data e horário ajuda a apurar. Se não lembrar, deixe em branco.</p></fieldset>
      <p class="erro" id="rel-erro" role="alert" hidden></p>
      <button type="submit" class="btn btn-quente btn-bloco" id="rel-enviar">Enviar sugestão</button>
    </form>`;
  }

  function htmlEnviado() {
    return `<div class="card pilha" id="rel-feito" tabindex="-1"><h2>${ENVIADO[CRH.ui.ultimoTipo || 'sugestao']}</h2>
      <p class="lead">Obrigado por contar. A gestão lê sem ver quem escreveu e pode responder. A resposta aparece em Respostas.</p>
      <div class="btns"><button class="btn btn-primario btn-sm" data-action="relato-view" data-view="respostas">Ver respostas</button><button class="btn btn-neutro btn-sm" data-action="relato-outro">Enviar outra mensagem</button></div></div>`;
  }

  function htmlRespostas() {
    const lista = S().mensagens.filter(m => m.autor === EU || m.resposta);
    if (!lista.length) {
      return '<div class="card pilha"><h3>Nenhuma resposta ainda</h3><p class="small">Quando a gestão responder, a mensagem aparece aqui. Você não precisa se identificar.</p></div>';
    }
    let h = lista.map(m => {
      const resp = m.resposta
        ? `<div class="relato-resp"><div class="linha-sb"><b>Resposta da gestão</b>${m.resposta.lida ? '' : CRH.pill('Nova', 'quente')}</div><p>${esc(m.resposta.texto)}</p><span class="small">${esc(m.resposta.quando)}</span></div>`
        : '<p class="small">Aguardando resposta da gestão.</p>';
      return `<article class="card pilha"><div class="linha-sb"><div class="tags">${CRH.pillTipo(m.tipo)}${CRH.pill(esc(m.cat), 'mudo')}</div><span class="small">${esc(m.quando)}</span></div>` +
        `<p class="citacao">${m.autor === EU ? 'Você escreveu: ' : 'Mensagem de exemplo: '}“${esc(m.texto)}”</p>${resp}</article>`;
    }).join('');
    if (lista.some(m => m.autor !== EU)) h += '<p class="small">Na demonstração, as respostas da gestão a mensagens de exemplo também chegam aqui.</p>';
    return h;
  }

  function renderRelatos() {
    const ui = CRH.ui, novas = CRH.respostasNaoLidas();
    let h = '<div class="pilha"><div class="titulo-bloco"><h1>Sugestões e denúncias</h1><p class="lead">Envie uma sugestão ou uma denúncia sem se identificar. Seu nome não é pedido nem guardado. Para contar como você está se sentindo, use a aba Clima.</p></div>';
    h += '<div class="chips" role="group" aria-label="Seção">' +
      `<button class="chip" data-action="relato-view" data-view="novo" aria-pressed="${ui.relatoView === 'novo'}">Nova mensagem</button>` +
      `<button class="chip" data-action="relato-view" data-view="respostas" aria-pressed="${ui.relatoView === 'respostas'}">Respostas${novas ? ' (' + novas + (novas > 1 ? ' novas' : ' nova') + ')' : ''}</button></div>`;
    h += ui.relatoView === 'novo' ? (ui.relatoEnviado ? htmlEnviado() : htmlFormulario()) : htmlRespostas();
    h += CRH.linhaCVV() + '</div>';
    $('#pane-relatos').innerHTML = h;
    if (ui.relatoView === 'novo' && !ui.relatoEnviado) aplicarTipo();
    if (ui.relatoView === 'respostas') {
      S().mensagens.forEach(m => { if (m.resposta) m.resposta.lida = true; });
      CRH.atualizarAbas();
    }
  }

  function tipoSelecionado() {
    const marcado = document.querySelector('input[name="rel-tipo"]:checked');
    return marcado ? marcado.value : 'sugestao';
  }
  function aplicarTipo() {
    const tipo = tipoSelecionado();
    $('#rel-dica').textContent = DICAS[tipo];
    $('#rel-texto').placeholder = DICA_TEXTO[tipo];
    $('#rel-quando').hidden = tipo === 'sugestao';
    $('#rel-enviar').textContent = 'Enviar ' + CRH.TIPOS[tipo].rotulo.toLowerCase();
  }

  document.addEventListener('change', e => { if (e.target.name === 'rel-tipo') aplicarTipo(); });
  document.addEventListener('input', e => { if (e.target.id === 'rel-texto') $('#rel-conta').textContent = e.target.value.length; });
  document.addEventListener('submit', e => {
    if (e.target.id !== 'rel-form') return;
    e.preventDefault();
    const s = S(), tipo = tipoSelecionado(), texto = $('#rel-texto').value.trim(), erro = $('#rel-erro');
    const falha = msg => { erro.textContent = msg; erro.hidden = false; };
    if (texto.length < 10) { falha('Escreva pelo menos uma frase, com 10 letras ou mais.'); $('#rel-texto').focus(); return; }
    let ocorrido = null;
    if (tipo === 'denuncia') {
      const data = $('#rel-data').value, hora = $('#rel-hora').value;
      if (data && data > CRH.isoHoje()) { falha('A data não pode ser no futuro.'); $('#rel-data').focus(); return; }
      if (data || hora) ocorrido = { data, hora };
    }
    s.mensagens.unshift({ id: ++s.seqMsg, tipo, cat: $('#rel-cat').value, texto, ocorrido, quando: 'agora', autor: EU, exemplo: false, resposta: null });
    CRH.ui.relatoEnviado = true;
    CRH.ui.ultimoTipo = tipo;
    renderRelatos();
    const feito = $('#rel-feito');
    if (feito) feito.focus();
  });

  /* ======================================================
     Ações de clique (data-action) do funcionário
     ====================================================== */
  Object.assign(CRH.acoes, {
    'dia': b => {
      CRH.ui.diaSel = +b.dataset.dia;
      renderEscala();
      const botao = $('.dia[data-dia="' + CRH.ui.diaSel + '"]');
      if (botao) botao.focus({ preventScroll: true });
    },
    'pedir': b => abrirPedir(+b.dataset.dia),
    'enviar-pedido': b => {
      const s = S(), dia = +b.dataset.dia;
      if (!CRH.podePedir()) { fecharFolha(); renderEscala(); return; }
      const v = $('input[name="oferta"]:checked').value;
      s.pedidos.push({ id: ++s.seqPedido, por: EU, quer: dia, oferece: v === 'qualquer' ? s.pessoas[EU].folgas.slice() : [+v], status: 'aberto' });
      fecharFolha();
      CRH.ui.diaSel = dia;
      renderEscala();
      toast('Pedido enviado. A equipe já vê na escala.');
    },
    'cancelar-pedido': b => {
      S().pedidos = S().pedidos.filter(r => r.id !== +b.dataset.id);
      renderEscala();
      toast('Pedido cancelado.');
    },
    'aceitar': b => abrirAceitar(+b.dataset.id),
    'confirmar-aceite': b => {
      const r = CRH.pedido(+b.dataset.id), escolha = $('input[name="troca"]:checked');
      if (!r || !escolha || r.status !== 'aberto' || CRH.trocaNaSemana(EU)) { fecharFolha(); return; }
      r.status = 'pendente';
      r.aceito = EU;
      r.troca = +escolha.value;
      fecharFolha();
      renderEscala();
      toast('Troca solicitada, aguardando aprovação do gestor.');
    },
    'dispensar': b => { S().dispensados.push(+b.dataset.id); renderEscala(); },
    'desfazer-dispensa': b => { S().dispensados = S().dispensados.filter(x => x !== +b.dataset.id); renderEscala(); },
    'ciente': b => { const r = CRH.pedido(+b.dataset.id); if (r) r.lido = true; CRH.renderAba(); },

    'modalidade': b => { CRH.ui.modalidade = b.dataset.mod; renderAtend(); },
    'triagem': () => { S().triagem = true; renderAtend(); toast('Pedido de triagem enviado.'); },
    'agendar': b => abrirAgendar(b.dataset.pid),
    'confirmar-agenda': b => {
      const psi = CRH.PSICOS.find(p => p.id === b.dataset.pid), horario = $('input[name="horario"]:checked'), mod = $('input[name="mod"]:checked');
      S().agendamento = { pid: psi.id, horario: +horario.value, mod: mod ? mod.value : psi.mods[0] };
      S().atendMes++;
      fecharFolha();
      renderAtend();
      toast('Atendimento agendado. A empresa não vê o motivo nem o que for tratado.');
    },
    'cancelar-agenda': () => { S().agendamento = null; S().atendMes--; renderAtend(); toast('Agendamento cancelado.'); },

    'relato-view': b => {
      CRH.ui.relatoView = b.dataset.view;
      CRH.ui.relatoEnviado = false;
      renderRelatos();
    },
    'relato-outro': () => {
      CRH.ui.relatoEnviado = false;
      renderRelatos();
      $('#rel-texto').focus();
    }
  });

  CRH.renderizadores.func = { home: renderHome, escala: renderEscala, atend: renderAtend, relatos: renderRelatos };
})();
