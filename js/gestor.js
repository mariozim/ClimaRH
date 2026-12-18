/* ==========================================================
   climaRH · gestor.js
   Telas da gestão: Home (métricas e avisos), Escala (aprovar trocas),
   Relatos (responder), Atendimento (números) e Planos.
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
    const s = S();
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
        <p class="small">Só o total da equipe. A gestão nunca vê quem agendou. Valores de exemplo.</p>
      </section>

      <section class="card pilha" aria-labelledby="g3">
        <h2 id="g3">Bem-estar da equipe</h2>
        <div class="barras">
          ${barra('Esgotamento ao fim do dia', 45, 100, '', '45%')}
          ${barra('Sono prejudicado pelo trabalho', 36, 100, '', '36%')}
          ${barra('Não consegue desligar do trabalho', 32, 100, '', '32%')}
        </div>
        <p class="small">Funcionários em alerta (nota 4 ou 5), na pesquisa do grupo com 22 pessoas. Grupos com menos de 5 respostas não aparecem.</p>
      </section>

      <div class="card linha-sb"><div><b>Plano ${s.plano === 'subsidiado' ? 'subsidiado' : 'básico'}</b><p class="small">${s.plano === 'subsidiado' ? 'A empresa paga 50% de cada atendimento.' : 'Colaboradores têm desconto nos parceiros.'}</p></div><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="planos">Ver planos</button></div>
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
    let h = `<div class="pilha"><div class="titulo-bloco"><h1>Escala e trocas</h1><p class="lead">Semana de ${CRH.periodo()} da Empresa Exemplo.</p></div>`;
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
    const fim = m.resposta
      ? `<div class="relato-resp"><b>Sua resposta</b><p>${esc(m.resposta.texto)}</p><span class="small">${esc(m.resposta.quando)}</span></div>`
      : `<div class="btns"><button class="btn btn-primario btn-sm" data-action="responder" data-id="${m.id}">Responder</button></div>`;
    return `<article class="card pilha"><div class="linha-sb"><div class="tags">${CRH.pillTipo(m.tipo)}${CRH.pill(esc(m.cat), 'mudo')}</div><span class="small">${esc(m.quando)}${m.exemplo ? ' · exemplo' : ''}</span></div>` +
      `<p>${esc(m.texto)}</p>${quando ? `<p class="small"><b>Ocorrido:</b> ${quando}</p>` : ''}${fim}</article>`;
  }

  function renderRelatos() {
    const s = S(), f = CRH.ui.filtroMsg;
    const total = t => (t === 'todos' ? s.mensagens.length : s.mensagens.filter(m => m.tipo === t).length);
    const filtros = [['todos', 'Todos'], ['relato', 'Relatos'], ['denuncia', 'Denúncias'], ['sugestao', 'Sugestões']];
    const lista = s.mensagens.filter(m => f === 'todos' || m.tipo === f);
    let h = '<div class="pilha"><div class="titulo-bloco"><h1>Relatos e denúncias</h1><p class="lead">Mensagens da equipe, sem nome. Você pode responder, e a resposta chega ao colaborador na aba Relatos dele, sem revelar quem escreveu.</p></div>';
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
     ATENDIMENTO · só números do conjunto
     ====================================================== */
  function renderAtend() {
    const s = S(), sub = s.plano === 'subsidiado';
    const custo = sub ? Math.round(s.atendMes * CRH.valorMedio() / 2) : 0;
    $('#pane-atend').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Atendimento psicológico</h1><p class="lead">A gestão vê só números do conjunto da equipe.</p></div>
      <div class="blocos">
        <div class="card bloco"><b>${s.atendMes}</b><span class="small">atendimentos agendados no mês (exemplo)</span></div>
        <div class="card bloco"><b>${Object.keys(s.pessoas).length}</b><span class="small">colaboradores com acesso</span></div>
      </div>
      <div class="card pilha"><h3>Plano ${sub ? 'subsidiado' : 'básico'}</h3>
        <p class="small">${sub ? 'A empresa paga 50% de cada atendimento.' : 'Os colaboradores pagam o valor com desconto de parceiro.'}</p>
        <p class="lead">Custo estimado para a empresa neste mês: <b>${reais(custo)}</b></p>
        <div class="btns"><button class="btn btn-neutro btn-sm" data-action="ir" data-aba="planos">Ver planos</button></div></div>
      <div class="card pilha"><h3>O que a gestão nunca vê</h3><ul class="lista"><li><span>Quem agendou um atendimento</span></li><li><span>Com qual profissional</span></li><li><span>O que foi conversado nas sessões</span></li></ul></div>
      <p class="small">Quando um colaborador agenda na aba dele, o total ao lado sobe em uma unidade. É só isso que chega aqui.</p></div>`;
  }

  /* ======================================================
     PLANOS · básico (desconto) e subsidiado (empresa racha 50%)
     ====================================================== */
  function cartaoPlano(id, titulo, texto, colab, empresa) {
    const atual = S().plano === id, valor = Math.round(CRH.valorMedio());
    const botao = atual ? '' : `<button class="btn ${id === 'subsidiado' ? 'btn-quente' : 'btn-primario'} btn-bloco" data-action="escolher-plano" data-plano="${id}">${id === 'subsidiado' ? 'Ativar plano subsidiado' : 'Voltar ao plano básico'}</button>`;
    return `<article class="card plano${atual ? ' atual' : ''}">
      <div class="linha-sb"><h2>${titulo}</h2>${atual ? CRH.pill('Plano atual', 'go') : ''}</div>
      <p>${texto}</p>
      <div class="rachar" aria-hidden="true"><i class="col" style="width:${colab / valor * 100}%"></i><i class="emp" style="width:${empresa / valor * 100}%"></i></div>
      <div class="divisao"><div><b>${reais(colab)}</b><span><i class="pt col"></i>Colaborador paga</span></div><div><b>${reais(empresa)}</b><span><i class="pt emp"></i>Empresa paga</span></div></div>
      <p class="small">Exemplo com um atendimento de ${reais(valor)}.</p>${botao}</article>`;
  }

  function renderPlanos() {
    const s = S(), valor = CRH.valorMedio(), sub = Math.round(s.atendMes * valor / 2);
    $('#pane-planos').innerHTML = `<div class="pilha">
      <div class="titulo-bloco"><h1>Planos</h1><p class="lead">Escolha como a empresa apoia o atendimento psicológico dos colaboradores.</p></div>
      ${cartaoPlano('basico', 'Básico', 'Os colaboradores ganham desconto nos psicólogos parceiros e pagam o valor do atendimento sozinhos.', valor, 0)}
      ${cartaoPlano('subsidiado', 'Subsidiado', 'A empresa divide o valor de cada atendimento com o colaborador, metade para cada um.', valor / 2, valor / 2)}
      <div class="card pilha"><h3>Custo estimado para a empresa</h3>
        <div class="divisao"><div><b>${reais(0)}</b><span>Plano básico, por mês</span></div><div><b>${reais(sub)}</b><span>Plano subsidiado, por mês</span></div></div>
        <p class="small">Conta com ${s.atendMes} atendimentos no mês, de ${reais(Math.round(valor))} em média. Valores de exemplo, sem a mensalidade da plataforma.</p></div>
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
    'escolher-plano': b => {
      S().plano = b.dataset.plano;
      renderPlanos();
      toast(S().plano === 'subsidiado' ? 'Plano subsidiado ativado. Os funcionários veem que a empresa paga 50%.' : 'Plano básico ativado.');
    }
  });

  CRH.renderizadores.gestor = { home: renderHome, escala: renderEscala, relatos: renderRelatos, atend: renderAtend, planos: renderPlanos };
})();
