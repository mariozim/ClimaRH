/* ==========================================================
   climaRH · data.js
   Objeto global CRH, datas, dados de exemplo e regras da troca de folgas.
   Carregue este arquivo primeiro.
   ========================================================== */
'use strict';

const CRH = {
  EU: 'ana',          // funcionária usada na demonstração
  estado: null,       // dados da sessão (veja novoEstado)
  acoes: {},          // ações de clique, registradas por cada módulo
  renderizadores: {}, // funções que desenham cada aba, por perfil
  ui: {
    perfil: null,         // 'func' ou 'gestor'
    aba: 'home',
    diaSel: 0,
    modalidade: 'todas',
    relatoView: 'novo',   // 'novo' ou 'respostas'
    relatoEnviado: false,
    filtroMsg: 'todos',
    climaEnviado: false
  }
};

/* ---------- utilidades ---------- */
CRH.$ = (seletor, raiz) => (raiz || document).querySelector(seletor);
CRH.esc = texto => String(texto).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
CRH.reais = valor => {                       // 80 vira "R$ 80", 77.6 vira "R$ 77,60"
  const centavos = Math.round(valor * 100);
  return 'R$ ' + (centavos % 100 === 0 ? centavos / 100 : (centavos / 100).toFixed(2).replace('.', ','));
};
CRH.arred = valor => Math.round(valor * 100) / 100;
CRH.pad = n => String(n).padStart(2, '0');

/* ---------- datas: a escala mostrada é sempre a da semana seguinte ---------- */
CRH.NOMES_DIAS = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
CRH.DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
CRH.DIAS_LONGOS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'];
CRH.NO_DIA = CRH.NOMES_DIAS.map((d, i) => (i < 5 ? 'na ' : 'no ') + d);
CRH.NO_DIA_LONGO = CRH.DIAS_LONGOS.map((d, i) => (i < 5 ? 'na ' : 'no ') + d.toLowerCase());
CRH.DE_DIA = CRH.NOMES_DIAS.map(d => 'de ' + d);
CRH.MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
CRH.MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

CRH.inicioSemana = (() => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  const diaSemana = (d.getDay() + 6) % 7;      // segunda = 0
  d.setDate(d.getDate() + 7 - diaSemana);      // próxima segunda
  return d;
})();
CRH.data = i => { const d = new Date(CRH.inicioSemana); d.setDate(d.getDate() + i); return d; };
CRH.num = i => CRH.data(i).getDate();
CRH.noDia = i => CRH.NO_DIA[i] + ' (' + CRH.num(i) + ')';                 // "na quarta (23)"
CRH.noDiaLongo = i => CRH.NO_DIA_LONGO[i] + ' (' + CRH.num(i) + ')';      // "na quarta-feira (23)"
CRH.deDia = i => CRH.DE_DIA[i];
CRH.listaOu = lista => lista.map(CRH.deDia).join(' ou ');
CRH.listaE = lista => lista.map(d => CRH.NOMES_DIAS[d]).join(' e ');
CRH.dataLonga = i => {                                                   // "dia 25 de dezembro (sexta-feira)"
  const d = CRH.data(i);
  return 'dia ' + CRH.pad(d.getDate()) + ' de ' + CRH.MESES[d.getMonth()] + ' (' + CRH.NOMES_DIAS[i] + (i < 5 ? '-feira' : '') + ')';
};
CRH.horario = (i, hora) => CRH.DIAS_CURTOS[i] + ', ' + CRH.pad(CRH.num(i)) + '/' + CRH.pad(CRH.data(i).getMonth() + 1) + ' · ' + hora;
CRH.periodo = () => {
  const a = CRH.data(0), b = CRH.data(6);
  return a.getMonth() === b.getMonth()
    ? a.getDate() + ' a ' + b.getDate() + ' de ' + CRH.MESES[b.getMonth()]
    : a.getDate() + ' de ' + CRH.MESES_CURTOS[a.getMonth()] + ' a ' + b.getDate() + ' de ' + CRH.MESES_CURTOS[b.getMonth()];
};
CRH.isoDiasAtras = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + CRH.pad(d.getMonth() + 1) + '-' + CRH.pad(d.getDate()); };
CRH.isoHoje = () => CRH.isoDiasAtras(0);
CRH.fmtIso = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7);
CRH.ultimosMeses = n => {
  const hoje = new Date(), lista = [];
  for (let k = n - 1; k >= 0; k--) lista.push(CRH.MESES_CURTOS[new Date(hoje.getFullYear(), hoje.getMonth() - k, 1).getMonth()]);
  return lista;
};

/* ---------- catálogos ---------- */
CRH.CATEGORIAS = ['Escala e folgas', 'Carga de trabalho', 'Pausas e descanso', 'Relação com a liderança', 'Ambiente e colegas', 'Outro assunto'];
CRH.TIPOS = {
  relato:   { rotulo: 'Relato',   plural: 'Relatos' },
  denuncia: { rotulo: 'Denúncia', plural: 'Denúncias' },
  sugestao: { rotulo: 'Sugestão', plural: 'Sugestões' }
};
/* cheio = preço de mercado; parceiro = preço da rede parceira (o "valor do atendimento") */
CRH.PSICOS = [
  { id: 'p1', nome: 'Dra. Helena Martins', papel: 'Psicóloga clínica', temas: ['Ansiedade', 'Estresse no trabalho'], mods: ['online', 'presencial'], cheio: 120, parceiro: 80, horarios: [[1, '19h'], [3, '18h'], [5, '9h']] },
  { id: 'p2', nome: 'Dr. Paulo Nogueira', papel: 'Psicólogo clínico', temas: ['Sono', 'Esgotamento'], mods: ['online'], cheio: 100, parceiro: 70, horarios: [[0, '20h'], [2, '19h'], [4, '18h']] },
  { id: 'p3', nome: 'Dra. Camila Torres', papel: 'Psicóloga organizacional', temas: ['Rotina de trabalho', 'Autoestima'], mods: ['presencial'], cheio: 130, parceiro: 90, horarios: [[1, '12h'], [3, '12h'], [5, '10h']] },
  { id: 'p4', nome: 'Dr. André Lacerda', papel: 'Psicólogo clínico', temas: ['Luto', 'Relacionamentos'], mods: ['online', 'presencial'], cheio: 110, parceiro: 80, horarios: [[2, '20h'], [4, '19h'], [6, '10h']] }
];
/* desconto por participar do clima: +1% por dia avaliado nos últimos 30 dias, no máximo 5% */
CRH.BONUS_MAX = 5;
CRH.bonusParticipacao = () => {
  const limite = CRH.isoDiasAtras(30);
  return Math.min(CRH.BONUS_MAX, new Set(CRH.estado.participacoes.filter(d => d >= limite)).size);
};
/* preço de uma sessão: valor do parceiro, menos o desconto por participar,
   dividido entre empresa (subsidio, em %) e colaborador */
CRH.preco = (psi, subsidio, bonus) => {
  const valor = CRH.arred(psi.parceiro * (1 - bonus / 100));
  const empresa = CRH.arred(valor * subsidio / 100);
  return {
    base: psi.parceiro, cheio: psi.cheio, valor, empresa, paga: CRH.arred(valor - empresa), subsidio, bonus,
    desconto: Math.round((1 - psi.parceiro / psi.cheio) * 100)
  };
};
/* planos de assinatura da empresa, pela quantidade de colaboradores */
CRH.ASSINATURAS = [
  { id: 'essencial',    nome: 'Essencial',    preco: 99.90,  de: 1,   ate: 50 },
  { id: 'profissional', nome: 'Profissional', preco: 179.90, de: 50,  ate: 100 },
  { id: 'empresarial',  nome: 'Empresarial',  preco: 299.90, de: 100, ate: 200 }
];
CRH.assinatura = id => CRH.ASSINATURAS.find(a => a.id === id);
CRH.assinaturaIndicada = n => CRH.ASSINATURAS.find(a => n <= a.ate) || null;
CRH.valorMedio = () => CRH.PSICOS.reduce((soma, p) => soma + p.parceiro, 0) / CRH.PSICOS.length;
CRH.nomeModalidade = m => (m === 'online' ? 'Online' : 'Presencial');

/* ---------- clima: avaliação anônima (tenso, moderado, tranquilo) ---------- */
CRH.NIVEIS = {
  tenso:     { rotulo: 'Tenso',     cor: 'quente', valor: 15, texto: 'Clima pesado, com pressão ou conflito.' },
  moderado:  { rotulo: 'Moderado',  cor: 'sol',    valor: 50, texto: 'Clima misto, com altos e baixos.' },
  tranquilo: { rotulo: 'Tranquilo', cor: 'go',     valor: 85, texto: 'Clima leve, com apoio entre colegas.' }
};
CRH.nivelDe = v => (v < 34 ? 'tenso' : v < 67 ? 'moderado' : 'tranquilo');
CRH.isoDe = d => d.getFullYear() + '-' + CRH.pad(d.getMonth() + 1) + '-' + CRH.pad(d.getDate());
/* dia i (0 = segunda) da semana ATUAL, em AAAA-MM-DD */
CRH.diaAtualIso = i => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i);
  return CRH.isoDe(d);
};
CRH.mesAtualRef = () => CRH.isoHoje().slice(0, 7);
CRH.periodoAtual = () => {
  const a = new Date(CRH.diaAtualIso(0) + 'T12:00:00'), b = new Date(CRH.diaAtualIso(6) + 'T12:00:00');
  return a.getMonth() === b.getMonth()
    ? a.getDate() + ' a ' + b.getDate() + ' de ' + CRH.MESES[b.getMonth()]
    : a.getDate() + ' de ' + CRH.MESES_CURTOS[a.getMonth()] + ' a ' + b.getDate() + ' de ' + CRH.MESES_CURTOS[b.getMonth()];
};
/* avaliação entra na semana atual se for de um dia dela ou da semana inteira */
CRH.naSemanaAtual = r => (r.periodo === 'dia' && r.ref >= CRH.diaAtualIso(0) && r.ref <= CRH.diaAtualIso(6)) ||
  (r.periodo === 'semana' && r.ref === CRH.diaAtualIso(0));
CRH.resumoClima = lista => {
  const res = { n: lista.length, tenso: 0, moderado: 0, tranquilo: 0, media: 0 };
  lista.forEach(r => { res[r.nivel]++; res.media += r.valor; });
  if (res.n) res.media /= res.n;
  return res;
};
/* avaliações de exemplo: só dos dias que já passaram na semana atual, sem nenhum nome */
CRH.climaExemplo = () => {
  const porDia = [[1, 3, 5], [2, 4, 3], [4, 3, 2], [3, 4, 2], [2, 3, 4], [1, 2, 3], [0, 1, 2]];   // tenso, moderado, tranquilo
  const hoje = (new Date().getDay() + 6) % 7, lista = [];
  const juntar = (periodo, ref, c) => ['tenso', 'moderado', 'tranquilo'].forEach((nivel, k) => {
    for (let n = 0; n < c[k]; n++) lista.push({ periodo, ref, nivel, valor: CRH.NIVEIS[nivel].valor });
  });
  porDia.forEach((c, i) => { if (i <= hoje) juntar('dia', CRH.diaAtualIso(i), c); });
  juntar('semana', CRH.diaAtualIso(0), [2, 4, 3]);
  juntar('mes', CRH.mesAtualRef(), [3, 6, 4]);
  lista.push(
    { periodo: 'dia', ref: CRH.isoHoje(), nivel: 'tenso', valor: CRH.NIVEIS.tenso.valor },
    { periodo: 'dia', ref: CRH.isoHoje(), nivel: 'tranquilo', valor: CRH.NIVEIS.tranquilo.valor },
    { periodo: 'semana', ref: CRH.diaAtualIso(0), nivel: 'tenso', valor: CRH.NIVEIS.tenso.valor },
    { periodo: 'semana', ref: CRH.diaAtualIso(0), nivel: 'tranquilo', valor: CRH.NIVEIS.tranquilo.valor }
  );
  return lista;
};

/* ---------- dados de exemplo (cada "Reiniciar demonstração" recria tudo) ---------- */
CRH.novoEstado = () => ({
  pessoas: {
    ana:    { nome: 'Ana',    folgas: [3, 6] },
    maria:  { nome: 'Maria',  folgas: [0, 4] },
    carlos: { nome: 'Carlos', folgas: [2, 5] },
    joao:   { nome: 'João',   folgas: [1, 6] },
    paula:  { nome: 'Paula',  folgas: [0, 3] },
    rafael: { nome: 'Rafael', folgas: [2, 4] },
    bianca: { nome: 'Bianca', folgas: [1, 5] },
    diego:  { nome: 'Diego',  folgas: [0, 6] }
  },
  /* por = quem pede · quer = dia que quer folgar · oferece = folgas que oferece
     aceito = quem aceitou · troca = folga oferecida que o colega assumiu */
  pedidos: [
    { id: 1, por: 'maria',  quer: 2, oferece: [0, 4], status: 'pendente', aceito: 'carlos', troca: 4 },
    { id: 2, por: 'joao',   quer: 3, oferece: [1, 6], status: 'aberto' },
    { id: 3, por: 'bianca', quer: 0, oferece: [5],    status: 'aberto' }
  ],
  seqPedido: 3,
  mensagens: [
    { id: 1, tipo: 'denuncia', cat: 'Ambiente e colegas', texto: 'O colaborador Bruno faz piadas de baixo calão aos estoquistas, gerando constrangimento.', ocorrido: { data: CRH.isoDiasAtras(2), hora: '15:30' }, quando: 'há 1 dia', autor: 'outro', exemplo: true, resposta: null },
    { id: 2, tipo: 'sugestao', cat: 'Pausas e descanso', texto: 'Poderíamos ter um espaço de descanso, com poltronas e silêncio, para usar na pausa do almoço.', ocorrido: null, quando: 'há 3 dias', autor: 'outro', exemplo: true, resposta: null },
    { id: 3, tipo: 'sugestao', cat: 'Escala e folgas', texto: 'Seria bom a escala sair com mais antecedência, para a gente conseguir marcar consultas e outros compromissos.', ocorrido: null, quando: 'há 5 dias', autor: 'outro', exemplo: true, resposta: null },
    { id: 4, tipo: 'relato', cat: 'Carga de trabalho', texto: 'Hoje, o volume de tarefas ficou acima do que a equipe consegue atender e quase não houve tempo para as pausas.', ocorrido: null, quando: 'hoje', autor: 'outro', exemplo: true, resposta: null, climaNivel: 'tenso', climaPeriodo: 'dia', climaRef: CRH.isoHoje() },
    { id: 5, tipo: 'relato', cat: 'Ambiente e colegas', texto: 'Hoje, colegas de outros setores se ofereceram para ajudar e conseguimos resolver as demandas sem correria.', ocorrido: null, quando: 'hoje', autor: 'outro', exemplo: true, resposta: null, climaNivel: 'tranquilo', climaPeriodo: 'dia', climaRef: CRH.isoHoje() },
    { id: 6, tipo: 'relato', cat: 'Escala e folgas', texto: 'Nesta semana, mudanças na escala em cima da hora dificultaram a organização dos compromissos e aumentaram a pressão.', ocorrido: null, quando: 'esta semana', autor: 'outro', exemplo: true, resposta: null, climaNivel: 'tenso', climaPeriodo: 'semana', climaRef: CRH.diaAtualIso(0) },
    { id: 7, tipo: 'relato', cat: 'Relação com a liderança', texto: 'Nesta semana, as prioridades foram alinhadas com antecedência e o time colaborou para dividir melhor as tarefas.', ocorrido: null, quando: 'esta semana', autor: 'outro', exemplo: true, resposta: null, climaNivel: 'tranquilo', climaPeriodo: 'semana', climaRef: CRH.diaAtualIso(0) }
  ],
  seqMsg: 7,
  avisos: [
    { id: 1, titulo: 'Pedidos de troca de folga', texto: 'A escala da próxima semana já está publicada. Pedidos de troca podem ser feitos até quarta-feira, às 18h.', quando: 'há 2 dias' },
    { id: 2, titulo: 'Roda de conversa sobre sono e descanso', texto: 'Na sexta-feira, às 15h, teremos uma roda de conversa com uma psicóloga da rede parceira. A participação é opcional.', quando: 'há 4 dias' }
  ],
  seqAviso: 2,
  subsidio: 50,               // % do atendimento que a empresa paga (o gestor escolhe na aba Atendimento)
  assinatura: 'essencial',    // plano da empresa
  participacoes: [CRH.isoDiasAtras(3), CRH.isoDiasAtras(8)],   // dias em que a Ana avaliou o clima (só a data)
  /* atendimentos de colegas: a gestão vê quem e com quem, nunca o motivo */
  atendimentos: [
    { id: 1, pessoa: 'maria',  pid: 'p1', dia: 1, hora: '19h', mod: 'online',     fase: 'acompanhamento' },
    { id: 2, pessoa: 'carlos', pid: 'p2', dia: 2, hora: '19h', mod: 'online',     fase: 'acompanhamento' },
    { id: 3, pessoa: 'paula',  pid: 'p3', dia: 3, hora: '12h', mod: 'presencial', fase: 'novo' },
    { id: 4, pessoa: 'rafael', pid: 'p4', dia: 4, hora: '19h', mod: 'presencial', fase: 'acompanhamento' }
  ],
  agendamento: null,          // { pid, horario, mod }
  triagem: false,
  atendMes: 12,
  atendHistorico: [4, 6, 7, 9, 10],   // cinco meses anteriores (exemplo)
  trocasMes: 6,
  dispensados: [],
  historico: [],
  clima: CRH.climaExemplo()   // { periodo: 'dia'|'semana'|'mes', ref, nivel, valor }, sem identificação
});
CRH.estado = CRH.novoEstado();

/* ---------- regras da troca de folgas ---------- */
CRH.ativo = pedido => pedido.status === 'aberto' || pedido.status === 'pendente';
CRH.pedido = id => CRH.estado.pedidos.find(r => r.id === id);
/* folgas que a pessoa pode assumir: só quem folga no dia pedido aceita,
   e a folga oferecida não pode ser uma que ela já tem */
/* regra: uma troca por semana. Quem já tem troca pendente ou aprovada não pede nem aceita outra */
CRH.trocaNaSemana = pessoaId => CRH.estado.pedidos.find(r =>
  (r.status === 'pendente' || r.status === 'aprovado') && (r.por === pessoaId || r.aceito === pessoaId));
CRH.podePedir = () => !CRH.meuPedidoAtivo() && !CRH.trocaNaSemana(CRH.EU);
CRH.elegiveis = (pedido, pessoaId) => {
  const p = CRH.estado.pessoas[pessoaId];
  if (pedido.por === pessoaId || pedido.status !== 'aberto' || CRH.trocaNaSemana(pessoaId) || !p.folgas.includes(pedido.quer)) return [];
  return pedido.oferece.filter(d => !p.folgas.includes(d));
};
CRH.trocaFolgas = (folgas, tira, poe) => folgas.filter(d => d !== tira).concat(poe).sort((a, b) => a - b);
CRH.meuPedidoAtivo = () => CRH.estado.pedidos.find(r => r.por === CRH.EU && CRH.ativo(r));
CRH.minhasTrocas = () => CRH.estado.pedidos.filter(r => {
  if (r.por !== CRH.EU && r.aceito !== CRH.EU) return false;
  if (r.status === 'aberto') return r.por === CRH.EU;
  if (r.status === 'pendente') return true;
  return !r.lido;
});
/* texto de cada situação da troca, do ponto de vista da Ana */
CRH.infoTroca = r => {
  const eu = r.por === CRH.EU, nome = id => CRH.estado.pessoas[id].nome;
  if (r.status === 'aberto') {
    return { tom: 'quente', titulo: 'Seu pedido está aberto', cancelar: true,
      texto: 'Você pediu folga ' + CRH.noDia(r.quer) + ' e oferece a folga ' + CRH.listaOu(r.oferece) + '. Ninguém aceitou ainda.' };
  }
  if (r.status === 'pendente') {
    return { tom: 'quente', titulo: 'Troca solicitada, aguardando aprovação',
      texto: eu
        ? nome(r.aceito) + ' aceitou em troca da folga ' + CRH.deDia(r.troca) + '. O gestor precisa aprovar.'
        : 'Você aceitou o pedido de ' + nome(r.por) + ': folgaria ' + CRH.noDia(r.troca) + ' no lugar da folga ' + CRH.deDia(r.quer) + '. O gestor precisa aprovar.' };
  }
  if (r.status === 'aprovado') {
    const folga = eu ? r.quer : r.troca, trabalha = eu ? r.troca : r.quer;
    return { tom: 'go', titulo: 'Sua troca de folga foi aprovada', ciente: true,
      texto: 'Você folga ' + CRH.noDiaLongo(folga) + ' e trabalha ' + CRH.noDiaLongo(trabalha) + '.' };
  }
  return { tom: 'quente', titulo: 'Troca não aprovada', ciente: true,
    texto: 'O gestor não aprovou. Sua escala continua como estava.' };
};

/* ---------- mensagens (relatos, denúncias e sugestões) ---------- */
CRH.respostasNaoLidas = () => CRH.estado.mensagens.filter(m => m.resposta && !m.resposta.lida).length;
CRH.semResposta = () => CRH.estado.mensagens.filter(m => !m.resposta);
