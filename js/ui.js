/* ==========================================================
   climaRH · ui.js
   Peças reutilizáveis: ícones, aviso rápido (toast), folha inferior,
   opções de escolha e etiquetas.
   ========================================================== */
'use strict';

CRH.ICONES = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  pulso: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M8.5 12h2l1.2-2 1.6 4 1.2-2h1.5"/>',
  chat: '<path d="M4 5h16v11H10l-6 4z"/>',
  megafone: '<path d="M3 11v2a1 1 0 0 0 1 1h3l8 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M18 9a4 4 0 0 1 0 6"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
  plano: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2 0 3 5 1.5 5 4.5 0 1.2-1 2-2.5 2-1 0-2-.5-2.5-1.5M12 6.5V8m0 8v1.5"/>'
};
CRH.icone = nome => '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + CRH.ICONES[nome] + '</svg>';

CRH.pill = (texto, classe) => '<span class="pill pill-' + classe + '">' + texto + '</span>';

/* etiqueta do nível de clima: tenso (laranja), moderado (amarelo), tranquilo (verde) */
CRH.pillNivel = nivel => CRH.pill(CRH.NIVEIS[nivel].rotulo, CRH.NIVEIS[nivel].cor);

/* etiqueta do tipo de mensagem: denúncia chama mais atenção */
CRH.pillTipo = tipo => CRH.pill(CRH.TIPOS[tipo].rotulo, { relato: 'sol', denuncia: 'quente', sugestao: 'go' }[tipo]);

/* "em 16/12 às 15h30", a partir de { data: 'AAAA-MM-DD', hora: 'HH:MM' } (ambos opcionais) */
CRH.textoOcorrido = o => {
  if (!o) return '';
  const partes = [];
  if (o.data) partes.push('em ' + CRH.fmtIso(o.data));
  if (o.hora) partes.push('às ' + o.hora.replace(':', 'h'));
  return partes.join(' ');
};

/* aviso rápido no pé da tela */
CRH.toast = (() => {
  let tempo;
  return mensagem => {
    const el = CRH.$('#toast');
    el.textContent = mensagem;
    el.hidden = false;
    clearTimeout(tempo);
    tempo = setTimeout(() => { el.hidden = true; }, 4200);
  };
})();

/* folha inferior para pedidos e confirmações */
CRH.abrirFolha = html => {
  CRH.ultimoFoco = document.activeElement;
  CRH.$('#folha-corpo').innerHTML = html;
  CRH.$('#folha').hidden = false;
  CRH.$('#folha-card').focus();
};
CRH.fecharFolha = () => {
  CRH.$('#folha').hidden = true;
  CRH.$('#folha-corpo').innerHTML = '';
  if (CRH.ultimoFoco && CRH.ultimoFoco.focus) {
    try { CRH.ultimoFoco.focus({ preventScroll: true }); } catch (e) { /* sem foco anterior */ }
  }
};

/* opção de escolha (radio) em cartão */
CRH.radio = (nome, valor, titulo, sub, marcado) => {
  const id = nome + '-' + valor;
  return '<label class="radio" for="' + id + '"><input type="radio" id="' + id + '" name="' + nome + '" value="' + valor + '"' + (marcado ? ' checked' : '') +
    '><span><strong>' + titulo + '</strong>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></label>';
};

/* linha de ajuda no fim das telas, sem caixa */
CRH.linhaCVV = () => '<p class="cvv">Precisa de ajuda agora? Ligue para o CVV no <a href="tel:188">188</a> (24 horas) ou para o SAMU no <a href="tel:192">192</a>.</p>';

CRH.avatar = (id, classe) => '<span class="avatar ' + classe + '" aria-hidden="true">' + CRH.esc(CRH.estado.pessoas[id].nome.charAt(0)) + '</span>';
CRH.classeAvatar = id => 'av' + (Object.keys(CRH.estado.pessoas).indexOf(id) % 3);

/* cartão do quadro de avisos (usado na Home do funcionário) */
CRH.ICONE_AVISO = { gestao: 'megafone', atendimento: 'heart', troca: 'cal', relato: 'chat', plano: 'plano', clima: 'sol' };
CRH.ROTULO_AVISO = { gestao: 'Aviso da gestão', atendimento: 'Atendimento', troca: 'Troca de folga', relato: 'Mensagens', plano: 'Seu plano', clima: 'Clima' };
CRH.htmlAviso = a => {
  let botao = '';
  if (a.acao) {
    botao = '<button class="btn btn-neutro btn-sm" data-action="ir" data-aba="' + a.acao.aba + '"' + (a.acao.view ? ' data-view="' + a.acao.view + '"' : '') + '>' + a.acao.rotulo + '</button>';
  } else if (a.ciente) {
    botao = '<button class="btn btn-neutro btn-sm" data-action="ciente" data-id="' + a.ciente + '">Entendi</button>';
  }
  return '<article class="aviso"><span class="aviso-ico t-' + a.tipo + '">' + CRH.icone(CRH.ICONE_AVISO[a.tipo]) + '</span>' +
    '<div class="aviso-corpo"><div class="aviso-topo">' + CRH.pill(CRH.ROTULO_AVISO[a.tipo], 'mudo') +
    (a.quando ? '<span class="small">' + CRH.esc(a.quando) + '</span>' : '') + '</div>' +
    '<h3>' + CRH.esc(a.titulo) + '</h3><p>' + CRH.esc(a.texto) + '</p>' + botao + '</div></article>';
};
