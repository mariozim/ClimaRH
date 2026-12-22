/* ==========================================================
   climaRH · app.js
   Entrada, navegação entre abas e eventos gerais. Carregue por último.
   ========================================================== */
(function () {
  'use strict';

  const { $ } = CRH;

  /* abas do rodapé: [id, rótulo, ícone] */
  const ABAS = {
    func: [['home', 'Home', 'home'], ['escala', 'Escala', 'cal'], ['atend', 'Atendimento', 'heart'], ['relatos', 'Sugestões', 'chat'], ['clima', 'Clima', 'sol']],   // na aba do funcionário, "relatos" é a aba Sugestões
    gestor: [['home', 'Home', 'home'], ['escala', 'Escala', 'cal'], ['relatos', 'Relatos', 'chat'], ['atend', 'Atendimento', 'heart'], ['clima', 'Clima', 'sol'], ['planos', 'Planos', 'plano']]
  };
  const TODAS = ['home', 'escala', 'atend', 'relatos', 'clima', 'planos'];

  CRH.atualizarAbas = () => {
    const { perfil, aba } = CRH.ui;
    if (!perfil) return;
    const novas = perfil === 'func' ? CRH.respostasNaoLidas() : 0;
    $('#abas').dataset.n = ABAS[perfil].length;
    $('#abas').innerHTML = ABAS[perfil].map(t =>
      `<button class="aba-btn" data-action="aba" data-aba="${t[0]}"${aba === t[0] ? ' aria-current="page"' : ''}>${CRH.icone(t[2])}<span>${t[1]}</span>` +
      (t[0] === 'relatos' && novas ? '<i class="aba-ponto" aria-label="resposta nova"></i>' : '') + '</button>').join('');
  };

  CRH.renderAba = () => {
    const { perfil, aba } = CRH.ui;
    TODAS.forEach(k => { $('#pane-' + k).hidden = (k !== aba); });
    CRH.renderizadores[perfil][aba]();
    CRH.atualizarAbas();
  };

  CRH.irPara = aba => {
    CRH.ui.aba = aba;
    CRH.renderAba();
    window.scrollTo(0, 0);
  };

  function reiniciar() {
    CRH.fecharFolha();
    CRH.estado = CRH.novoEstado();
    Object.assign(CRH.ui, { aba: 'home', diaSel: 0, modalidade: 'todas', relatoView: 'novo', relatoEnviado: false, filtroMsg: 'todos', climaEnviado: false });
    TODAS.forEach(k => { $('#pane-' + k).innerHTML = ''; });
  }

  Object.assign(CRH.acoes, {
    'entrar': b => {
      CRH.ui.perfil = b.dataset.perfil;
      if (CRH.ui.perfil === 'func') {
        const combina = CRH.estado.pedidos.find(r => CRH.elegiveis(r, CRH.EU).length && !CRH.estado.dispensados.includes(r.id));
        CRH.ui.diaSel = combina ? combina.quer : 0;
      }
      $('#tela-entrada').hidden = true;
      $('#app').hidden = false;
      CRH.irPara('home');
    },
    'sair': () => {
      CRH.fecharFolha();
      CRH.ui.perfil = null;
      $('#app').hidden = true;
      $('#tela-entrada').hidden = false;
      window.scrollTo(0, 0);
    },
    'reiniciar': () => { reiniciar(); CRH.toast('Demonstração reiniciada.'); },
    'aba': b => CRH.irPara(b.dataset.aba),
    'ir': b => {
      if (b.dataset.view) {
        CRH.ui.relatoView = b.dataset.view;
        CRH.ui.relatoEnviado = false;
      }
      CRH.irPara(b.dataset.aba);
    },
    'fechar': () => CRH.fecharFolha(),
    'fundo': (b, e) => { if (e.target === b) CRH.fecharFolha(); }
  });

  /* um único ouvinte de clique para todos os botões com data-action */
  document.addEventListener('click', e => {
    const botao = e.target.closest('[data-action]');
    if (!botao || botao.disabled) return;
    const acao = CRH.acoes[botao.dataset.action];
    if (acao) acao(botao, e);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#folha').hidden) CRH.fecharFolha();
  });
})();
