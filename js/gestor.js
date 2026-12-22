/* ==========================================================
   climaRH · gestor.js
   Telas da gestão: Home (métricas e avisos), Escala (aprovar trocas),
   Relatos (responder), Atendimento (quem agendou, com quem, e subsídio)
   e Planos (assinatura da empresa). O Clima fica em clima.js.
   ========================================================== */
(function () {
  'use strict';

  const { $, esc, toast, abrirFolha, fecharFolha, reais } = CRH;
  const S = () => CRH.estado;
  const plural = (n, um, varios) => (n === 1 ? um : varios);

  /* ---------- gráficos simples (HTML e CSS) ---------- */
  function barra(rotulo, valor, max, classe, texto) {
    return `<div class="barra"><span>${rotulo}</span><span class="barra-trilho"><span class="barra-cheio ${classe}" style="width:${Math.round(valor / max * 100)}%"></span></span><b>${texto}</b></div>`;
  }
  function colunas(valores, rotulos) {
    const max = Math.max(1, ...valores);
    return '<div class="colunas">' + valores.map((v, i) =>
      `<div class="coluna${i === valores.length - 1 ? ' atual' : ''}"><b>${v}</b><div class="coluna-trilho"><i style="height:${Math.round(v / max * 100)}%"></i></div><span>${rotulos[i]}</span></div>`).join('') + '</div>';
  }

  /* ======================================================
     HOME · métricas, pendências e quadro de avisos
     ====================================================== */
  function renderHome() {
    const s = S(), ass = CRH.assinatura(s.assinatura);
    const pendentes = s.pedidos.filter(r => r.status === 'pendente').length;
    const sem = CRH.semResposta(), denuncias = sem.filter(m => m.tipo === 'denuncia').length;
    const contagem = t => s.mensagens.filter(m => m.tipo === t).length;
    const maxTipos = Math.max(1, contagem('relato'), contagem('denuncia'), contagem('sugestao'));

    let atencao = '';
    if (pendentes) {
      atencao += `<div class="atencao"><p><b>${pendentes}</b>${plural(pendentes, 'troca de folga esperando', 'trocas de folga esperando')} aprovação</p><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="escala">Ver trocas</button></div>`;
    }
    if (sem.length) {
      atencao += `<div class="atencao"><p><b>${sem.length}</b>${plural(sem.length, 'mensagem sem resposta', 'mensagens sem resposta')}${denuncias ? ' (' + denuncias + ' ' + plural(denuncias, 'denúncia', 'denúncias') + ')' : ''}</p><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="relatos">Responder</button></div>`;
    }
    if (!atencao) atencao = '<div class="atencao ok"><p>Tudo em dia. Nada esperando por você.</p></div>';

    const avisos = s.avisos.length
      ? '<ul class="lista">' + s.avisos.map(a => `<li><span><b>${esc(a.titulo)}</b><br><span class="small">${esc(a.quando)}</span></span><button class="btn btn-neutro btn-sm" data-action="remover-aviso" data-id="${a.id}" aria-label="Remover aviso ${esc(a.titulo)}">Remover</button></li>`).join('') + '</ul>'
      : '<p class="small">Nenhum aviso no quadro.</p>';

    $('#pane-home').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Visão geral</h1><p class="lead">Empresa Exemplo · semana de ${CRH.periodo()}</p></div>
      ${atencao}
      <div class="blocos">
        <div class="card bloco"><b>${Object.keys(s.pessoas).length}</b><span class="small">colaboradores com acesso</span></div>
        <div class="card bloco"><b>${s.atendMes}</b><span class="small">atendimentos psicológicos no mês (exemplo)</span></div>
        <div class="card bloco"><b>${s.trocasMes}</b><span class="small">trocas de folga no mês (exemplo)</span></div>
        <div class="card bloco"><b>${s.mensagens.length}</b><span class="small">mensagens anônimas recebidas</span></div>
      </div>

      <section class="card pilha" aria-labelledby="av-t">
        <h2 id="av-t">Publicar aviso para a equipe</h2>
        <form id="aviso-form" class="pilha" novalidate>
          <div class="campo"><label for="av-titulo">Título</label><input type="text" id="av-titulo" maxlength="60" placeholder="Ex.: Reunião geral na sexta"></div>
          <div class="campo"><label for="av-texto">Mensagem</label><textarea id="av-texto" maxlength="240" placeholder="O que a equipe precisa saber?"></textarea></div>
          <p class="erro" id="av-erro" role="alert" hidden></p>
          <button type="submit" class="btn btn-quente btn-bloco">Publicar na Home dos funcionários</button>
        </form>
        <h3>Avisos no quadro (${s.avisos.length})</h3>
        ${avisos}
      </section>

      <section class="card pilha" aria-labelledby="g1">
        <h2 id="g1">Mensagens por tipo</h2>
        <div class="barras">
          ${barra('Relatos', contagem('relato'), maxTipos, 'sol', contagem('relato'))}
          ${barra('Denúncias', contagem('denuncia'), maxTipos, 'quente', contagem('denuncia'))}
          ${barra('Sugestões', contagem('sugestao'), maxTipos, '', contagem('sugestao'))}
        </div>
      </section>

      <section class="card pilha" aria-labelledby="g2">
        <h2 id="g2">Atendimentos nos últimos 6 meses</h2>
        ${colunas(s.atendHistorico.concat([s.atendMes]), CRH.ultimosMeses(6))}
        <p class="small">Total da equipe. Valores de exemplo.</p>
      </section>

      ${CRH.blocoClimaResumo()}

      <div class="card linha-sb"><div><b>Plano ${ass.nome} · ${reais(ass.preco)}/mês</b><p class="small">Subsídio dos atendimentos: ${s.subsidio}% pela empresa.</p></div><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="planos">Ver planos</button></div>
    </div>`;
  }

  /* ======================================================
     ESCALA · trocas para aprovar e escala da equipe
     ====================================================== */
  function historiaTroca(r) {
    const nome = id => S().pessoas[id].nome;
    let t = nome(r.por) + ' solicitou folga ' + CRH.noDia(r.quer) + ' e ofereceu sua folga ' + CRH.listaOu(r.oferece) + ' em troca.';
    if (r.status === 'pendente') t += ' ' + nome(r.aceito) + ' aceitou em troca da folga ' + CRH.deDia(r.troca) + '.';
    return t;
  }
  function cartaoAprovar(r) {
    const a = S().pessoas[r.por], b = S().pessoas[r.aceito];
    return `<article class="card aprova"><p>${esc(historiaTroca(r))}</p><div class="depois">` +
      `<p class="small"><b>${a.nome}</b> passa a folgar: ${CRH.listaE(CRH.trocaFolgas(a.folgas, r.troca, r.quer))}.</p>` +
      `<p class="small"><b>${b.nome}</b> passa a folgar: ${CRH.listaE(CRH.trocaFolgas(b.folgas, r.quer, r.troca))}.</p></div>` +
      `<div class="btns"><button class="btn btn-primario btn-sm" data-action="aprovar" data-id="${r.id}">Aprovar troca</button><button class="btn btn-neutro btn-sm" data-action="recusar" data-id="${r.id}">Recusar</button></div></article>`;
  }
  function matriz() {
    const s = S();
    const cab = CRH.DIAS_CURTOS.map((d, i) => `<th scope="col">${d}<b>${CRH.num(i)}</b></th>`).join('');
    const linhas = Object.keys(s.pessoas).map(id => {
      const p = s.pessoas[id];
      const celulas = CRH.DIAS_CURTOS.map((_, i) => {
        if (p.folgas.includes(i)) return '<td class="m-folga">Folga</td>';
        if (s.pedidos.some(r => CRH.ativo(r) && r.por === id && r.quer === i)) return '<td class="m-pede">Pede</td>';
        return '<td></td>';
      }).join('');
      return `<tr><th scope="row">${p.nome}</th>${celulas}</tr>`;
    }).join('');
    return `<div class="matriz-rolagem"><table class="matriz"><thead><tr><th></th>${cab}</tr></thead><tbody>${linhas}</tbody></table></div>`;
  }
  function renderEscala() {
    const s = S();
    const pendentes = s.pedidos.filter(r => r.status === 'pendente'), abertos = s.pedidos.filter(r => r.status === 'aberto');
    let h = `<div class="pilha"><div class="titulo-bloco"><h1>Escala e trocas</h1><p class="lead">Semana de ${CRH.periodo()} da Empresa Exemplo. Cada colaborador pode fazer uma troca por semana.</p></div>`;
    h += `<div class="cab-sec"><h2>Trocas para aprovar</h2>${CRH.pill(pendentes.length, pendentes.length ? 'quente' : 'mudo')}</div>`;
    h += pendentes.length ? pendentes.map(cartaoAprovar).join('') : '<p class="card small">Nenhuma troca esperando aprovação.</p>';
    if (abertos.length) {
      h += `<div class="cab-sec"><h2>Pedidos sem interessados</h2>${CRH.pill(abertos.length, 'mudo')}</div><div class="card pilha">` +
        abertos.map(r => `<p class="small"><b>${s.pessoas[r.por].nome}</b> pediu folga ${CRH.noDia(r.quer)} e oferece a folga ${CRH.listaOu(r.oferece)}. Ninguém aceitou ainda.</p>`).join('') + '</div>';
    }
    h += `<h2>Escala da equipe</h2><div class="card">${matriz()}<p class="legenda" style="margin-top:10px"><span><i class="lg lg-folga"></i>Folga</span><span><i class="lg lg-pede"></i>Pede folga neste dia</span></p></div>`;
    if (s.historico.length) {
      h += `<h2>Decisões desta sessão</h2><div class="card"><ul class="lista">${s.historico.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul></div>`;
    }
    $('#pane-escala').innerHTML = h + '</div>';
  }

  /* ======================================================
     RELATOS · relatos, denúncias e sugestões, com resposta
     ====================================================== */
  const FRASES = {
    denuncia: ['Obrigado por avisar. Vamos apurar o caso com sigilo e tomar as medidas necessárias.', 'Sua denúncia foi encaminhada ao RH e será tratada com sigilo.'],
    sugestao: ['Obrigado pela sugestão. Vamos avaliar com a equipe e dar um retorno.', 'Ótima ideia. Vamos estudar como colocar em prática.'],
    relato: ['Obrigado por contar. Estamos atentos e vamos conversar sobre isso com a equipe.']
  };

  function cartaoMensagem(m) {
    const quando = CRH.textoOcorrido(m.ocorrido);
    const clima = m.climaNivel ? CRH.pill('Clima avaliado: ' + CRH.NIVEIS[m.climaNivel].rotulo, CRH.NIVEIS[m.climaNivel].cor) : '';
    const fim = m.resposta
      ? `<div class="relato-resp"><b>Sua resposta</b><p>${esc(m.resposta.texto)}</p><span class="small">${esc(m.resposta.quando)}</span></div>`
      : `<div class="btns"><button class="btn btn-primario btn-sm" data-action="responder" data-id="${m.id}">Responder</button></div>`;
    return `<article class="card pilha"><div class="linha-sb"><div class="tags">${CRH.pillTipo(m.tipo)}${CRH.pill(esc(m.cat), 'mudo')}</div><span class="small">${esc(m.quando)}${m.exemplo ? ' · exemplo' : ''}</span></div>` +
      `<p>${esc(m.texto)}</p>${clima ? `<div class="tags">${clima}</div>` : ''}${quando ? `<p class="small"><b>Ocorrido:</b> ${quando}</p>` : ''}${fim}</article>`;
  }

  function renderRelatos() {
    const s = S(), f = CRH.ui.filtroMsg;
    const total = t => (t === 'todos' ? s.mensagens.length : s.mensagens.filter(m => m.tipo === t).length);
    const filtros = [['todos', 'Todos'], ['relato', 'Relatos'], ['denuncia', 'Denúncias'], ['sugestao', 'Sugestões']];
    const lista = s.mensagens.filter(m => f === 'todos' || m.tipo === f);
    let h = '<div class="pilha"><div class="titulo-bloco"><h1>Relatos e denúncias</h1><p class="lead">Mensagens da equipe, sem nome. Os relatos chegam junto com uma avaliação do clima. Você pode responder, e a resposta chega ao colaborador na aba Sugestões dele, sem revelar quem escreveu.</p></div>';
    h += '<div class="chips" role="group" aria-label="Filtrar por tipo">' + filtros.map(x => `<button class="chip" data-action="filtro-msg" data-tipo="${x[0]}" aria-pressed="${f === x[0]}">${x[1]} (${total(x[0])})</button>`).join('') + '</div>';
    h += lista.length ? lista.map(cartaoMensagem).join('') : '<p class="card small">Nenhuma mensagem neste filtro.</p>';
    $('#pane-relatos').innerHTML = h + '</div>';
  }

  function abrirResponder(id) {
    const m = S().mensagens.find(x => x.id === id);
    if (!m) return;
    const frases = FRASES[m.tipo].map((t, i) => `<button type="button" class="chip chip-frase" data-action="frase" data-tipo="${m.tipo}" data-i="${i}">${esc(t)}</button>`).join('');
    abrirFolha(`<h2 id="folha-titulo">Responder ${CRH.TIPOS[m.tipo].rotulo.toLowerCase()}</h2>
      <p class="citacao">“${esc(m.texto)}”</p>
      <div class="campo mt"><label for="resp-texto">Sua resposta</label><textarea id="resp-texto" maxlength="500"></textarea></div>
      <div class="chips mt" role="group" aria-label="Respostas prontas">${frases}</div>
      <p class="small mt">A resposta chega ao colaborador sem revelar quem escreveu a mensagem.</p>
      <p class="erro mt" id="resp-erro" role="alert" hidden></p>
      <div class="folha-acoes"><button class="btn btn-neutro" data-action="fechar">Cancelar</button><button class="btn btn-primario" data-action="enviar-resposta" data-id="${id}">Enviar resposta</button></div>`);
  }

  /* ======================================================
     ATENDIMENTO · quem agendou, com quem, e o subsídio da empresa
     A gestão vê quem e com qual profissional. Nunca vê o motivo da procura
     nem o que é tratado nas sessões.
     ====================================================== */
  function listaAtendimentos() {
    const s = S(), lista = s.atendimentos.slice();
    if (s.agendamento) {
      const psi = CRH.PSICOS.find(p => p.id === s.agendamento.pid), [dia, hora] = psi.horarios[s.agendamento.horario];
      lista.unshift({ id: 'ana', pessoa: CRH.EU, pid: psi.id, dia, hora, mod: s.agendamento.mod, fase: 'novo' });
    }
    return lista;
  }

  function itemAtendimento(a) {
    const psi = CRH.PSICOS.find(p => p.id === a.pid);
    return `<li class="atend-item"><div class="atend-quem">${CRH.avatar(a.pessoa, CRH.classeAvatar(a.pessoa))}<div><b>${esc(S().pessoas[a.pessoa].nome)}</b><p class="small">Atendimento com ${psi.nome}</p></div></div>` +
      `<div class="atend-quando"><span class="small">${CRH.horario(a.dia, a.hora)}</span><div class="tags">${a.fase === 'novo' ? CRH.pill('Novo pedido', 'sol') : CRH.pill('Em acompanhamento', 'prim')}${CRH.pill(CRH.nomeModalidade(a.mod), 'mudo')}</div></div></li>`;
  }

  /* leitura do subsídio: quanto a empresa e o colaborador pagam, e o custo no mês */
  function leituraSubsidio(v) {
    const s = S(), medio = CRH.valorMedio(), empresa = CRH.arred(medio * v / 100), colab = CRH.arred(medio - empresa);
    const custo = Math.round(s.atendMes * medio * v / 100);
    return `<div class="rachar" aria-hidden="true"><i class="col" style="flex:${100 - v} 1 0"></i><i class="emp" style="flex:${v} 1 0"></i></div>` +
      `<div class="divisao"><div><b>${reais(empresa)}</b><span><i class="pt emp"></i>Empresa paga (${v}%)</span></div><div><b>${reais(colab)}</b><span><i class="pt col"></i>Colaborador paga (${100 - v}%)</span></div></div>` +
      `<p class="small">Exemplo com um atendimento de ${reais(Math.round(medio))}. Com ${s.atendMes} atendimentos no mês, o custo estimado para a empresa é de <b>${reais(custo)}</b>.</p>`;
  }

  function renderAtend() {
    const s = S(), lista = listaAtendimentos();
    $('#pane-atend').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Atendimento psicológico</h1><p class="lead">Você vê quem agendou e com qual profissional. O motivo da procura e o que é tratado nas sessões nunca aparecem para a empresa.</p></div>
      <div class="blocos">
        <div class="card bloco"><b>${s.atendMes}</b><span class="small">atendimentos agendados no mês (exemplo)</span></div>
        <div class="card bloco"><b>${Object.keys(s.pessoas).length}</b><span class="small">colaboradores com acesso</span></div>
      </div>

      <section class="card pilha" aria-labelledby="sub-t">
        <h2 id="sub-t">Subsídio da empresa</h2>
        <p class="lead">Escolha quantos por cento do valor de cada atendimento a empresa paga. O colaborador paga o resto.</p>
        <div class="campo"><label for="sub-barra">Empresa paga: <b id="sub-valor">${s.subsidio}%</b></label>
          <input type="range" class="neutra" id="sub-barra" min="0" max="100" step="5" value="${s.subsidio}" style="--p:${s.subsidio}%"></div>
        <div class="pilha" id="sub-leitura">${leituraSubsidio(s.subsidio)}</div>
        <button class="btn btn-primario btn-bloco" data-action="salvar-subsidio">Salvar subsídio</button>
        <p class="small">Hoje o subsídio salvo é de ${s.subsidio}%. Os colaboradores veem o novo preço assim que você salvar.</p>
      </section>

      <div class="cab-sec"><h2>Atendimentos da equipe</h2>${CRH.pill(lista.length, 'prim')}</div>
      <div class="card"><ul class="atend-lista">${lista.map(itemAtendimento).join('')}</ul></div>
      ${s.triagem ? `<div class="card pilha"><h3>Pedidos de triagem</h3><ul class="atend-lista"><li class="atend-item"><div class="atend-quem">${CRH.avatar(CRH.EU, CRH.classeAvatar(CRH.EU))}<div><b>${esc(s.pessoas[CRH.EU].nome)}</b><p class="small">Pediu uma conversa de triagem</p></div></div>${CRH.pill('Aguardando', 'sol')}</li></ul></div>` : ''}

      <div class="card pilha"><h3>O que a gestão nunca vê</h3><ul class="lista"><li><span>O motivo da procura</span></li><li><span>O que está sendo tratado</span></li><li><span>O que foi conversado nas sessões</span></li></ul></div>
    </div>`;
  }

  /* ======================================================
     PLANOS · assinatura da empresa, por número de colaboradores
     ====================================================== */
  function cartaoAssinatura(a, indicada) {
    const atual = S().assinatura === a.id;
    return `<article class="card plano${atual ? ' atual' : ''}">
      <div class="linha-sb"><h2>${a.nome}</h2><div class="tags">${atual ? CRH.pill('Plano atual', 'go') : ''}${indicada && indicada.id === a.id ? CRH.pill('Indicado para você', 'prim') : ''}</div></div>
      <div class="preco-plano"><b>${reais(a.preco)}</b><span> /mês</span></div>
      <p class="lead">De ${a.de} a ${a.ate} funcionários</p>
      ${atual ? '' : `<button class="btn btn-neutro btn-bloco" data-action="escolher-assinatura" data-id="${a.id}">Mudar para este plano</button>`}</article>`;
  }

  function renderPlanos() {
    const s = S(), n = Object.keys(s.pessoas).length, ass = CRH.assinatura(s.assinatura), indicada = CRH.assinaturaIndicada(n);
    const medio = CRH.valorMedio(), subsidioMes = Math.round(s.atendMes * medio * s.subsidio / 100);
    $('#pane-planos').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Planos</h1><p class="lead">O plano da empresa muda conforme o número de colaboradores. Sua empresa tem ${n} colaboradores com acesso.</p></div>
      ${CRH.ASSINATURAS.map(a => cartaoAssinatura(a, indicada)).join('')}
      <div class="card pilha"><h3>Todos os planos incluem</h3>
        <ul class="lista"><li><span>Troca de folgas com aprovação do gestor</span></li><li><span>Avaliação anônima do clima e gráficos</span></li><li><span>Relatos, denúncias e sugestões com resposta</span></li><li><span>Quadro de avisos para a equipe</span></li><li><span>Atendimento psicológico com desconto de parceiro</span></li></ul></div>
      <div class="card pilha"><h3>Custo estimado por mês</h3>
        <div class="divisao"><div><b>${reais(ass.preco)}</b><span>Mensalidade do plano ${ass.nome}</span></div><div><b>${reais(subsidioMes)}</b><span>Subsídio dos atendimentos (${s.subsidio}%)</span></div></div>
        <p class="lead">Total estimado: <b>${reais(ass.preco + subsidioMes)}</b></p>
        <p class="small">O subsídio não faz parte do plano. Você escolhe a porcentagem na aba Atendimento. Valores de exemplo.</p>
        <div class="btns"><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="atend">Ajustar subsídio</button></div></div>
    </div>`;
  }

  /* ======================================================
     Ações de clique e envios do gestor
     ====================================================== */
  document.addEventListener('submit', e => {
    if (e.target.id !== 'aviso-form') return;
    e.preventDefault();
    const titulo = $('#av-titulo').value.trim(), texto = $('#av-texto').value.trim(), erro = $('#av-erro');
    if (titulo.length < 3 || texto.length < 5) {
      erro.textContent = 'Escreva um título e uma mensagem para publicar.';
      erro.hidden = false;
      return;
    }
    const s = S();
    s.avisos.unshift({ id: ++s.seqAviso, titulo, texto, quando: 'agora' });
    renderHome();
    toast('Aviso publicado. Os funcionários já veem na Home.');
  });

  /* barra do subsídio: atualiza a leitura enquanto arrasta */
  document.addEventListener('input', e => {
    if (e.target.id !== 'sub-barra') return;
    const v = +e.target.value;
    e.target.style.setProperty('--p', v + '%');
    $('#sub-valor').textContent = v + '%';
    $('#sub-leitura').innerHTML = leituraSubsidio(v);
  });

  Object.assign(CRH.acoes, {
    'aprovar': b => {
      const r = CRH.pedido(+b.dataset.id), s = S();
      if (!r || r.status !== 'pendente') return;
      const a = s.pessoas[r.por], c = s.pessoas[r.aceito];
      a.folgas = CRH.trocaFolgas(a.folgas, r.troca, r.quer);
      c.folgas = CRH.trocaFolgas(c.folgas, r.quer, r.troca);
      r.status = 'aprovado';
      s.trocasMes++;
      s.historico.unshift('Aprovada: ' + a.nome + ' e ' + c.nome + ' trocaram folgas (' + CRH.NOMES_DIAS[r.quer] + ' e ' + CRH.NOMES_DIAS[r.troca] + ').');
      renderEscala();
      toast('Troca aprovada. A escala foi atualizada.');
    },
    'recusar': b => {
      const r = CRH.pedido(+b.dataset.id), s = S();
      if (!r || r.status !== 'pendente') return;
      r.status = 'recusado';
      s.historico.unshift('Recusada: pedido de ' + s.pessoas[r.por].nome + ' para folgar ' + CRH.NO_DIA[r.quer] + '.');
      renderEscala();
      toast('Troca recusada. A escala continua igual.');
    },
    'remover-aviso': b => { S().avisos = S().avisos.filter(a => a.id !== +b.dataset.id); renderHome(); toast('Aviso removido.'); },
    'filtro-msg': b => { CRH.ui.filtroMsg = b.dataset.tipo; renderRelatos(); },
    'responder': b => abrirResponder(+b.dataset.id),
    'frase': b => { const campo = $('#resp-texto'); campo.value = FRASES[b.dataset.tipo][+b.dataset.i]; campo.focus(); },
    'enviar-resposta': b => {
      const m = S().mensagens.find(x => x.id === +b.dataset.id), texto = $('#resp-texto').value.trim();
      if (texto.length < 3) {
        const erro = $('#resp-erro');
        erro.textContent = 'Escreva a resposta antes de enviar.';
        erro.hidden = false;
        return;
      }
      m.resposta = { texto, quando: 'agora', lida: false };
      fecharFolha();
      renderRelatos();
      toast('Resposta enviada. Ela chega ao colaborador sem revelar quem escreveu.');
    },
    'salvar-subsidio': () => {
      S().subsidio = +$('#sub-barra').value;
      renderAtend();
      toast('Subsídio de ' + S().subsidio + '% salvo. Os funcionários já veem o novo preço.');
    },
    'escolher-assinatura': b => {
      S().assinatura = b.dataset.id;
      renderPlanos();
      toast('Plano ' + CRH.assinatura(b.dataset.id).nome + ' ativado (demonstração).');
    }
  });

  CRH.renderizadores.gestor = { home: renderHome, escala: renderEscala, relatos: renderRelatos, atend: renderAtend, planos: renderPlanos };
})();
