/* ════════════════════════════════════════════════════════════════
   BÚSSOLA DE ESTUDOS — ENGINE (núcleo de cálculo)
   Datas, ciclo 5+1+1, agendamento de tópicos, revisões e simulados.
   Sem DOM: carregável no navegador (script clássico) e no Node (testes).
   Depende dos globais STATE e EDITAIS, definidos pelo app.
   Testes: node --test tests/engine.test.js  (a partir da pasta app/)
   ════════════════════════════════════════════════════════════════ */

function fmt(d){ const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),dd=String(d.getDate()).padStart(2,"0"); return `${y}-${m}-${dd}`; }
function parseDate(s){ const p=s.split("-"); return new Date(+p[0],+p[1]-1,+p[2]); }

function isDiaLivre(dow){ return (STATE.diasLivres||[]).includes(dow); }
function isDiaEstudo(dow){ return !isDiaLivre(dow); }

// Posição no ciclo 5+1+1 para uma dateKey (conta dias disponíveis desde inicio)
// Retorna: 0-4=conteúdo, 5=Retorno Técnico, 6=Exercícios, -1=dia livre ou antes do início
// Memoizado (B9): cache por dateKey, invalidado quando inicio/diasLivres mudam.
let _cicloCache=new Map(), _cicloSig="";
function _engineSig(){ return (STATE.inicio||"")+"|"+((STATE.diasLivres||[]).join(",")); }
function getCicloPos(dateKey){
  if(!STATE.inicio||dateKey<STATE.inicio) return -1;
  /* Plano vivo: a posição é a da sessão, e não a do calendário. Dia que não é
     sessão de ciclo responde 0, que as telas leem como dia comum. */
  if(_vivo()){
    if(STATE.prova&&dateKey>STATE.prova) return -1;
    const t=tipoDoDia(dateKey);
    if(t==="descanso") return -1;
    if(t==="rt") return 5;
    if(t==="ex") return 6;
    return t==="conteudo"?((_entrada(dateKey)||{}).p||0):0;
  }
  const sig=_engineSig();
  if(sig!==_cicloSig){ _cicloCache.clear(); _cicloSig=sig; }
  if(_cicloCache.has(dateKey)) return _cicloCache.get(dateKey);
  const diasLivres=STATE.diasLivres||[];
  const d=parseDate(dateKey);
  let pos;
  if(diasLivres.includes(d.getDay())) pos=-1;
  else{
    const ini=parseDate(STATE.inicio);
    let avail=0;
    for(let x=new Date(ini);fmt(x)<dateKey;x.setDate(x.getDate()+1)){
      if(!diasLivres.includes(x.getDay())) avail++;
    }
    pos=avail%7; // 0-4=conteúdo, 5=retorno, 6=exercícios
  }
  _cicloCache.set(dateKey,pos);
  return pos;
}

// Nº da revisão (dia de Exercícios) até a data — memoizado (B9)
let _numRevCache=new Map(), _numRevSig="";
function getNumRevisao(dateKey){
  if(!STATE.inicio) return 1;
  if(_vivo()){ const e=_entrada(dateKey); return e?(e.t==="ex"?e.c+1:Math.max(1,e.c)):1; }
  const sig=_engineSig();
  if(sig!==_numRevSig){ _numRevCache.clear(); _numRevSig=sig; }
  if(_numRevCache.has(dateKey)) return _numRevCache.get(dateKey);
  let count=0;
  let d=parseDate(STATE.inicio);
  while(fmt(d)<=dateKey){
    if(getCicloPos(fmt(d))===6) count++;
    d.setDate(d.getDate()+1);
  }
  const out=Math.max(1, count);
  _numRevCache.set(dateKey,out);
  return out;
}

function getMaterias(){ const ed=EDITAIS[STATE.prefeitura]||EDITAIS[Object.keys(EDITAIS)[0]]; return ed?JSON.parse(JSON.stringify(ed.materias)):[]; }
function getTopicos(){ const ed=EDITAIS[STATE.prefeitura]||EDITAIS[Object.keys(EDITAIS)[0]]; return ed?ed.topicos:{}; }

/* ══════════════════════════════════════════════════════════════════
   ORDEM DE ESTUDO DO CRONOGRAMA (14/09/2026)
   Ate aqui o plano distribuia os topicos numa ordem so: materia mais
   pesada primeiro, e dentro dela a ordem do edital. Funciona, mas ensina
   na ordem errada. Na CPA, por exemplo, o aluno via os 43 topicos de
   Produtos antes de saber quem regula o mercado, que e a materia 1.
   A Analise do Edital de cada certificacao ja publicava uma ordem de
   estudo pensada para reduzir retrabalho. Agora o cronograma segue
   exatamente essa ordem, e as duas coisas param de se contradizer.
   Como funciona: cada receita e uma lista de fatias, na forma
   { m: nome da materia, de: primeiro topico, ate: ultimo topico }, com
   numeracao de 1 e limites inclusivos, na ordem do editais.js.
   Tres garantias, e elas importam mais que a receita em si:
   1. Topico que a receita nao citar entra no fim, na ordem antiga. Se o
      edital ganhar topico novo depois, ninguem fica sem ele.
   2. Se a conta nao fechar, a funcao devolve a ordem antiga inteira.
      Receita errada nao derruba plano.
   3. So vale para plano criado a partir de agora (STATE.ordemPlano).
      Mudar a ordem de um plano em andamento embaralharia o historico,
      porque o vinculo entre dia e topico e posicional.
   ══════════════════════════════════════════════════════════════════ */
const ORDEM_RECOMENDADA={
  "cpaAnbima":[
    { m:"Estrutura e Dinâmica do Sistema Financeiro Nacional", de:1,  ate:6  },
    { m:"Estrutura e Dinâmica do Sistema Financeiro Nacional", de:19, ate:22 },
    { m:"Produtos do Mercado Financeiro",                      de:1,  ate:11 },
    { m:"Produtos do Mercado Financeiro",                      de:12, ate:28 },
    { m:"Relacionamento com o Cliente",                        de:23, ate:32 },
    { m:"Estrutura e Dinâmica do Sistema Financeiro Nacional", de:7,  ate:18 },
    { m:"Produtos do Mercado Financeiro",                      de:29, ate:43 },
    { m:"Relacionamento com o Cliente",                        de:1,  ate:22 },
    { m:"Inovação e Desenvolvimento de Mercado",               de:1,  ate:11 }
  ],
  "cproRAnbima":[
    { m:"Análise de informações do cliente",                   de:1,  ate:25 },
    { m:"Indicação de investimentos",                          de:1,  ate:12 },
    { m:"Prospecção e relacionamento com a pessoa investidora",de:20, ate:25 },
    { m:"Indicação de investimentos",                          de:13, ate:32 },
    { m:"Indicação de investimentos",                          de:37, ate:46 },
    { m:"Análise de portfólio e monitoramento da carteira",    de:1,  ate:25 },
    { m:"Prospecção e relacionamento com a pessoa investidora",de:1,  ate:19 },
    { m:"Indicação de investimentos",                          de:33, ate:36 },
    { m:"Indicação de investimentos",                          de:47, ate:50 }
  ],
  /* Formacao em Gestao de Patrimonio: a ordem e a sequencia das nove areas
     definida pelo dono, cada area inteira. Aqui peso e pedagogia nao brigam,
     porque os pesos sao iguais, mas a receita fica registrada de proposito:
     assim a ordem nao depende da estabilidade do sort por peso. */
  "gestaoPatrimonio":[
    { m:"Macroeconomia",            de:1, ate:4  },
    { m:"Gestão de carteiras",      de:1, ate:4  },
    { m:"Renda fixa avançada",      de:1, ate:3  },
    { m:"Mercado internacional",    de:1, ate:4  },
    { m:"Gestão de riscos",         de:1, ate:4  },
    { m:"Planejamento sucessório",  de:1, ate:4  },
    { m:"Tributação patrimonial",   de:1, ate:2  },
    { m:"Finanças comportamentais", de:1, ate:2  },
    { m:"Negociação avançada",      de:1, ate:2  }
  ]
};
/* Ordem historica: materia mais pesada primeiro, topicos na ordem do edital. */
function _sequenciaPorPeso(){
  const materias=getMaterias().slice().sort((a,b)=>b.peso-a.peso);
  const topicos=getTopicos();
  const todos=[];
  materias.forEach(m=>(topicos[m.nome]||[]).forEach(t=>todos.push({mat:m.nome,top:t,peso:m.peso})));
  return todos;
}
/* FONTE UNICA da ordem do plano. Todo lugar que precisa da lista corrida de
   topicos chama esta funcao, senao a cobertura calcula uma ordem e o
   cronograma distribui outra. */
function getSequenciaTopicos(){
  const padrao=_sequenciaPorPeso();
  const receita=ORDEM_RECOMENDADA[STATE.prefeitura];
  if(!padrao.length||!receita||STATE.ordemPlano!=="recomendada") return padrao;
  const topicos=getTopicos();
  const pesoDe={}; getMaterias().forEach(m=>{ pesoDe[m.nome]=m.peso; });
  const usados=new Set(), seq=[];
  receita.forEach(faixa=>{
    const lista=topicos[faixa.m]||[];
    const ate=Math.min(faixa.ate,lista.length);
    for(let i=faixa.de;i<=ate;i++){
      const t=lista[i-1];
      if(t==null) continue;
      const chave=faixa.m+"||"+t;
      if(usados.has(chave)) continue;
      usados.add(chave);
      seq.push({mat:faixa.m,top:t,peso:pesoDe[faixa.m]});
    }
  });
  padrao.forEach(t=>{
    const chave=t.mat+"||"+t.top;
    if(!usados.has(chave)){ usados.add(chave); seq.push(t); }
  });
  return seq.length===padrao.length?seq:padrao;
}

function getExtrasDoDia(dateKey){ return (STATE.extrasPorDia||{})[dateKey]||[]; }

// Todos os tópicos de um dia: base (densidade dinâmica) + extras de recuperação
function getTopicosDoDia(dateKey){
  const out=[...getTopicosDiaBase(dateKey)];
  getExtrasDoDia(dateKey).forEach(t=>out.push(t));
  return out;
}

function getTopicoDiaByKey(dateKey){
  // Wrapper backward-compat: retorna apenas o 1º tópico do dia
  const tops=getTopicosDiaBase(dateKey);
  return tops.length?tops[0]:null;
}

/* Densidade de tópicos/dia — FONTE ÚNICA usada pelo agendamento real
   (getTopicosDiaBase) e pelo esperado do mapa de calor (calcExpectedPerSubject). */
function _densityFor(todos){
  const diasLivres=STATE.diasLivres||[];
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  let totalContent=0, avail=0;
  const _lim=getLimiteConteudo();
  if(_lim){
    for(let x=new Date(ini);x<_lim;x.setDate(x.getDate()+1)){
      if(!diasLivres.includes(x.getDay())){ if(avail%7<=4&&fmt(x)!==STATE.inicio) totalContent++; avail++; }
    }
    totalContent=Math.max(1,totalContent);
  } else { totalContent=Math.max(1,todos.length); }
  // Base de 30 min por topico (decisao do dono em 28/09/2026, substituindo os
  // 45 min adotados em 31/08/2026). Com 30 min: 1h/dia = 2 topicos, 2h = 4,
  // 3h = 6, 4h = 8, 6h = 12.
  // Sem teto arbitrario: quem limita e a hora disponivel, nao um numero magico.
  const maxByHoras=Math.max(1,Math.floor((STATE.horasDia||3)/MIN_POR_TOPICO_H));
  /* Densidade = CAPACIDADE da hora, e nao o minimo necessario para caber no
     prazo (decisao do dono em 31/08/2026). O objetivo e terminar o conteudo o
     quanto antes e sobrar tempo para revisitar. Antes era
     Math.min(maxByHoras, necessario), o que espichava o conteudo ate a prova.
     Consequencia: coberto todo o edital, getTopicosDiaBase da a volta na lista
     (o `% todos.length`) e comeca uma segunda passagem. */
  return maxByHoras;
}

/* Horas por topico: 30 min, cobrindo leitura + revisao + exercicio.
   Fonte unica: mudou aqui, mudou no agendamento, no esperado do mapa de calor
   e no diagnostico de cobertura. */
const MIN_POR_TOPICO_H=0.5;

/* Quando o conteudo termina, e ate quando a prova poderia ser antecipada.
   Com a densidade na capacidade da hora, quem estuda bastante fecha o edital
   muito antes da Revisao Geral. Isso nao e problema: e uma oportunidade de
   marcar a prova mais cedo. Esta funcao calcula a data mais cedo possivel,
   respeitando o encadeamento: ultimo conteudo, Revisao Geral no dia +7, prova
   no dia +8.
   Devolve null quando nao ha prova definida ou quando o edital nao cabe. */
function calcAntecipacao(){
  if(!STATE.inicio||!STATE.prova) return null;
  if(_vivo()){
    if(STATE.provaAuto) return null;              // a data já é a mais cedo possível
    const s=simularPlano({prova:STATE.prova});
    if(!s||s.faltam||!s.restantes) return null;
    const folga=_difDias(s.previsao,STATE.prova);
    return {fimConteudo:s.fim,provaMinima:s.previsao,diasFolga:folga,semanasFolga:Math.floor(folga/7),podeAntecipar:folga>=14};
  }
  const materias=getMaterias();
  const topicos=getTopicos();
  let total=0; materias.forEach(m=>total+=(topicos[m.nome]||[]).length);
  if(!total) return null;

  const lim=getLimiteConteudo();
  if(!lim) return null;
  const density=_densityFor(new Array(total));
  const diasNecessarios=Math.ceil(total/density);

  // Caminha o calendario UMA vez contando dias de conteudo ate fechar o edital.
  const diasLivres=STATE.diasLivres||[];
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  let n=0, av=0, fim=null;
  for(let x=new Date(ini);x<lim;x.setDate(x.getDate()+1)){
    if(diasLivres.includes(x.getDay())) continue;
    if(av%7<=4&&fmt(x)!==STATE.inicio){ n++; if(n>=diasNecessarios){ fim=fmt(x); break; } }
    av++;
  }
  if(!fim) return null;                      // nao fecha dentro do prazo

  // prova = ultimo dia de conteudo + 8 (Revisao Geral cai em +7)
  const pm=parseDate(fim); pm.setDate(pm.getDate()+8);
  const provaMinima=fmt(pm);
  const diasFolga=Math.round((parseDate(STATE.prova)-pm)/86400000);
  return {fimConteudo:fim,provaMinima,diasFolga,
          semanasFolga:Math.floor(diasFolga/7),
          podeAntecipar:diasFolga>=14};
}

/* Prazo do conteudo a partir do PLANO, sem depender da data da prova.
   E o que permite a Bussola SUGERIR a data do exame em vez de pedir que o
   aluno adivinhe. A conta e a mesma de calcAntecipacao, so que sem teto:
   density = capacidade da hora; dias de conteudo = total / density; caminha
   o calendario respeitando os dias de descanso e o ciclo 5+1+1 (posicoes 0 a 4
   sao conteudo); o primeiro dia nao conta, e Orientacoes do Coach.
   provaSugerida = ultimo dia de conteudo + 8, porque a Revisao Geral cai em +7.
   Devolve null sem inicio, sem edital ou com a semana toda de descanso. */
function calcPrazoConteudo(){
  if(!STATE.inicio) return null;
  const materias=getMaterias();
  const topicos=getTopicos();
  let total=0; materias.forEach(m=>total+=(topicos[m.nome]||[]).length);
  if(!total) return null;
  const diasLivres=STATE.diasLivres||[];
  if(diasLivres.length>=7) return null;
  const density=Math.max(1,Math.floor((STATE.horasDia||3)/MIN_POR_TOPICO_H));
  const diasNecessarios=Math.ceil(total/density);
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  let n=0, av=0, fim=null;
  const x=new Date(ini);
  for(let guard=0;guard<3650;guard++){
    if(!diasLivres.includes(x.getDay())){
      if(av%7<=4&&fmt(x)!==STATE.inicio){ n++; if(n>=diasNecessarios){ fim=fmt(x); break; } }
      av++;
    }
    x.setDate(x.getDate()+1);
  }
  if(!fim) return null;
  const pv=parseDate(fim); pv.setDate(pv.getDate()+8);
  return {total,density,diasConteudo:diasNecessarios,
          fimConteudo:fim,provaSugerida:fmt(pv),
          diasCorridos:Math.round((pv-ini)/86400000)};
}

/* Diagnostico de cobertura do edital.
   Responde a pergunta que o aluno nao tinha como fazer: "com esta data de prova
   e estas horas por dia, eu termino o edital?" Devolve tudo o que a UI precisa
   para avisar, inclusive QUAIS materias ficam de fora.
   Antes desta funcao o excedente era descartado em silencio. */
function _coberturaViva(materias,topicos,total){
  const s=simularPlano({prova:STATE.prova}), h=STATE.horasDia||3, livres=STATE.diasLivres||[];
  if(!s) return {cobre:true,total:total,agendados:total,faltam:0,materias:[]};
  const por={}; s.fora.forEach(function(t){ por[t.mat]=(por[t.mat]||0)+1; });
  const fora=materias.filter(function(m){ return por[m.nome]; }).map(function(m){
    const t=(topicos[m.nome]||[]).length; return {nome:m.nome,peso:m.peso,total:t,agendados:t-por[m.nome],faltam:por[m.nome]}; });
  const semLivres=s.faltam&&livres.length?simularPlano({prova:STATE.prova,diasLivres:[]}):null;
  const cobrem=s.horasQueCobrem||0;
  return {cobre:!s.faltam,total:total,agendados:s.cabem,faltam:s.faltam,density:s.n,densNecessaria:cobrem/MIN_POR_TOPICO_H,
    horasNecessarias:cobrem,horasAtuais:h,limiteConteudo:s.rg,materias:fora,
    sugestoes:{horas:{necessarias:cobrem,atuais:h,basta:cobrem>h},
      diasLivres:{atuais:livres.length,ganho:semLivres?s.faltam-semLivres.faltam:0,resolve:!!semLivres&&!semLivres.faltam},
      prazo:{semanasAMais:Math.max(1,Math.ceil(_difDias(STATE.prova||s.previsao,s.previsao)/7))}}};
}
function calcCoberturaEdital(){
  const materias=getMaterias().slice().sort((a,b)=>b.peso-a.peso);
  const topicos=getTopicos();
  const todos=getSequenciaTopicos();
  const total=todos.length;
  if(!total||!STATE.inicio) return {cobre:true,total:0,agendados:0,faltam:0,materias:[]};
  if(_vivo()) return _coberturaViva(materias,topicos,total);

  const diasLivres=STATE.diasLivres||[];
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  const _lim=getLimiteConteudo();
  // Conta so ate a Revisao Geral: a semana final e de treino, nao de conteudo.
  function _contarDias(livres){
    if(!_lim) return 0;
    let n=0, av=0;
    for(let x=new Date(ini);x<_lim;x.setDate(x.getDate()+1)){
      if(!livres.includes(x.getDay())){ if(av%7<=4&&fmt(x)!==STATE.inicio) n++; av++; }
    }
    return n;
  }
  let diasConteudo=Math.max(0,_contarDias(diasLivres));

  const density=_densityFor(todos);
  const agendados=STATE.prova?Math.min(total,diasConteudo*density):total;
  const faltam=total-agendados;

  // Quais materias ficam de fora, e quanto de cada uma.
  // O corte e sempre na CAUDA da lista, que esta ordenada por peso decrescente:
  // por isso quem some primeiro e a materia de MENOR peso, e ela some inteira.
  const porMateria={};
  materias.forEach(m=>porMateria[m.nome]={nome:m.nome,peso:m.peso,total:(topicos[m.nome]||[]).length,agendados:0});
  for(let i=0;i<agendados;i++) porMateria[todos[i].mat].agendados++;
  const fora=Object.values(porMateria)
    .filter(m=>m.agendados<m.total)
    .map(m=>({nome:m.nome,peso:m.peso,total:m.total,agendados:m.agendados,faltam:m.total-m.agendados}));

  // Horas por dia necessarias para cobrir tudo no prazo atual.
  const densNecessaria=diasConteudo>0?Math.ceil(total/diasConteudo):0;
  const horasNecessarias=densNecessaria*MIN_POR_TOPICO_H;

  // ── Sugestoes concretas, para o aviso nao ser so um diagnostico ──
  // (a) mais horas por dia: numero exato.
  // (b) menos dias de descanso: quanto se ganharia zerando os dias livres.
  // (c) mais prazo: cada semana do ciclo 5+1+1 rende 5 dias de conteudo.
  const diasSemLivres=_contarDias([]);
  const cabeSemLivres=Math.min(total,diasSemLivres*density);
  const sugestoes={
    horas:{necessarias:horasNecessarias,atuais:(STATE.horasDia||3),
           basta:horasNecessarias>(STATE.horasDia||3)},
    diasLivres:{atuais:diasLivres.length,ganho:Math.max(0,cabeSemLivres-agendados),
                resolve:cabeSemLivres>=total},
    prazo:{semanasAMais:Math.max(1,Math.ceil((faltam/density)/5))}
  };
  return {cobre:faltam===0,total,agendados,faltam,diasConteudo,density,
          densNecessaria,horasNecessarias,horasAtuais:(STATE.horasDia||3),
          limiteConteudo:_lim?fmt(_lim):null,sugestoes,materias:fora};
}

/* Retorna TODOS os tópicos base do dia (densidade dinâmica):
   - density = ceil(totalTopics / contentDays), limitado por horasDia
   - Prioriza matérias de maior peso (Conhecimentos Específicos primeiro)
   - Garante cobertura 100% mesmo com início tardio              */
function getTopicosDiaBase(dateKey){
  if(!STATE.inicio||dateKey<STATE.inicio) return [];
  if(_vivo()){
    const h=fmt(new Date()), e=(STATE.agenda||{})[dateKey], d=STATE.dias[dateKey]||{};
    const l=dateKey>h?((_mapaVivo().dias[dateKey]||{}).tops||[])
      :e&&Array.isArray(e.tops)?e.tops
      :Array.isArray(d.topicosFix)?d.topicosFix
      :dateKey===h&&!e?((_mapaVivo().dias[h]||{}).tops||[]):[];
    return l.map(function(t){ return {mat:t.mat,top:t.top,peso:t.peso}; });
  }
  /* CONGELAMENTO. O vinculo entre dia e topico e posicional: o dia 12 do
     plano mostra o 12o topico da lista. Se a lista mudar, e ela muda quando
     o edital ganha topico novo, o dia ja estudado passaria a exibir outro
     assunto e a nota do aluno mudaria de dono. Por isso o primeiro registro
     do dia grava os topicos daquele dia, e a partir dai eles nao se mexem. */
  const _fix=(STATE.dias[dateKey]||{}).topicosFix;
  if(Array.isArray(_fix)&&_fix.length) return _fix.map(t=>({mat:t.mat,top:t.top,peso:t.peso}));
  // Conteudo novo termina na Revisao Geral; dali ate a prova e so treino.
  const _lim=getLimiteConteudo();
  if(_lim&&dateKey>=fmt(_lim)) return [];
  const pos=getCicloPos(dateKey);
  if(pos<0||pos>4) return [];
  // Dia 1 é sempre Orientações do Coach — não recebe tópicos de conteúdo
  if(dateKey===STATE.inicio) return [];
  // Lista corrida de tópicos, na ordem do plano (ver getSequenciaTopicos)
  const todos=getSequenciaTopicos();
  if(!todos.length) return [{mat:"Revisão Geral",top:"Conteúdo do Dia",peso:10}];
  const diasLivres=STATE.diasLivres||[];
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  const density=_densityFor(todos);
  // Índice do dia de conteúdo atual
  let avail=0, conteudo=0;
  for(let x=new Date(ini);fmt(x)<dateKey;x.setDate(x.getDate()+1)){
    if(!diasLivres.includes(x.getDay())){ if(avail%7<=4&&fmt(x)!==STATE.inicio) conteudo++; avail++; }
  }
  const startIdx=(conteudo*density)%todos.length;
  const result=[];
  for(let i=0;i<density;i++) result.push(todos[(startIdx+i)%todos.length]);
  return result;
}

function calcExpectedPerSubject(hojeKey){
  // B5 corrigido: replica exatamente a regra de getTopicosDiaBase
  // (mesma densidade via _densityFor, mesma ordem por peso, Dia 1 excluído).
  if(!STATE.inicio) return {};
  hojeKey=hojeKey||fmt(new Date());
  /* No plano vivo ninguém está atrasado: o que ele espera hoje é o que já foi
     estudado mais a lista de hoje. */
  if(_vivo()){
    const e=topicosEstudados(), tp=getTopicos(), out={};
    getTopicosDiaBase(hojeKey).forEach(function(t){ e.add(_chaveTop(t)); });
    getMaterias().forEach(function(m){ const l=tp[m.nome]||[];
      out[m.nome]=l.length?Math.round(100*l.filter(function(t){ return e.has(m.nome+"||"+t); }).length/l.length):0; });
    return out;
  }
  const materias=getMaterias().slice().sort((a,b)=>b.peso-a.peso);
  const topicos=getTopicos();
  const todos=getSequenciaTopicos();
  if(!todos.length) return {};
  // dias de conteúdo decorridos até hoje (pos 0-4, excluindo o Dia 1)
  let conteudo=0;
  let d=parseDate(STATE.inicio);
  while(fmt(d)<=hojeKey){
    const k=fmt(d);
    const pos=getCicloPos(k);
    if(pos>=0&&pos<=4&&k!==STATE.inicio) conteudo++;
    d.setDate(d.getDate()+1);
  }
  const density=_densityFor(todos);
  const agendados=Math.min(todos.length, conteudo*density);
  const scheduled={};
  materias.forEach(m=>scheduled[m.nome]=0);
  for(let i=0;i<agendados;i++) scheduled[todos[i].mat]++;
  const result={};
  materias.forEach(m=>{
    const total=(topicos[m.nome]||[]).length||1;
    result[m.nome]=Math.min(100,Math.round((scheduled[m.nome]/total)*100));
  });
  return result;
}

function calcRevisoes(hojeRef){
  // B6 corrigido: revisão pendente NÃO some ao passar da janela —
  // permanece listada (marcada como atrasada) até ser feita.
  const hoje=hojeRef?parseDate(hojeRef):new Date(); hoje.setHours(0,0,0,0);
  const rev7=[], rev30=[];
  Object.entries(STATE.dias).forEach(([k,v])=>{
    /* LEGADO, mas VIVO: a opção que criava dias `recuperado` saiu do modal em
       05/09/2026, e quem usou antes disso tem esses dias salvos. Não remover.
    /* Dia RECUPERADO entra na fila de revisão mesmo sem nota. É o dia que o aluno
       não estudou e mandou para a revisão em vez de pular. Ele não tem percepcao
       de propósito: sem nota inventada, o conteúdo não conta como coberto no
       edital nem contamina o domínio por matéria. O que ele precisa é voltar,
       e é só isso que esta linha garante. */
    if(!v.percepcao&&!v.recuperado) return;
    const d=parseDate(k); d.setHours(0,0,0,0);
    const diff=Math.round((hoje-d)/86400000);
    const td=getTopicoDiaByKey(k)||{mat:null,top:null};
    const {mat,top}=td;
    if(!mat) return;
    if(diff>=6 && !v.rev7feito){
      rev7.push({mat,top,key:k,conf:v.percepcao||"",recuperado:!!v.recuperado,diffReal:diff,atrasada:diff>8});
    }
    if(diff>=29 && !v.rev30feito){
      rev30.push({mat,top,key:k,conf:v.percepcao||"",recuperado:!!v.recuperado,diffReal:diff,atrasada:diff>31});
    }
  });
  return {rev7,rev30};
}

function getPrevNonFreeDay(dateKey){
  const diasLivres=STATE.diasLivres||[];
  let d=parseDate(dateKey); d.setDate(d.getDate()-1);
  for(let i=0;i<14;i++){
    if(!diasLivres.includes(d.getDay())) return fmt(d);
    d.setDate(d.getDate()-1);
  }
  return null;
}

function isSimuladoDay(dateKey){
  if(_vivo()) return tipoDoDia(dateKey)==="mini";
  if(!STATE.inicio||dateKey<=STATE.inicio) return false;
  if(STATE.prova&&dateKey>STATE.prova) return false;
  const diasLivres=STATE.diasLivres||[];
  if(diasLivres.includes(parseDate(dateKey).getDay())) return false;
  const prev=getPrevNonFreeDay(dateKey);
  if(!prev||prev<STATE.inicio) return false;
  if(getCicloPos(prev)!==6) return false;
  const revN=getNumRevisao(prev);
  return revN>0&&revN%3===0;
}


function getTopicosFracos(seg,dia){
  /* `dia` diz de qual revisão são os tópicos. Sem ele vale a primeira da
     semana, ou a última antes dela. */
  if(_vivo()){
    let k=dia, ini=fmt(seg);
    const rev=function(x){ const t=tipoDoDia(x); return t==="rt"||t==="ex"; };
    if(!k) for(let i=0;i<7&&!k;i++) if(rev(_somaDias(ini,i))) k=_somaDias(ini,i);
    if(!k) for(let i=1;i<=21&&!k;i++) if(_somaDias(ini,-i)>=STATE.inicio&&rev(_somaDias(ini,-i))) k=_somaDias(ini,-i);
    const e=k&&_entrada(k); if(!e) return [];
    const c=ciclosDoPlano().find(function(x){ return x.num===e.c+1; });
    return c?c.topicos:_topicosDoCiclo(e.c);
  }
  // Procura o dia de Retorno Técnico (ciclo pos 5) nesta semana
  let rtDate=null;
  for(let i=0;i<7;i++){
    const d=new Date(seg); d.setDate(d.getDate()+i);
    if(getCicloPos(fmt(d))===5){ rtDate=new Date(d); break; }
  }
  // Se não encontrou, busca para trás (ex.: exercícios caem na segunda)
  if(!rtDate&&STATE.inicio){
    for(let i=1;i<=14;i++){
      const d=new Date(seg); d.setDate(d.getDate()-i);
      if(fmt(d)<STATE.inicio) break;
      if(getCicloPos(fmt(d))===5){ rtDate=new Date(d); break; }
    }
  }
  /* Coleta os 5 DIAS de conteúdo que precedem o RT (podem cruzar semanas).
     CORREÇÃO: o limite conta dias, não tópicos — em dias multi-tópico
     (densidade > 1) o limite antigo estourava antes de alcançar os
     primeiros dias da semana, e eles sumiam do Retorno Técnico.
     O Dia 1 (Orientações do Coach) não entra: não tem tópico de conteúdo. */
  if(rtDate&&STATE.inicio){
    const out=[];
    const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
    let d=new Date(rtDate); d.setDate(d.getDate()-1);
    let diasColetados=0;
    while(diasColetados<5&&d>=ini){
      const k=fmt(d);
      const pos=getCicloPos(k);
      if(pos>=0&&pos<=4&&k!==STATE.inicio){
        const est=STATE.dias[k]||{};
        const multiTops=getTopicosDoDia(k);
        if(multiTops.length>1){
          multiTops.forEach((t,ti)=>{ const nivel=(est.percepcoes||{})[ti]||null; out.unshift({key:k,mat:t.mat,top:t.top,est,perc:nivel,text:`${t.mat}: ${t.top}`,topIdx:ti}); });
        } else {
          const td=multiTops[0]||getTopicoDiaByKey(k)||{mat:"Revisão Geral",top:"Conteúdo do Dia"};
          out.unshift({key:k,mat:td.mat,top:td.top,est,perc:est.percepcao||null,text:`${td.mat}: ${td.top}`});
        }
        diasColetados++;
      }
      d.setDate(d.getDate()-1);
    }
    if(out.length>0) return out;
  }
  // Fallback: 5 primeiros dias da semana exibida
  const out=[];
  for(let i=0;i<5;i++){
    const d=new Date(seg); d.setDate(d.getDate()+i);
    const k=fmt(d);
    const est=STATE.dias[k]||{};
    const td=getTopicoDiaByKey(k)||{mat:"Revisão Geral",top:"Conteúdo do Dia"};
    out.push({key:k,mat:td.mat,top:td.top,est,perc:est.percepcao||null,text:`${td.mat}: ${td.top}`});
  }
  return out;
}

function isProvaDay(dateKey){
  return !!(STATE.prova&&dateKey===STATE.prova);
}
function isRevisaoGeralDay(dateKey){
  if(!STATE.prova||!STATE.inicio) return false;
  if(_vivo()) return tipoDoDia(dateKey)==="rg";
  const prova=parseDate(STATE.prova);
  const rv=new Date(prova); rv.setDate(rv.getDate()-7);
  return fmt(rv)===dateKey && dateKey!==STATE.prova && dateKey>=STATE.inicio;
}

/* Ultimo dia util para CONTEUDO NOVO.
   Decisao do dono em 31/08/2026: todo o conteudo tem de terminar ate a
   Revisao Geral (o simulado completo, 7 dias antes da prova). A semana entre
   a Revisao Geral e a prova fica so para exercicios e treino.
   Fonte unica: usada pelo agendamento (getTopicosDiaBase), pela densidade
   (_densityFor) e pelo diagnostico (calcCoberturaEdital). */
function getLimiteConteudo(){
  if(!STATE.prova) return null;
  if(_vivo()){ const k=_chaveRG(); return k?parseDate(k):null; }
  const prova=parseDate(STATE.prova);
  const rv=new Date(prova); rv.setDate(rv.getDate()-7);
  return rv;
}

// Dia está na semana final (entre a Revisão Geral e a prova)?
// Usado pela visão mensal e pelo badge "Hoje" — nesses dias não há tópico regular.
function isRetaFinalDay(dateKey){
  if(!STATE.prova||!STATE.inicio) return false;
  if(_vivo()) return tipoDoDia(dateKey)==="treino";
  const prova=parseDate(STATE.prova);
  const rv=new Date(prova); rv.setDate(rv.getDate()-7);
  return dateKey>fmt(rv)&&dateKey<STATE.prova&&dateKey>=STATE.inicio;
}

/* ── EXPORTAR PARA AGENDA (.ics, RFC 5545) ──
   Gera os eventos da SEMANA escolhida em formato iCalendar.
   Semana curta por design: se o cronograma mudar, o aluno reexporta
   na segunda-feira — a agenda nunca fica meses desatualizada.
   UIDs estáveis por data: reimportar no mesmo calendário ATUALIZA
   os eventos em vez de duplicar. */
const AGENDA_PAINEL_LINK="https://bussoladeestudos.com.br/app/";
function _icsEsc(s){ return String(s||"").replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n"); }
function _icsFold(line){
  let out="";
  while(line.length>73){ out+=line.slice(0,73)+"\r\n "; line=line.slice(73); }
  return out+line;
}
function buildAgendaSemanaICS(segKey,horaInicio){
  const seg=parseDate(segKey);
  const partes=(horaInicio||"19:00").split(":");
  const hh=Math.min(23,Math.max(0,parseInt(partes[0])||19));
  const mm=Math.min(59,Math.max(0,parseInt(partes[1])||0));
  const dur=Math.max(30,Math.min(360,Math.round((STATE.horasDia||2)*60)));
  const fimMin=Math.min(23*60+59,hh*60+mm+dur), fimH=Math.floor(fimMin/60), fimM=fimMin%60;
  const eventos=[];
  for(let i=0;i<7;i++){
    const d=new Date(seg); d.setDate(d.getDate()+i);
    const k=fmt(d);
    let titulo=null,desc="";
    if(isProvaDay(k)){ titulo="🏆 DIA DA PROVA"; desc="É o grande dia. Respire fundo e confie no processo."; }
    else if(isRevisaoGeralDay(k)){ titulo="📋 Revisão Geral — Simulado Completo"; desc="Simule a prova no formato real e registre o resultado no painel."; }
    else if(isSimuladoDay(k)){ titulo="🎯 Mini Simulado — Bússola"; desc="Resolva ~20 questões dos temas das últimas revisões e registre seus acertos."; }
    else{
      const pos=getCicloPos(k);
      if(pos===-1) continue; // dia livre: sem evento
      if(pos===5){ titulo="⚡ Retorno Técnico — Bússola"; desc="Reavalie a confiança dos tópicos estudados na semana."; }
      else if(pos===6){ titulo="📝 Exercícios de Revisão — Bússola"; desc="Pratique questões dos ciclos encerrados. Não releia: resolva."; }
      else{
        const tops=getTopicosDoDia(k);
        if(!tops.length&&k!==STATE.inicio){ titulo="✏️ Treino de questões"; desc="Sem conteúdo novo. Refaça questões dos tópicos em que você mais erra."; }
        else if(!tops.length){ titulo="🧭 Dia 1 — Leitura do Edital"; desc="Leia o edital na íntegra e estude a Análise da Banca no painel."; }
        else{
          titulo="📚 "+tops[0].mat+": "+tops[0].top+(tops.length>1?" (+"+(tops.length-1)+")":"");
          desc="Tópico do dia: "+tops.map(t=>t.mat+" — "+t.top).join(" · ")+".";
        }
      }
    }
    eventos.push({k,titulo,desc});
  }
  const agora=new Date();
  const stamp=fmt(agora).replace(/-/g,"")+"T"+String(agora.getHours()).padStart(2,"0")+String(agora.getMinutes()).padStart(2,"0")+"00";
  const H=String(hh).padStart(2,"0"),M=String(mm).padStart(2,"0"),FH=String(fimH).padStart(2,"0"),FM=String(fimM).padStart(2,"0");
  let ics="BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Bussola de Estudos//Agenda Semanal//PT-BR\r\nCALSCALE:GREGORIAN\r\n";
  eventos.forEach(ev=>{
    const dt=ev.k.replace(/-/g,"");
    const descComLink=ev.desc+"\n\nPronto para focar? Acesse seu painel: "+AGENDA_PAINEL_LINK;
    ics+="BEGIN:VEVENT\r\n"
      +"UID:bussola-"+ev.k+"@bussoladeestudos.com.br\r\n"
      +"DTSTAMP:"+stamp+"\r\n"
      +"DTSTART:"+dt+"T"+H+M+"00\r\n"
      +"DTEND:"+dt+"T"+FH+FM+"00\r\n"
      +_icsFold("SUMMARY:"+_icsEsc(ev.titulo))+"\r\n"
      +_icsFold("DESCRIPTION:"+_icsEsc(descComLink))+"\r\n"
      +"BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:Hora de estudar — Bússola\r\nTRIGGER:-PT15M\r\nEND:VALARM\r\n"
      +"END:VEVENT\r\n";
  });
  ics+="END:VCALENDAR\r\n";
  return {ics,eventos};
}

/* Agregação das notas por tópico (dias multi-tópico).
   O dia só é considerado concluído quando TODOS os tópicos têm nota;
   o agregado é a PIOR nota — mesma regra de getDayPercepcao (ui.js). */
function aggregateEstrelas(estrelasList,totalTopicos){
  const notas=Object.values(estrelasList||{}).filter(n=>n>0);
  if(totalTopicos<1||notas.length<totalTopicos) return null;
  return Math.min(...notas);
}

/* ── HÁBITO E CONSISTÊNCIA (dashboard) ──
   Puro, sem DOM. Regra comum: dia livre planejado NUNCA conta como falha
   (o método prevê até 4 dias livres/semana). Todas aceitam hojeRef (ISO)
   para os testes — no app, omitido = hoje real. */
function retornoTecnicoSemPendencia(dateKey){
  if(dateKey>fmt(new Date())) return false;
  if(getCicloPos(dateKey)!==5||isSimuladoDay(dateKey)||isRevisaoGeralDay(dateKey)||isProvaDay(dateKey)) return false;
  if(_diaFeito(dateKey)) return false;
  if(STATE.recuperacaoData===dateKey&&(STATE.recuperacao||[]).length) return false;
  const seg=parseDate(dateKey),dow=seg.getDay();
  seg.setDate(seg.getDate()+(dow===0?-6:1-dow));
  return !getTopicosFracos(seg,dateKey).some(f=>{
    const est=(STATE.dias||{})[f.key]||{};
    const conf=(f.topIdx!=null?(est.percepcoes||{})[f.topIdx]:est.percepcao)||"";
    return conf&&conf!=="alta";
  });
}
function _diaPrevisto(dateKey){
  if(!STATE.inicio||dateKey<STATE.inicio) return false;
  if(STATE.prova&&dateKey>STATE.prova) return false;
  /* Dia já vivido vale como era: mudar os dias de descanso não pode criar
     falta no passado. */
  if(_vivo()){ const e=(STATE.agenda||{})[dateKey]; if(e) return e.t!=="descanso"&&e.t!=="prova"; }
  return !isDiaLivre(parseDate(dateKey).getDay());
}
/* Um dia do plano é CUMPRIDO por qualquer entrega prevista para ele:
   conteúdo novo (percepcao), Retorno Técnico (rtFeito), revisão com questões
   (revisaoFeita), mini simulado (simuladoFeito) ou Revisão Geral
   (revisaoGeralFeita). Sem isso, sábados de RT e dias de simulado apareciam
   como falha mesmo tendo sido feitos. O revisaoFeita entrou em 19/09/2026,
   quando a revisão passou a se registrar sozinha ao fim das questões. */
function _diaFeito(dateKey){
  const e=(STATE.dias||{})[dateKey]||{};
  return !!(e.percepcao||e.rtFeito||e.revisaoFeita||e.simuladoFeito||e.revisaoGeralFeita||e.bonusLivre);
}
/* ── ESTUDO EM DIA DE DESCANSO (29/11/2026) ─────────────────────────────
   O aluno marca domingo como livre, tem tempo e estuda assim mesmo. Antes
   isso sumia: a ofensiva pulava o dia e o mapa o pintava como descanso.

   Decisão do dono: BÔNUS, SEM OBRIGAR. O dia livre com registro ganha marca
   própria e soma na ofensiva; o dia livre vazio continua sem quebrar nada e
   sem gastar o escudo do mês. Nada aqui mexe no cronograma: nenhum tópico é
   antecipado, e o conteúdo lido adiantado segue registrado no dia futuro em
   que ele está. */
function registrarEstudoEmDiaLivre(hojeRef){
  const k=hojeRef||fmt(new Date());
  if(!STATE.inicio||k<STATE.inicio) return false;
  if(!isDiaLivre(parseDate(k).getDay())) return false;
  if(!STATE.dias[k]) STATE.dias[k]={};
  if(STATE.dias[k].bonusLivre) return false;
  STATE.dias[k].bonusLivre=true;
  return true;
}

/* Sequência atual, recorde e ESCUDO DE SEQUÊNCIA: uma falha por mês é
   perdoada (não zera a corrente, mas também não soma). Sem isso, a
   gamificação vira fonte de culpa — e aluno culpado abandona o app.
   recordeAnterior = maior sequência JÁ FECHADA, usada como alvo a bater. */
const MARCOS_SEQUENCIA=[7,14,21,30,60,100];
function calcStreaks(hojeRef){
  const vazio={atual:0,recorde:0,recordeAnterior:0,escudoUsado:false,perdoados:0};
  if(!STATE.inicio) return vazio;
  const hojeKey=hojeRef||fmt(new Date());
  let recorde=0,recordeAnterior=0,corrente=0,perdoados=0,escudoUsado=false;
  const escudoMes={};
  const fim=parseDate(hojeKey);
  for(let x=parseDate(STATE.inicio); x<=fim; x.setDate(x.getDate()+1)){
    const k=fmt(x);
    /* Dia livre não é previsto, então nunca cobra nada. Mas se o aluno
       estudou nele, ele soma: é o bônus, e é só isso que ele faz. */
    if(!_diaPrevisto(k)){
      if(_diaFeito(k)){ corrente++; if(corrente>recorde) recorde=corrente; }
      continue;
    }
    if(_diaFeito(k)){
      corrente++; if(corrente>recorde) recorde=corrente;
      continue;
    }
    if(k===hojeKey) continue;             // hoje pendente não quebra nada
    const mes=k.slice(0,7);
    if(corrente>0&&!escudoMes[mes]){      // escudo do mês: perdoa 1 falha
      escudoMes[mes]=true; perdoados++;
      if(mes===hojeKey.slice(0,7)) escudoUsado=true;
      continue;
    }
    if(corrente>recordeAnterior) recordeAnterior=corrente;
    corrente=0;
  }
  return {atual:corrente,recorde:recorde,recordeAnterior:recordeAnterior,
    escudoUsado:escudoUsado,perdoados:perdoados};
}

/* Medalhas de marco: conquistadas pelo recorde; a próxima é medida contra a
   sequência atual, para virar meta de curto prazo. */
function calcMarcos(atual,recorde){
  const conquistados=MARCOS_SEQUENCIA.filter(function(m){return recorde>=m;});
  const proximo=MARCOS_SEQUENCIA.find(function(m){return m>atual;})||null;
  return {lista:MARCOS_SEQUENCIA.slice(),conquistados:conquistados,
    proximo:proximo,faltam:proximo?proximo-atual:0};
}

/* Grade de consistência: colunas = semanas (domingo a sábado), 7 linhas.
   estado por célula: feito | falha | livre | fora (fora da janela do plano). */
function calcHeatmapConsistencia(nSemanas,hojeRef){
  const semanas=Math.max(1,nSemanas||12);
  const hojeKey=hojeRef||fmt(new Date());
  const hoje=parseDate(hojeKey);
  const domAtual=new Date(hoje); domAtual.setDate(domAtual.getDate()-domAtual.getDay());
  const ini=new Date(domAtual); ini.setDate(ini.getDate()-(semanas-1)*7);
  const colunas=[]; let feitos=0,previstos=0,melhorSemana=0;
  for(let s=0;s<semanas;s++){
    const col=[]; let naSemana=0;
    for(let dw=0;dw<7;dw++){
      const d=new Date(ini); d.setDate(d.getDate()+s*7+dw);
      const k=fmt(d); const est=(STATE.dias||{})[k]||{};
      let estado="fora";
      if(k<=hojeKey&&STATE.inicio&&k>=STATE.inicio&&!(STATE.prova&&k>STATE.prova)){
        estado=isDiaLivre(d.getDay())
          ?(_diaFeito(k)?"bonus":"livre")
          :(_diaFeito(k)?"feito":"falha");
      }
      if(estado==="feito"||estado==="bonus"){ feitos++; naSemana++; }
      if(estado==="feito"||estado==="falha") previstos++;
      col.push({key:k,estado:estado,estrelas:est.estrelas||0,dia:d.getDate(),mes:d.getMonth(),
        hoje:k===hojeKey,
        marco:estado!=="fora"&&(isSimuladoDay(k)||isRevisaoGeralDay(k))});
    }
    if(naSemana>melhorSemana) melhorSemana=naSemana;
    colunas.push(col);
  }
  let p30=0,f30=0;
  for(let i=0;i<30;i++){
    const d=new Date(hoje); d.setDate(d.getDate()-i);
    const k=fmt(d);
    if(k>hojeKey||!_diaPrevisto(k)) continue;
    p30++; if(_diaFeito(k)) f30++;
  }
  const st=calcStreaks(hojeKey);
  return {colunas:colunas,resumo:{feitos:feitos,previstos:previstos,melhorSemana:melhorSemana,
    cumprimento30:p30?Math.round(f30/p30*100):null,sequencia:st.atual,recorde:st.recorde,
    recordeAnterior:st.recordeAnterior,escudoUsado:st.escudoUsado,perdoados:st.perdoados}};
}

/* Distribuição dos registros por dia da semana (0=dom..6=sáb).
   Usa registradoEm (data em que o aluno REALMENTE marcou) — só assim o
   gráfico responde "em que dias eu estudo". Registros antigos, sem o campo,
   caem na própria data planejada (aproximação; não há como recuperar).
   maiorLote detecta marcação retroativa em massa (N dias na mesma data). */
function calcRitmoSemanal(hojeRef){
  const dias=[];
  for(let dw=0;dw<7;dw++) dias.push({dow:dw,registros:0,pct:null,livre:isDiaLivre(dw)});
  const res={dias:dias,total:0,maiorLote:null};
  if(!STATE.inicio) return res;
  const hojeKey=hojeRef||fmt(new Date());
  const porData={};
  Object.keys(STATE.dias||{}).forEach(function(k){
    const est=STATE.dias[k]||{};
    if(!_diaFeito(k)||k<STATE.inicio) return;
    const ref=est.registradoEm||k;
    if(ref>hojeKey) return;
    dias[parseDate(ref).getDay()].registros++;
    res.total++;
    if(est.registradoEm){
      if(!porData[ref]) porData[ref]={};
      porData[ref][k]=1;
    }
  });
  dias.forEach(function(d){ d.pct=res.total?Math.round(d.registros/res.total*100):null; });
  Object.keys(porData).forEach(function(dt){
    const q=Object.keys(porData[dt]).length;
    if(!res.maiorLote||q>res.maiorLote.qtd) res.maiorLote={data:dt,qtd:q};
  });
  return res;
}

/* RUMO DA BÚSSOLA (refeito em 27/12/2026, com o cronograma vivo).
   A agulha seguia a aderência: dias cumpridos sobre dias do calendário. Com o
   plano absorvendo a falta, isso criava duas verdades. A tela Hoje dizia que
   estava tudo ajustado e o Dashboard dizia "Fora de rota".
   Agora a pergunta é uma só: no passo da rotina, o conteúdo termina antes da
   prova? Dia sem estudo aparece no calendário de Constância, que é o lugar dele.

   p = {faltam, total, estudados, antes, fim, auto, aceito, retomando, encerrado}
     aceito     o aluno já escolheu seguir com o prazo curto
     retomando  faltou bastante: a frase vira condição, e não promessa
   Sem nenhum dia registrado, devolve angulo null (agulha calibrando). */
const RUMO_TAGS={
  norte:     {tag:"No Ritmo",        icone:"🎯"},
  rota:      {tag:"Rota Firme",      icone:"🧭"},
  desvio:    {tag:"Prazo Curto",     icone:"⏳"},
  fora:      {tag:"Prazo Curto",     icone:"⏳"},
  calibrando:{tag:"Calibrando",      icone:"⏳"}
};
function calcRumo(p,temRegistro){
  const _t=function(nivel,angulo,frase,tag){
    const m=RUMO_TAGS[nivel];
    return {angulo:angulo,nivel:nivel,frase:frase,tag:tag||m.tag,icone:m.icone};
  };
  if(!temRegistro) return _t("calibrando",null,
    "Registre seu primeiro dia de estudo para a agulha achar o Norte.");
  if(p.encerrado) return _t("norte",0,"Conte na tela Hoje como foi a prova e monte o próximo plano.","Ciclo Encerrado");
  if(p.total&&p.estudados>=p.total) return _t("norte",0,"Até a prova, o que mais rende é questão e revisão.","Edital Concluído");
  if(p.faltam){
    const n=p.faltam===1?"1 tópico":p.faltam+" tópicos", parte=p.faltam/Math.max(1,p.total);
    return _t(parte<=.1?"desvio":"fora",Math.round(Math.min(90,30+parte*100)),
      p.aceito?"Você escolheu manter a data. "+n+(p.faltam===1?" fica":" ficam")+" por último."
        :n+(p.faltam===1?" não cabe":" não cabem")+" até a prova. A tela Hoje mostra as saídas.");
  }
  const se=p.retomando?"Seguindo a rotina a partir de hoje, você termina":"No seu ritmo, você termina";
  if(p.auto||p.antes==null) return _t("norte",0,se+" o conteúdo em "+(p.fim?p.fim.slice(8)+"/"+p.fim.slice(5,7):"breve")+".");
  const d=p.antes===1?"1 dia":p.antes+" dias";
  if(p.antes>=14) return _t("norte",0,se+" o conteúdo "+d+" antes da prova.");
  return _t("rota",12,"Dá tempo, com pouca folga: o conteúdo termina "+d+" antes da prova.");
}

/* Consistência de um MÊS (grade de calendário do dashboard).
   offset 0 = mês atual, -1 = anterior.
   REGRA (09/08): o crédito vai para o dia em que o aluno REGISTROU
   (est.registradoEm), não para o dia planejado. Registrar cinco dias
   atrasados num domingo pinta o domingo, que é quando o estudo aconteceu.
   Registros antigos, sem o campo, caem na própria data planejada.
   Estados sólidos: feito | falha | livre | futuro | fora. */
function _diasComRegistro(){
  const set={};
  Object.keys(STATE.dias||{}).forEach(function(k){
    if(!_diaFeito(k)) return;
    const est=STATE.dias[k]||{};
    set[est.registradoEm||k]=true;
  });
  return set;
}
function calcMesConsistencia(offset,hojeRef){
  const hojeKey=hojeRef||fmt(new Date());
  const hoje=parseDate(hojeKey);
  const base=new Date(hoje.getFullYear(),hoje.getMonth()+(offset||0),1);
  const ano=base.getFullYear(), mes=base.getMonth();
  const ultimo=new Date(ano,mes+1,0).getDate();
  const inicioDow=new Date(ano,mes,1).getDay();
  const comRegistro=_diasComRegistro();
  const mesCorrente=(ano===hoje.getFullYear()&&mes===hoje.getMonth());
  const diaCorte=mesCorrente?hoje.getDate():ultimo;   // até onde o mês "já aconteceu"
  const celulas=[];
  for(let i=0;i<inicioDow;i++) celulas.push({estado:"fora",vazio:true});
  let estudados=0,previstos=0;
  for(let d=1;d<=ultimo;d++){
    const dt=new Date(ano,mes,d);
    const k=fmt(dt);
    const estudou=!!comRegistro[k];
    let estado="fora";
    if(k<=hojeKey&&STATE.inicio&&k>=STATE.inicio&&!(STATE.prova&&k>STATE.prova)){
      /* Estudar em dia livre conta como estudo. O dia de hoje sem registro
         fica como "a fazer", nunca como falha. */
      const livre=isDiaLivre(dt.getDay());
      estado=estudou?(livre?"bonus":"feito")
        :(livre?"livre":(k===hojeKey?"futuro":"falha"));
    } else if(STATE.inicio&&k>hojeKey&&(!STATE.prova||k<=STATE.prova)){
      estado=estudou?"feito":"futuro";
    }
    if(estado==="feito"||estado==="bonus") estudados++;
    if(_diaPrevisto(k)&&k<hojeKey) previstos++;      // previstos JÁ decorridos
    celulas.push({key:k,dia:d,estado:estado,hoje:k===hojeKey,
      marco:(estado!=="fora")&&(isSimuladoDay(k)||isRevisaoGeralDay(k)||getCicloPos(k)===5)});
  }
  /* Comparação com o mês anterior no MESMO PERÍODO: no dia 9, compara com
     os 9 primeiros dias do mês passado. Comparar 9 dias contra um mês
     inteiro faria todo aluno "despencar" até o fim de todo mês. */
  const ant=new Date(ano,mes-1,1);
  const ultAnt=new Date(ant.getFullYear(),ant.getMonth()+1,0).getDate();
  let antMesmoPeriodo=0,antTotal=0;
  for(let d=1;d<=ultAnt;d++){
    const k=fmt(new Date(ant.getFullYear(),ant.getMonth(),d));
    if(k>hojeKey||!comRegistro[k]) continue;
    if(STATE.inicio&&k<STATE.inicio) continue;   // fora da janela do plano
    antTotal++;
    if(d<=diaCorte) antMesmoPeriodo++;
  }
  const mesFechado=!mesCorrente;
  return {ano:ano,mes:mes,celulas:celulas,mesCorrente:mesCorrente,diaCorte:diaCorte,
    resumo:{estudados:estudados,cumpridos:estudados,previstos:previstos,
      pct:previstos?Math.round(estudados/previstos*100):null,
      mesAnterior:antMesmoPeriodo,mesAnteriorTotal:antTotal,mesFechado:mesFechado,
      /* percentual só quando o mês fechou: aí a comparação é entre iguais */
      variacao:(mesFechado&&antTotal)?Math.round((estudados-antTotal)/antTotal*100):null}};
}

/* ══ AULAS DOS CURSINHOS ════════════════════════════════════════
   Liga os TÓPICOS do edital às aulas do cursinho que o aluno assina.
   Dados em cursos.js (window.CURSOS_DATA), curados pelo produto.

   Modelo CATÁLOGO + VÍNCULOS: a aula é cadastrada uma vez (número,
   título, URL) e os tópicos apontam para o número dela. Existe porque
   o recorte do curso não bate com o do edital: uma aula do Lucas
   Silva cobre três tópicos de uma vez, e um tópico pesado pode exigir
   duas aulas. Guardar a URL solta em cada tópico duplicaria a mesma
   aula e tornaria a correção de um link uma caçada.

   A comparação de nomes é tolerante porque serão digitados à mão:
   ignora acento, caixa, espaço repetido e pontuação. */
function _normTexto(t){
  return String(t||"")
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"")   // tira acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g," ")                        // pontuação vira espaço
    .trim();
}
function _cursosData(){
  if(typeof CURSOS!=="undefined"&&CURSOS) return CURSOS;
  if(typeof window!=="undefined"&&window.CURSOS_DATA) return window.CURSOS_DATA;
  return {};
}
/* Só https passa. Bloqueia javascript:, data: e afins mesmo que
   alguém cole isso no arquivo de dados por engano. */
function _urlSegura(u){
  const s=String(u||"").trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(s)?s:"";
}
/* Cursinhos oferecidos para um edital (alimenta o seletor). */
function getProvedores(editalId){
  const d=_cursosData();
  return (d.provedores||[]).filter(function(p){
    return !editalId||!p.editais||p.editais.indexOf(editalId)>=0;
  });
}
function getProvedor(id){
  return getProvedores(null).find(function(p){return p.id===id;})||null;
}
function _cursoDe(editalId,cursinhoId){
  if(!editalId||!cursinhoId) return null;
  const c=((_cursosData().aulas||{})[editalId]||{})[cursinhoId];
  return c&&typeof c==="object"?c:null;
}
/* Chave tolerante -> objeto original, para achar matéria e tópico
   mesmo com diferença de acento ou espaçamento. */
function _acharChave(obj,alvo){
  if(!obj) return null;
  const n=_normTexto(alvo);
  return Object.keys(obj).find(function(k){return _normTexto(k)===n;})||null;
}
/* Aulas de um tópico: [{n,t,u}] com URL válida, na ordem do curso.
   Sem vínculo ou sem URL cadastrada, devolve lista vazia (falha em
   silêncio: melhor sem botão do que com botão para o lugar errado). */
/* ── CONTEÚDO DE ESTUDO POR TÓPICO ─────────────────────────────────
   Texto que o aluno lê ao abrir o tópico do dia. Vem de
   app/conteudo/conteudo-<cert>.js (window.CONTEUDO_DATA), GERADO por
   outputs/conteudo_para_js.py a partir do Markdown em _conteudo/.
   Nunca editar o .js à mão.

   O vínculo é o par matéria + tópico do editais.js, comparado com a
   mesma tolerância das aulas (_normTexto): acento, caixa, pontuação e
   espaço repetido não contam. Se o texto de um tópico mudar no edital,
   o conteúdo some da tela em silêncio, de propósito, e o conversor
   acusa o órfão na próxima rodada. Melhor sem texto do que com o texto
   de outro tópico.

   As seções já chegam como HTML, montado no build a partir de um
   subconjunto fechado de Markdown e validado contra lista branca de
   tags. Por isso NÃO passam por esc() na renderização: são dado de
   build, curado pelo dono, na mesma categoria de editais.js. O que
   nunca pode acontecer é conteúdo de aluno entrar por aqui. */
function _conteudoData(){
  if(typeof CONTEUDO!=="undefined"&&CONTEUDO) return CONTEUDO;
  if(typeof window!=="undefined"&&window.CONTEUDO_DATA) return window.CONTEUDO_DATA;
  return {};
}
function getConteudo(editalId,materia,topico){
  if(!editalId||!materia||!topico) return null;
  const cert=_conteudoData()[editalId];
  if(!cert) return null;
  const chaveMat=_acharChave(cert,materia);
  if(!chaveMat) return null;
  const chaveTop=_acharChave(cert[chaveMat],topico);
  if(!chaveTop) return null;
  return cert[chaveMat][chaveTop]||null;
}
/* ── BANCO DE QUESTÕES ──────────────────────────────────────────────
   Gerado em app/conteudo/questoes-<cert>.js (window.QUESTOES_DATA) por
   outputs/questoes_para_js.py, a partir dos YAML de _conteudo. Arquivo
   SEPARADO do conteúdo de propósito: o banco completo passa de meio mega
   e não deve pesar em quem só quer ler o texto do tópico.

   O vínculo é o mesmo do conteúdo e das aulas: matéria + tópico com
   tolerância de acento, caixa e pontuação (_normTexto). Tópico sem
   questão devolve lista vazia, nunca null, para quem chama poder somar
   e filtrar sem checar antes. */
function _questoesData(){
  if(typeof QUESTOES!=="undefined"&&QUESTOES) return QUESTOES;
  if(typeof window!=="undefined"&&window.QUESTOES_DATA) return window.QUESTOES_DATA;
  return {};
}
function getQuestoes(editalId,materia,topico){
  if(!editalId||!materia||!topico) return [];
  const cert=_questoesData()[editalId];
  if(!cert) return [];
  const cm=_acharChave(cert,materia);
  if(!cm) return [];
  const ct=_acharChave(cert[cm],topico);
  if(!ct) return [];
  const arr=cert[cm][ct];
  return Array.isArray(arr)?arr:[];
}
function temQuestoes(editalId,materia,topico){
  return getQuestoes(editalId,materia,topico).length>0;
}
/* Quantas questões existem por matéria do edital. Alimenta o contador do
   menu de Exercícios e serve de régua do quanto falta escrever. */
function contarQuestoes(editalId,editaisRef){
  const ed=(editaisRef||(typeof EDITAIS!=="undefined"?EDITAIS:{}))[editalId];
  const out={total:0,porMateria:{},topicosComQuestao:0};
  if(!ed||!ed.topicos) return out;
  Object.keys(ed.topicos).forEach(function(mat){
    let n=0;
    (ed.topicos[mat]||[]).forEach(function(top){
      const q=getQuestoes(editalId,mat,top);
      if(q.length){ n+=q.length; out.topicosComQuestao++; }
    });
    out.porMateria[mat]=n; out.total+=n;
  });
  return out;
}

/* Histórico por questão. A chave é o `id` do YAML, que é permanente e
   nunca reaproveitado: é isso que permite guardar acerto por questão sem
   embaralhar resultado quando o banco cresce. */
function _hist(){
  if(!STATE.questoes||typeof STATE.questoes!=="object") STATE.questoes={};
  return STATE.questoes;
}
function statusQuestao(id){ return _hist()[id]||null; }

/* Acumulado por DIA das respostas de exercicio: { "AAAA-MM-DD": {n, ok} }.
   O historico por questao (STATE.questoes) guarda so a ULTIMA data de cada uma,
   entao ele nao responde "quantas questoes por dia" nem "quanto acertei nos
   ultimos 7 dias". Esta e a base do Painel de Exercicios do dashboard.
   E um agregado minusculo: uma linha por dia, e nao uma por resposta. */
function _exDias(){
  if(!STATE.exDias||typeof STATE.exDias!=="object") STATE.exDias={};
  return STATE.exDias;
}
/* PODA DO HISTORICO POR DIA (21/09/2026)

   Cada questao guardava uma linha por dia em que foi respondida, para
   sempre. O documento do aluno no Firestore tem limite fixo de 1 MiB, igual
   em qualquer plano, e medido com a regra de tamanho do proprio Firestore um
   aluno de 100 questoes por dia estourava perto do quinto mes. A falha e
   silenciosa: o ultimo save aceito congela a nuvem e, se o aluno estudar
   noutro aparelho, a copia velha pode vencer a boa na volta.

   Quem le essas linhas por dia e SO o apagarHistoricoExercicios, e so para
   'hoje' e '7' (janela de hoje-6 a hoje). Tudo mais velho era peso morto.
   A poda junta as linhas com mais de PODA_JANELA_DIAS dias num saldo, o
   mesmo campo `legado` que ja existia para o historico anterior ao porDia.

   Por que a conta fecha, e isto e o que nao pode quebrar:
   - r.n e r.ok, os totais que o resto do app le, nao sao tocados;
   - a poda guarda 8 dias (hoje-7 em diante), um a mais que a janela do
     botao, entao nenhuma linha podada cai dentro de uma exclusao futura e a
     pre-validacao do apagar continua passando;
   - o legado guarda a ultima resposta podada, que e o que o apagar usa para
     restaurar r.ultima quando esvazia a janela.
   Medido: o documento para perto de 300 KB, mesmo com 150 questoes por dia
   durante um ano. O STATE.exDias do dashboard e outro registro e nao e podado. */
const PODA_JANELA_DIAS=7;
function _podarRegistro(r,corte){
  if(!r||!r.porDia) return;
  const velhos=Object.keys(r.porDia).filter(d=>d<corte).sort();
  if(!velhos.length) return;
  const ag=r.legado||{n:0,ok:0};
  velhos.forEach(d=>{
    const x=r.porDia[d]||{};
    ag.n=(ag.n||0)+(x.n||0);
    ag.ok=(ag.ok||0)+(x.ok||0);
    if(!ag.ultima||d>=ag.ultima){ ag.ultima=d; ag.ultimaOpcao=x.ultimaOpcao; ag.ultimaCerta=x.ultimaCerta; }
    delete r.porDia[d];
  });
  r.legado=ag;
}
function _corteDaPoda(hoje){
  const lim=parseDate(hoje); lim.setDate(lim.getDate()-PODA_JANELA_DIAS);
  return fmt(lim);
}
/* Varre o historico inteiro. Roda no maximo uma vez por dia, na primeira
   resposta do dia, e e isso que poda tambem quem ja tinha meses acumulados
   antes desta versao: nao ha migracao separada para dar errado. */
function podarHistoricoExercicios(hojeRef){
  const hoje=hojeRef||fmt(new Date()), corte=_corteDaPoda(hoje), h=_hist();
  Object.keys(h).forEach(id=>_podarRegistro(h[id],corte));
  STATE._podaEm=hoje;
}
function registrarResposta(id,opcao,acertou,hojeRef){
  if(!id) return null;
  const h=_hist();
  const r=h[id]||{n:0,ok:0};
  if(!r.porDia&&r.n&&!r.legado) r.legado={n:r.n,ok:r.ok||0,ultima:r.ultima,ultimaOpcao:r.ultimaOpcao,ultimaCerta:r.ultimaCerta};
  r.n=(r.n||0)+1;
  if(acertou) r.ok=(r.ok||0)+1;
  r.ultimaOpcao=opcao;
  r.ultimaCerta=!!acertou;
  const dia=hojeRef||fmt(new Date());
  r.ultima=dia;
  if(!r.porDia) r.porDia={};
  const bucket=r.porDia[dia]||{n:0,ok:0};
  bucket.n++; if(acertou) bucket.ok++;
  bucket.ultimaOpcao=opcao; bucket.ultimaCerta=!!acertou;
  r.porDia[dia]=bucket;
  _podarRegistro(r,_corteDaPoda(dia));
  h[id]=r;
  if(STATE._podaEm!==dia) podarHistoricoExercicios(dia);
  const d=_exDias();
  const acc=d[dia]||{n:0,ok:0};
  acc.n=(acc.n||0)+1;
  if(acertou) acc.ok=(acc.ok||0)+1;
  d[dia]=acc;
  return r;
}

/* Exclusão restrita ao STATE da conta ativa. Pré-valida antes de mutar. */
function apagarHistoricoExercicios(periodo,hojeRef){
  if(!["hoje","7","sempre"].includes(periodo)) return false;
  const hoje=hojeRef||fmt(new Date()), inicio=parseDate(hoje);
  if(periodo==="7") inicio.setDate(inicio.getDate()-6);
  const corte=fmt(inicio), dentro=d=>periodo==="sempre"||(d>=corte&&d<=hoje);
  const hist=_hist();
  if(periodo!=="sempre"&&Object.values(hist).some(r=>{
    const detalhado=Object.values(r.porDia||{}).reduce((a,d)=>a+d.n,0);
    return (r.n||0)>detalhado&&(!((r.legado||r).ultima)||dentro((r.legado||r).ultima));
  })) return false;
  Object.values(STATE.dias||{}).forEach(d=>{
    const id=d.simuladoResultadoId,r=id&&(STATE.revisoesResultados||{})[id];
    if(id&&(periodo==="sempre"||(r&&dentro(r.dia)))){
      delete d.simuladoFeito;delete d.simuladoScore;delete d.simuladoResultadoId;delete d.miniNum;
    }
    /* Mesma regra para a Revisao Geral: a nota gerada pelo app some junto
       com as questoes que a produziram; o registro manual, que nao tem id
       de resultado, fica onde esta. */
    const idG=d.revisaoGeralResultadoId,rG=idG&&(STATE.revisoesResultados||{})[idG];
    if(idG&&(periodo==="sempre"||(rG&&dentro(rG.dia)))){
      delete d.revisaoGeralFeita;delete d.revisaoGeralScore;delete d.revisaoGeralResultadoId;
    }
  });
  if(STATE.provaCpror&&STATE.provaCpror.resultado&&dentro(STATE.provaCpror.resultado.dia)) delete STATE.provaCpror;
  if(STATE.provaMistaCpror&&STATE.provaMistaCpror.resultado&&dentro(STATE.provaMistaCpror.resultado.dia)) delete STATE.provaMistaCpror;
  if(STATE.miniMistoCpror&&STATE.miniMistoCpror.resultado&&dentro(STATE.miniMistoCpror.resultado.dia)) delete STATE.miniMistoCpror;
  if(periodo==="sempre"){ delete STATE.provaCprorUso; delete STATE.casosCprorUso; STATE.questoes={}; STATE.exDias={}; STATE.revisoesResultados={}; return true; }
  Object.keys(STATE.revisoesResultados||{}).forEach(k=>{
    if(dentro(STATE.revisoesResultados[k].dia)) delete STATE.revisoesResultados[k];
  });
  Object.keys(hist).forEach(id=>{
    const r=hist[id];
    Object.keys(r.porDia||{}).filter(dentro).forEach(d=>{
      r.n-=r.porDia[d].n; r.ok-=r.porDia[d].ok; delete r.porDia[d];
    });
    if(r.n<=0){ delete hist[id]; return; }
    if(dentro(r.ultima)){
      const ultima=Object.keys(r.porDia||{}).sort().pop();
      const anterior=ultima?r.porDia[ultima]:(r.legado||{});
      r.ultima=ultima||anterior.ultima||"";
      r.ultimaOpcao=anterior.ultimaOpcao;
      r.ultimaCerta=anterior.ultimaCerta;
    }
  });
  Object.keys(STATE.exDias||{}).filter(dentro).forEach(d=>delete STATE.exDias[d]);
  return true;
}

/* PAINEL DE EXERCICIOS do dashboard. Compila STATE.exDias, que e alimentado
   pelo menu Exercicios a cada resposta.

   periodo: "hoje" | "7" | "30" | "sempre".
   O anel de desempenho e os contadores respeitam o periodo. A media diaria e a
   variacao sao SEMPRE de 7 dias contra os 7 anteriores, porque comparar uma
   janela movel com ela mesma nao diz nada; o rotulo na tela diz "(7 dias)".
   A serie de barras acompanha o periodo: 7 dias nos recortes curtos, 30 nos
   longos, para a barra nao virar risco de cabelo.

   Devolve sempre um objeto, mesmo sem nenhuma resposta: a tela decide se mostra
   o vazio, o engine nao devolve null para o caso normal de aluno novo. */
function calcExercicios(periodo,hojeRef){
  const dias=(STATE.exDias&&typeof STATE.exDias==="object")?STATE.exDias:{};
  const hoje=hojeRef?parseDate(hojeRef):new Date();
  hoje.setHours(0,0,0,0);
  const p=periodo||"sempre";

  function janela(n){                       // as n datas ate hoje, inclusive
    const out=[];
    for(let i=n-1;i>=0;i--){
      const d=new Date(hoje); d.setDate(d.getDate()-i);
      out.push(fmt(d));
    }
    return out;
  }
  function soma(chaves){
    let n=0, ok=0;
    chaves.forEach(function(k){ const r=dias[k]; if(r){ n+=(r.n||0); ok+=(r.ok||0); } });
    return {n:n,ok:ok};
  }

  const chavesPeriodo = p==="hoje" ? [fmt(hoje)]
                      : p==="7"    ? janela(7)
                      : p==="30"   ? janela(30)
                      : Object.keys(dias).sort();
  const tot=soma(chavesPeriodo);
  const erros=tot.n-tot.ok;
  const pct=tot.n?Math.round((tot.ok/tot.n)*100):0;

  const nBarras=(p==="30"||p==="sempre")?30:7;   // 7, como o percentual: com 8 sobrava uma barra fora da conta
  const serie=janela(nBarras).map(function(k){
    const r=dias[k]||{n:0,ok:0};
    const d=parseDate(k);
    return {key:k,n:r.n||0,ok:r.ok||0,
            rotulo:d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}),
            dow:["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"][d.getDay()],
            hoje:k===fmt(hoje)};
  });

  const s7=soma(janela(7));
  const ant=[];
  for(let i=13;i>=7;i--){ const d=new Date(hoje); d.setDate(d.getDate()-i); ant.push(fmt(d)); }
  const s14=soma(ant);
  const mediaDiaria=Math.round(s7.n/7);
  const variacao=s14.n?Math.round(((s7.n-s14.n)/s14.n)*100):null;

  let totalGeral=0;
  Object.keys(dias).forEach(function(k){ totalGeral+=(dias[k].n||0); });

  return {periodo:p,total:tot.n,acertos:tot.ok,erros:erros,pct:pct,
          serie:serie,mediaDiaria:mediaDiaria,variacao:variacao,
          totalGeral:totalGeral,temDados:totalGeral>0};
}

/* Seleção de questões para o menu de Exercícios, para as revisões e para
   os simulados. Filtro fechado, tudo opcional:
     materia, topico  ... recorte do Conteúdo programático
     niveis           ... array com 1, 2 e 3
     usarEm           ... "simulado" ou "revisao" (o menu não filtra: vê tudo)
     soErradas        ... só o que o aluno errou da última vez
     soNaoRespondidas ... só o que ele nunca viu
     limite           ... corta o resultado
   Devolve [{mat, top, q}], na ordem do edital. Embaralhar é decisão de
   quem exibe, não daqui, para o resultado continuar testável. */
function listarQuestoes(editalId,filtro,editaisRef){
  const f=filtro||{};
  const ed=(editaisRef||(typeof EDITAIS!=="undefined"?EDITAIS:{}))[editalId];
  if(!ed||!ed.topicos) return [];
  const out=[];
  const mats=Object.keys(ed.topicos).filter(function(m){
    return !f.materia||_normTexto(m)===_normTexto(f.materia);
  });
  /* f.topicos aceita as duas formas: texto do topico, ou par {mat,top}.
     O par existe porque duas materias podem ter topico de mesmo nome
     (Tributacao, por exemplo) e a tela deixa marcar topicos de materias
     diferentes na mesma sessao. f.topico (singular) continua valendo. */
  const _tops=(f.topicos&&f.topicos.length)?f.topicos.map(function(t){
    return (typeof t==="string")?{mat:null,top:_normTexto(t)}
                                :{mat:t.mat?_normTexto(t.mat):null,top:_normTexto(t.top)};
  }):null;
  mats.forEach(function(mat){
    (ed.topicos[mat]||[]).forEach(function(top){
      if(f.topico&&_normTexto(top)!==_normTexto(f.topico)) return;
      if(_tops&&!_tops.some(function(t){
        return t.top===_normTexto(top)&&(!t.mat||t.mat===_normTexto(mat));
      })) return;
      getQuestoes(editalId,mat,top).forEach(function(q){
        if(f.niveis&&f.niveis.length&&f.niveis.indexOf(q.nivel)===-1) return;
        if(f.usarEm&&(q.usar_em||[]).indexOf(f.usarEm)===-1) return;
        const h=statusQuestao(q.id);
        if(f.soErradas&&!(h&&h.ultimaCerta===false)) return;
        if(f.soNaoRespondidas&&h) return;
        out.push({mat:mat,top:top,q:q});
      });
    });
  });
  return f.limite>0?out.slice(0,f.limite):out;
}

/* ── ÍNDICE DE AGENDA POR TÓPICO ───────────────────────────────────
   Responde duas perguntas para CADA tópico do edital: em que dia ele
   cai no cronograma e como o aluno o avaliou. Alimenta o menu
   Conteúdo programático, onde o aluno procura o texto pelo nome em
   vez de varrer o cronograma dia a dia.

   Percorre os dias reais do plano chamando getTopicosDoDia, em vez de
   recalcular a posição do tópico na lista. É mais caro, e é de
   propósito: se a regra de distribuição mudar, este índice acompanha
   sozinho, sem virar uma segunda verdade sobre o agendamento.

   Vale a PRIMEIRA ocorrência. A lista de tópicos é circular
   (getTopicosDiaBase usa módulo), então um edital curto pode repetir
   o mesmo tópico mais adiante; o que interessa ao aluno é quando ele
   vê aquilo pela primeira vez.

   A confiança segue a mesma convenção do resto do app: dia com mais
   de um tópico guarda em est.percepcoes[i], dia de tópico único em
   est.percepcao.

   Chave do mapa: _normTexto(materia) + "|" + _normTexto(topico), a
   mesma tolerância de acento e caixa usada pelo conteúdo e pelas
   aulas. Sem plano configurado, devolve mapa vazio. */
function indexarAgendaTopicos(){
  const idx={};
  if(!STATE.inicio) return idx;
  if(_vivo()){
    const h=fmt(new Date()), M=_mapaVivo().dias;
    const poe=function(t,key,ti,n){ const k=_normTexto(t.mat)+"|"+_normTexto(t.top); if(!idx[k]) idx[k]={key:key,ti:ti,percepcao:n?_nivelDe(n):null}; };
    const ks=new Set(Object.keys(STATE.dias||{}).concat(Object.keys(STATE.agenda||{})));
    [...ks].filter(function(k){ return k<=h; }).sort().forEach(function(k){ _lerTopicos(k).forEach(function(t,i){ poe(t,k,i,t.n); }); });
    Object.keys(M).sort().forEach(function(k){ (M[k].tops||[]).forEach(function(t,i){ poe(t,k,i,0); }); });
    /* O que não coube até a prova também pode ser estudado e avaliado. */
    _mapaVivo().fora.forEach(function(t){ const k=_normTexto(t.mat)+"|"+_normTexto(t.top); if(!idx[k]) idx[k]={key:STATE.prova||h,ti:-1,percepcao:null,fora:true}; });
    return idx;
  }
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  const lim=getLimiteConteudo();
  const MAX_DIAS=800;   // trava de segurança: plano sem prova não roda para sempre
  const d=new Date(ini);
  for(let n=0;n<MAX_DIAS;n++,d.setDate(d.getDate()+1)){
    if(lim&&d>=lim) break;
    const key=fmt(d);
    const tops=getTopicosDoDia(key);
    if(!tops.length) continue;
    const est=STATE.dias[key]||{};
    const multi=tops.length>1;
    tops.forEach(function(t,i){
      if(!t||!t.mat||!t.top) return;
      const k=_normTexto(t.mat)+"|"+_normTexto(t.top);
      if(idx[k]) return;              // primeira ocorrência manda
      idx[k]={ key:key, ti:(multi?i:null), percepcao:(multi?(est.percepcoes||{})[i]:est.percepcao)||null };
    });
  }
  return idx;
}

function temConteudo(editalId,materia,topico){
  return !!getConteudo(editalId,materia,topico);
}
/* Quantos tópicos do edital já têm texto publicado. Alimenta o aviso
   de cobertura e serve de régua para saber o quanto falta escrever. */
function contarTopicosComConteudo(editalId,editaisRef){
  const ed=(editaisRef||(typeof EDITAIS!=="undefined"?EDITAIS:{}))[editalId];
  if(!ed||!ed.topicos) return 0;
  let n=0;
  Object.keys(ed.topicos).forEach(function(mat){
    (ed.topicos[mat]||[]).forEach(function(top){
      if(getConteudo(editalId,mat,top)) n++;
    });
  });
  return n;
}

function getAulas(editalId,cursinhoId,materia,topico){
  const curso=_cursoDe(editalId,cursinhoId);
  if(!curso||!materia||!topico) return [];
  const chaveMat=_acharChave(curso.topicos,materia);
  if(!chaveMat) return [];
  const chaveTop=_acharChave(curso.topicos[chaveMat],topico);
  if(!chaveTop) return [];
  const nums=curso.topicos[chaveMat][chaveTop]||[];
  const porNum={};
  (curso.catalogo||[]).forEach(function(a){ porNum[a.n]=a; });
  return nums.map(function(n){
    const a=porNum[n];
    if(!a) return null;
    const u=_urlSegura(a.u);
    return u?{n:a.n,t:String(a.t||"Aula "+a.n),u:u}:null;
  }).filter(Boolean);
}
/* Atalho para quem só quer a primeira aula do tópico. */
function getAulaLink(editalId,cursinhoId,materia,topico){
  const l=getAulas(editalId,cursinhoId,materia,topico);
  return l.length?l[0].u:"";
}
/* Quantos TÓPICOS do edital já abrem alguma aula. É esse número que
   o aluno vê no seletor, porque é o que muda a vida dele: aula no
   catálogo sem vínculo não vira botão em lugar nenhum. */
function contarTopicosComAula(editalId,cursinhoId){
  const curso=_cursoDe(editalId,cursinhoId);
  if(!curso) return 0;
  const porNum={};
  (curso.catalogo||[]).forEach(function(a){ if(_urlSegura(a.u)) porNum[a.n]=true; });
  return Object.keys(curso.topicos||{}).reduce(function(n,mat){
    return n+Object.values(curso.topicos[mat]||{}).filter(function(nums){
      return (nums||[]).some(function(x){return porNum[x];});
    }).length;
  },0);
}

/* ══ DOMÍNIO DO EDITAL ══════════════════════════════════════════
   Confiança sozinha mente: a média das notas dos tópicos JÁ vistos
   pode marcar 100% com o aluno tendo visto 2 de 8 tópicos. Domínio
   corrige isso pesando a confiança pela cobertura da matéria:
       dominio = confianca x cobertura / 100
   Uma matéria com 100% de confiança sobre 40% do conteúdo domina 40%
   do edital, que é a verdade que interessa na véspera da prova.
   confParcial marca a amostra pequena demais para colorir de verde. */
/* ══ ACERTO MEDIDO POR TÓPICO ══════════════════════════════════════
   O que o aluno ACHA que sabe vem das estrelas. O que ele SABE vem
   daqui. O dado já existia desde 31/08/2026 no STATE.questoes, que
   guarda {n, ok, ultimaCerta} por questão; faltava cruzar com o banco,
   que sabe a que matéria e tópico cada questão pertence. Nada novo é
   gravado, e por isso nada cresce no documento do Firestore.

   A CONTA É A ÚLTIMA RESPOSTA de cada questão, e não a razão acumulada.
   Quem refaz uma questão até acertar está aprendendo, e o acumulado
   puniria exatamente esse aluno: três erros e um acerto dariam 25% para
   quem hoje acerta. "Você sabe isto hoje?" se responde pela última
   tentativa. O total de tentativas fica em `respostas`, como contexto.

   AMOSTRA MÍNIMA: uma questão. O dono baixou de três para uma em
   28/11/2026, depois que a janela abaixo passou a existir: com a conta
   limitada ao plano atual, uma resposta já é informação do ciclo atual
   e não resíduo de teste antigo. Consequência a conhecer: uma única
   questão errada leva o tópico a 0%.

   JANELA: SÓ O PLANO ATUAL. Só entram as questões cuja ÚLTIMA resposta
   é da data de início do cronograma em diante. Isso resolve duas
   queixas de uma vez: reiniciar o cronograma passa a zerar a medição
   sozinho (o aluno esperava isso, e o reinício de propósito não apaga
   STATE.questoes), e resposta de um plano antigo para de pesar num
   plano novo. Usa a data que registrarResposta já grava em `ultima`,
   então nada novo é gravado.

   Registro sem data entra apenas quando não há início definido: com
   plano em curso, não dá para saber se ele é do ciclo atual, e o mais
   seguro é não afirmar nada sobre o aluno com base nele.       */
const ACERTO_MIN_AMOSTRA=1;
function calcAcertoPorTopico(editalId){
  const id=editalId||(typeof STATE!=="undefined"?STATE.prefeitura:null);
  const out={};
  if(!id||typeof listarQuestoes!=="function") return out;
  const desde=(typeof STATE!=="undefined"&&STATE.inicio)?STATE.inicio:null;
  listarQuestoes(id,{}).forEach(function(it){
    const h=statusQuestao(it.q.id);
    if(!h||!h.n) return;
    if(desde&&!(h.ultima&&h.ultima>=desde)) return;
    const chave=it.mat+"||"+it.top;
    const r=out[chave]||(out[chave]={mat:it.mat,top:it.top,
      respondidas:0,certas:0,erros:0,respostas:0,pct:null,medido:false});
    r.respondidas++;
    if(h.ultimaCerta) r.certas++;
    r.respostas+=(h.n||0);
  });
  Object.keys(out).forEach(function(k){
    const r=out[k];
    r.erros=r.respondidas-r.certas;
    r.pct=r.respondidas?Math.round(100*r.certas/r.respondidas):null;
    r.medido=r.respondidas>=ACERTO_MIN_AMOSTRA;
  });
  return out;
}

const DOMINIO_MIN_AMOSTRA=50; // % de cobertura da matéria p/ confiança "firme"
function calcDominio(confPct,coberturaPct){
  const c=Math.max(0,Math.min(100,Number(confPct)||0));
  const k=Math.max(0,Math.min(100,Number(coberturaPct)||0));
  const dominio=Math.round(c*k/100);
  return {dominio,confParcial:k>0&&k<DOMINIO_MIN_AMOSTRA,
    faixa:dominio>=70?"alta":dominio>=40?"media":dominio>0?"baixa":"nula"};
}

/* ── MEDALHAS ────────────────────────────────────────────────────
   Puro, sem DOM. Oito famílias, cada uma com níveis. Tudo sai de dados que
   o app já grava, e a cobertura do edital vem como parâmetro, porque
   calcCobertura mora no ui.js. */
/* Domínio nas conquistas é acerto, não a nota que o aluno se dá: tópico com
   pelo menos 3 questões respondidas e 70% de acerto na última resposta. */
const CONQ_DOMINIO_MIN=3, CONQ_DOMINIO_PCT=70;
function _contadoresMedalhas(){
  const dias=STATE.dias||{};
  let revisoes=0,simulados=0,somaSim=0,rts=0;
  const porMes={};
  Object.keys(dias).forEach(function(k){
    const e=dias[k]||{};
    if(_diaFeito(k)){
      const ref=e.registradoEm||k;
      const m=ref.slice(0,7); porMes[m]=(porMes[m]||0)+1;
    }
    if(e.rev7feito) revisoes++;
    if(e.rev30feito) revisoes++;
    if(e.simuladoFeito){ simulados++; if(typeof e.simuladoScore==="number") somaSim+=e.simuladoScore; }
    if(e.revisaoGeralFeita){ simulados++; if(typeof e.revisaoGeralScore==="number") somaSim+=e.revisaoGeralScore; }
    if(e.rtFeito) rts++;
  });
  let melhorMes=0;
  Object.keys(porMes).forEach(function(m){ if(porMes[m]>melhorMes) melhorMes=porMes[m]; });
  // Resiliência: voltou a estudar depois de 3+ dias previstos em branco
  let retomou=false;
  if(STATE.inicio){
    let seguidosSemEstudo=0;
    const hojeKey=fmt(new Date());
    for(let x=parseDate(STATE.inicio); fmt(x)<=hojeKey; x.setDate(x.getDate()+1)){
      const k=fmt(x);
      if(!_diaPrevisto(k)) continue;
      if(_diaFeito(k)){ if(seguidosSemEstudo>=3) retomou=true; seguidosSemEstudo=0; }
      else seguidosSemEstudo++;
    }
  }
  const ac=calcAcertoPorTopico();
  const dominados=Object.keys(ac).filter(function(k){ return ac[k].respondidas>=CONQ_DOMINIO_MIN&&ac[k].pct>=CONQ_DOMINIO_PCT; }).length;
  return {dominados:dominados,revisoes:revisoes,simulados:simulados,
    mediaSim:simulados?Math.round(somaSim/simulados):0,rts:rts,melhorMes:melhorMes,retomou:retomou};
}
function calcMedalhas(coberturaPct){
  const c=_contadoresMedalhas();
  const st=calcStreaks();
  const cob=coberturaPct||0;
  const def=[
    {id:"seq7",nv:1,   fam:"Constância", ic:"🔥", nome:"Primeira semana",   desc:"7 dias seguidos de estudo",        valor:st.recorde, meta:7},
    {id:"seq21",nv:2,  fam:"Constância", ic:"🔥", nome:"Hábito formado",    desc:"21 dias seguidos de estudo",       valor:st.recorde, meta:21},
    {id:"seq60",nv:3,  fam:"Constância", ic:"🔥", nome:"Inabalável",        desc:"60 dias seguidos de estudo",       valor:st.recorde, meta:60},
    {id:"cob25",nv:1,  fam:"Edital",     ic:"🗺️", nome:"Primeiro quarto",   desc:"25% do edital estudado",           valor:cob, meta:25},
    {id:"cob50",nv:2,  fam:"Edital",     ic:"🗺️", nome:"Meio do caminho",   desc:"50% do edital estudado",           valor:cob, meta:50},
    {id:"cob90",nv:3,  fam:"Edital",     ic:"🗺️", nome:"Edital na mão",     desc:"90% do edital estudado",           valor:cob, meta:90},
    {id:"dom10",nv:1,  fam:"Domínio",    ic:"🧠", nome:"Base sólida",       desc:"10 tópicos com 70% de acerto",        valor:c.dominados, meta:10},
    {id:"dom30",nv:2,  fam:"Domínio",    ic:"🧠", nome:"Especialista",      desc:"30 tópicos com 70% de acerto",        valor:c.dominados, meta:30},
    {id:"dom60",nv:3,  fam:"Domínio",    ic:"🧠", nome:"Mestre do edital",  desc:"60 tópicos com 70% de acerto",        valor:c.dominados, meta:60},
    {id:"rev10",nv:1,  fam:"Revisão",    ic:"🔁", nome:"Revisor",           desc:"10 revisões concluídas",           valor:c.revisoes, meta:10},
    {id:"rev40",nv:2,  fam:"Revisão",    ic:"🔁", nome:"Memória de elefante", desc:"40 revisões concluídas",         valor:c.revisoes, meta:40},
    {id:"rev100",nv:3, fam:"Revisão",    ic:"🔁", nome:"Blindado",          desc:"100 revisões concluídas",          valor:c.revisoes, meta:100},
    {id:"sim1",nv:1,   fam:"Simulado",   ic:"🎯", nome:"Estreia",           desc:"1º simulado registrado",           valor:c.simulados, meta:1},
    {id:"sim5",nv:2,   fam:"Simulado",   ic:"🎯", nome:"Ritmo de prova",    desc:"5 simulados registrados",          valor:c.simulados, meta:5},
    {id:"sim12",nv:3,  fam:"Simulado",   ic:"🎯", nome:"Veterano",          desc:"12 simulados registrados",         valor:c.simulados, meta:12},
    {id:"pont70",nv:3, fam:"Simulado",   ic:"🏹", nome:"Pontaria",          desc:"70% de média com 3+ simulados",    valor:(c.simulados>=3?c.mediaSim:0), meta:70},
    {id:"rt4",nv:1,    fam:"Retorno",    ic:"🔍", nome:"Autoconhecimento",  desc:"4 Retornos Técnicos feitos",       valor:c.rts, meta:4},
    {id:"rt12",nv:2,   fam:"Retorno",    ic:"🔍", nome:"Diagnóstico fino",  desc:"12 Retornos Técnicos feitos",      valor:c.rts, meta:12},
    {id:"mes20",nv:2,  fam:"Volume",     ic:"📅", nome:"Mês cheio",         desc:"20 dias de estudo num mês",        valor:c.melhorMes, meta:20},
    {id:"volta",nv:1,  fam:"Resiliência",ic:"💪", nome:"De volta ao rumo",  desc:"Voltar a estudar depois de 3 dias parado",      valor:(c.retomou?1:0), meta:1}
  ];
  const medalhas=def.map(function(m){
    return {id:m.id,familia:m.fam,icone:m.ic,nome:m.nome,desc:m.desc,nivel:m.nv,
      valor:m.valor,meta:m.meta,ok:m.valor>=m.meta,
      falta:Math.max(0,m.meta-m.valor)};
  });
  const conquistadas=medalhas.filter(function(m){return m.ok;}).length;
  // próxima medalha a cair: a não conquistada mais perto da meta
  const pendentes=medalhas.filter(function(m){return !m.ok&&m.meta>0;})
    .sort(function(a,b){ return (a.falta/a.meta)-(b.falta/b.meta); });
  return {medalhas:medalhas,conquistadas:conquistadas,total:medalhas.length,
    contadores:c,
    proxima:pendentes[0]||null};
}

/* ── MARCAÇÃO AUTOMÁTICA DO DIA (29/11/2026) ────────────────────────────
   Decisão do dono: quando o aluno lê o conteúdo e responde questões de
   TODOS os tópicos do dia, o sistema marca sozinho "Conteúdo Lido" e
   "Exercícios Resolvidos", em vez de exigir os dois cliques.

   Isso também fecha uma incoerência antiga: pelo rodapé da aula o aluno já
   registrava as estrelas sem marcar nada, e o dia aparecia concluído com as
   duas caixas vazias.

   Três regras que não são óbvias e que os testes seguram:

   1. A marcação só ADICIONA. Nada aqui desmarca o que o aluno marcou na
      mão, porque ele pode ter lido na apostila e o app não tem como saber.
   2. Tópico sem questão publicada conta como exercitado. Na formação a
      maioria ainda não tem banco, e sem essa regra o dia nunca fecharia
      sozinho e pareceria defeito.
   3. Responder questão NÃO cria dia novo. Um simulado cobre dezenas de
      tópicos de dias futuros, e criar registro para cada um congelaria o
      cronograma inteiro (topicosFix) de uma vez. Só dias que já existem,
      isto é, que o aluno abriu lendo ou marcando, são reavaliados. */
function congelarTopicosDia(dateKey){
  const d=STATE.dias[dateKey];
  if(!d||Array.isArray(d.topicosFix)) return;
  const base=getTopicosDiaBase(dateKey);
  if(base.length) d.topicosFix=base.map(function(t){return {mat:t.mat,top:t.top,peso:t.peso};});
}
/* Os tópicos que valem para o registro: os congelados, se houver, senão os
   do plano. A ordem é a mesma que indexa `lidosList`, `percepcoes` e
   `estrelasList`, e é por isso que o congelamento vem antes de escrever. */
function _topicosDoRegistro(dateKey){
  const d=STATE.dias[dateKey]||{};
  return (Array.isArray(d.topicosFix)&&d.topicosFix.length)?d.topicosFix:getTopicosDoDia(dateKey);
}
function topicoExercitado(materia,topico,editalId){
  const id=editalId||(typeof STATE!=="undefined"?STATE.prefeitura:null);
  const qs=getQuestoes(id,materia,topico);
  if(!qs.length) return true;   // sem banco publicado não há o que responder
  return qs.some(function(q){ const h=statusQuestao(q.id); return !!(h&&h.n); });
}
function marcarDiaAutomatico(dateKey){
  const d=STATE.dias[dateKey];
  if(!d) return false;
  const tops=_topicosDoRegistro(dateKey);
  if(!tops.length) return false;
  let mudou=false;
  if(!d.lido){
    const lidos=d.lidosList||{};
    if(tops.every(function(t,i){ return !!lidos[i]; })){ d.lido=true; mudou=true; }
  }
  if(!d.exercicios&&tops.every(function(t){ return topicoExercitado(t.mat,t.top); })){
    d.exercicios=true; mudou=true;
  }
  return mudou;
}
/* Chamada ao abrir a aula. Devolve true quando mudou algo, para quem chama
   decidir se salva e redesenha. */
function registrarLeituraTopico(materia,topico){
  if(!materia||!topico) return false;
  const ag=indexarAgendaTopicos()[_normTexto(materia)+"|"+_normTexto(topico)];
  if(!ag) return false;          // tópico fora do cronograma: nada a marcar
  /* Aula aberta antes da hora: só fica anotado que foi lida. Quem abre para
     espiar não está dizendo que estudou; quem diz isso é a nota. */
  if(_vivo()&&ag.key>fmt(new Date())){
    if(!STATE.lidos) STATE.lidos={};
    const t=getSequenciaTopicos().find(function(x){ return _normTexto(x.mat)===_normTexto(materia)&&_normTexto(x.top)===_normTexto(topico); });
    if(!t||STATE.lidos[_chaveTop(t)]) return false;
    STATE.lidos[_chaveTop(t)]=1; return true;
  }
  if(!STATE.dias[ag.key]) STATE.dias[ag.key]={};
  congelarTopicosDia(ag.key);
  const d=STATE.dias[ag.key];
  if(!d.lidosList) d.lidosList={};
  const ti=(ag.ti==null)?0:ag.ti;
  let mudou=false;
  if(!d.lidosList[ti]){ d.lidosList[ti]=true; mudou=true; }
  if(marcarDiaAutomatico(ag.key)) mudou=true;
  return mudou;
}
/* Chamada depois de responder questão. Varre só os dias que já existem e
   que ainda não têm as duas marcas. */
function reavaliarDiasAutomaticos(){
  let mudou=false;
  Object.keys(STATE.dias||{}).forEach(function(key){
    const d=STATE.dias[key];
    if(!d||(d.lido&&d.exercicios)) return;
    if(marcarDiaAutomatico(key)) mudou=true;
  });
  return mudou;
}

/* ══════════════════════════════════════════════════════════════════
   CRONOGRAMA VIVO (27/12/2026)
   Até aqui o plano era uma tabela fixa: o dia 12 mostrava o 12º grupo
   de tópicos, estudasse o aluno ou não. Faltar criava dívida, adiantar
   não mudava nada, e o app só sabia perguntar o que fazer com os dias
   perdidos.
   Agora o plano é uma FILA. O que falta estudar é distribuído de hoje em
   diante, pela rotina do aluno, e se refaz sozinho a cada dia aberto.

   Três regras, e o resto decorre delas:
   1. O PASSADO NÃO MUDA. Dia passado guarda só o que foi estudado nele
      (STATE.dias[k].topicosFix). O que não foi feito volta para a fila,
      e por isso não existe tópico atrasado.
   2. HOJE FICA FIXO. A lista do dia é gravada na primeira vez que o app
      abre (STATE.agenda[hoje].tops) e não troca enquanto o aluno estuda.
   3. O CICLO 5+1+1 CONTA SESSÕES FEITAS, e não dias do calendário. Quem
      some duas semanas volta exatamente de onde parou.

   STATE.agenda[k] = {t, c, p, n, tops, seg, adn}
     t  tipo do dia: coach, conteudo, rt, ex, mini, reforco, rg, treino,
        prova, descanso, falta
     c  ciclos já fechados antes deste dia; o dia de exercícios com c=2
        é o da revisão 3
     p  posição no ciclo, só em dia que conta como sessão
     n  quantas vezes esta mesma revisão já foi oferecida
     tops  tópicos do dia, só enquanto ele está aberto
     seg   quantos tópicos seguiram para frente quando o dia fechou
     adn   quantos foram adiantados
   ══════════════════════════════════════════════════════════════════ */
const PLANO_FOLGA_MINI=14;                     // mini simulado: pelo menos 14 dias antes da prova
const PLANO_DIAS_RG=[7,8,6,9,5,10,4,11];       // Revisão Geral: o dia de estudo mais perto de 7 antes
let _planoVer=0, _mapaMemo=null;
function _vivo(){ return typeof STATE!=="undefined"&&STATE.plano==="vivo"&&!!STATE.inicio; }
/* Chamada por save(): o futuro é calculado, e não gravado, então precisa ser
   refeito quando algo muda. */
function planoMudou(){ _planoVer++; }
function _somaDias(k,n){ const d=parseDate(k); d.setDate(d.getDate()+n); return fmt(d); }
function _difDias(a,b){ return Math.round((parseDate(b)-parseDate(a))/86400000); }
function _chaveTop(t){ return t.mat+"||"+t.top; }
function _nivelDe(n){ return n<=2?"baixa":n<=4?"media":"alta"; }
function _estrelasDe(nivel){ return nivel==="alta"?5:nivel==="media"?3:nivel==="baixa"?2:0; }
function _porSessao(h){ return Math.max(1,Math.floor((h||3)/MIN_POR_TOPICO_H)); }
function _cicloDe(e){ return e.t==="ex"?e.c+1:(e.c||0); }   // tópico adiantado no dia de exercícios já é do ciclo seguinte

/* ── Leitura e escrita dos tópicos de um dia ──
   Dia de um tópico só guardava a nota solta em `percepcao`; dia de vários,
   em listas por posição. No plano vivo as duas formas andam juntas, porque
   um tópico adiantado transforma um dia de um em um dia de dois. */
function _lerTopicos(k){
  const d=(STATE.dias||{})[k]||{}, e=(STATE.agenda||{})[k]||{};
  const tops=Array.isArray(e.tops)?e.tops:Array.isArray(d.topicosFix)?d.topicosFix:[];
  const est=d.estrelasList||{}, perc=d.percepcoes||{};
  const temLista=Object.keys(est).length>0||Object.keys(perc).length>0;
  return tops.map(function(t,i){
    /* No Dia 1 a nota solta é da clareza sobre o edital, e não de tópico. */
    const n=temLista?(est[i]||_estrelasDe(perc[i]||"")):k===STATE.inicio?0:(d.estrelas||_estrelasDe(d.percepcao||""));
    const lido=!!(d.lidosList||{})[i];
    return {mat:t.mat,top:t.top,peso:t.peso,ad:t.ad,n:n||0,lido:lido,
      feito:!!n||!!(d.lido&&d.exercicios)||(lido&&_respondeuTopico(t))};
  });
}
function _respondeuTopico(t){
  return getQuestoes(STATE.prefeitura,t.mat,t.top).some(function(q){ const h=statusQuestao(q.id); return !!(h&&h.n); });
}
function _gravarTopicos(d,arr){
  d.topicosFix=arr.map(function(t){ return {mat:t.mat,top:t.top,peso:t.peso}; });
  const est={},perc={},lidos={};
  arr.forEach(function(t,i){ if(t.n){ est[i]=t.n; perc[i]=_nivelDe(t.n); } if(t.lido) lidos[i]=true; });
  d.estrelasList=est; d.percepcoes=perc; d.lidosList=lidos;
  const agg=aggregateEstrelas(est,arr.length);
  if(agg!=null){ d.estrelas=agg; d.percepcao=_nivelDe(agg); }
  else{ delete d.estrelas; delete d.percepcao; }
}
/* Tudo o que já foi estudado, para a fila não oferecer de novo. Vale a nota ou
   as duas marcas (leu e respondeu): quem fez a sessão e esqueceu as estrelas
   não estuda o tópico outra vez, só fica devendo a nota. */
function topicosEstudados(){
  const s=new Set(), h=fmt(new Date());
  const ks=new Set(Object.keys(STATE.dias||{})); if((STATE.agenda||{})[h]) ks.add(h);
  ks.forEach(function(k){ if(k<=h) _lerTopicos(k).forEach(function(t){ if(t.feito) s.add(_chaveTop(t)); }); });
  return s;
}
function filaDeTopicos(fora){
  const feitos=topicosEstudados(), hj=new Set((fora||[]).map(_chaveTop));
  const q=getSequenciaTopicos().filter(function(t){ const k=_chaveTop(t); return !feitos.has(k)&&!hj.has(k); });
  /* O prazo não cobre tudo e o aluno decidiu manter: ficam por último os
     tópicos das matérias em que ele mais acerta. O peso por tópico é quase
     igual em todas, então escolher pelo peso não mudaria nada. */
  const ult=STATE.deixarPorUltimo;
  if(!Array.isArray(ult)||!ult.length) return q;
  const pos=function(t){ const i=ult.indexOf(t.mat); return i<0?0:ult.length-i; };
  return q.map(function(t,i){ return [t,i]; }).sort(function(a,b){ return pos(a[0])-pos(b[0])||a[1]-b[1]; }).map(function(x){ return x[0]; });
}

/* ── O plano em si: puro, não lê nem grava STATE ── */
function diaRevisaoGeral(prova,livres,de){
  for(let i=0;i<PLANO_DIAS_RG.length;i++){
    const k=_somaDias(prova,-PLANO_DIAS_RG[i]);
    if(k>=de&&!livres.includes(parseDate(k).getDay())) return k;
  }
  return null;
}
function planejarDias(o){
  const fila=o.fila.slice(), dias={}, prova=o.prova||null, livres=o.livres||[], minis=o.minis||[];
  let p=o.p||0, c=o.c||0, of=o.of||1, temCiclo=!!o.temCiclo, fim=null, k=o.de;
  const rg=prova&&!o.rgFeita&&!o.retaFinal?diaRevisaoGeral(prova,livres,o.de):null;
  const soTreino=!!prova&&(!!o.rgFeita||!!o.retaFinal);
  if(livres.length<7) for(let g=0;g<1500;g++,k=_somaDias(k,1)){
    if(prova&&k>=prova){ if(k===prova) dias[k]={t:"prova",c:c}; break; }
    if(livres.includes(parseDate(k).getDay())){ dias[k]={t:"descanso",c:c}; continue; }
    if(rg&&k===rg){ dias[k]={t:"rg",c:c}; continue; }
    if(soTreino||(rg&&k>rg)){ dias[k]={t:"treino",c:c}; continue; }
    if(o.coach===k){ dias[k]={t:"coach",p:0,c:c}; p=1; continue; }
    let t=null;
    while(!t){
      if(p<5){
        if(fila.length) t="conteudo";
        else if(temCiclo) p=5;                 // acabou o conteúdo: fecha o ciclo aberto e pronto
        else t="reforco";
      }
      else if(p===5) t="rt";
      else if(p===6){
        if(o.exPronto===c+1){ c++; temCiclo=false; of=1; p=c%3?0:7; }
        else t="ex";
      }
      else if((prova&&_difDias(k,prova)<PLANO_FOLGA_MINI)||minis.includes(c/3)){ p=0; of=1; }
      else t="mini";
    }
    const e=dias[k]={t:t,p:t==="reforco"?0:p,c:c};
    if(t==="conteudo"){ e.tops=fila.splice(0,o.n); fim=k; temCiclo=true; p++; continue; }
    if(t==="reforco"){ if(!prova) break; continue; }
    e.n=of; of=1;
    if(t==="rt"){ p=6; continue; }
    if(t==="ex"){ c++; temCiclo=false; p=c%3?0:7; }
    else p=0;
    if(!prova&&!fila.length) break;
  }
  return {dias:dias,fim:fila.length?null:fim,faltam:fila.length,fora:fila,rg:rg};
}
/* Primeira data em que a prova cabe: fim do conteúdo, Revisão Geral num dia de
   estudo depois dele, e a semana de treino. */
function previsaoProva(fim,livres){
  for(let j=8;j<25;j++){
    const p=_somaDias(fim,j), r=diaRevisaoGeral(p,livres,_somaDias(p,-30));
    if(r&&r>fim) return p;
  }
  return _somaDias(fim,8);
}

/* ── Onde o aluno está no ciclo ── */
function _avancar(p,c,t){
  if(t==="rt") return {p:6,c:c};
  if(t==="ex") return {p:(c+1)%3?0:7,c:c+1};
  if(t==="mini") return {p:0,c:c};
  if(t==="reforco") return {p:p,c:c};
  return {p:Math.min(5,p+1),c:c};
}
function _sessaoFeita(k,e){
  const d=(STATE.dias||{})[k]||{};
  if(e.t==="coach") return true;
  if(e.t==="conteudo") return _lerTopicos(k).some(function(t){ return t.feito; });
  if(e.t==="rt") return !!d.rtFeito||!_topicosDoCiclo(e.c).some(function(f){ return f.perc&&f.perc!=="alta"; });
  if(e.t==="ex") return !!d.revisaoFeita||_cicloRevisado(e.c);
  if(e.t==="mini") return !!d.simuladoFeito||_minisFeitos().includes(e.c/3);
  return true;
}
/* Revisão ignorada volta uma vez, no dia de estudo seguinte. Na segunda o plano
   segue, porque travar o conteúdo novo por causa dela seria pior; a revisão
   continua aberta no menu Revisões. */
function _estadoAntes(k){
  const A=STATE.agenda||{}, ks=Object.keys(A).filter(function(x){ return x<k; }).sort();
  let r={p:0,c:0,of:1};
  for(let i=ks.length-1;i>=0;i--){
    const e=A[ks[i]]; if(e.p==null) continue;
    const revisao=e.t==="rt"||e.t==="ex"||e.t==="mini";
    if(_sessaoFeita(ks[i],e)||(revisao&&(e.n||1)>=2)) r=Object.assign(_avancar(e.p,e.c,e.t),{of:1});
    else r={p:e.p,c:e.c,of:revisao?(e.n||1)+1:1};
    break;
  }
  return r;
}
function _topicosDoCiclo(c,ate){
  const A=STATE.agenda||{}, h=ate||fmt(new Date()), out=[];
  Object.keys(A).sort().forEach(function(k){
    if(k>h||_cicloDe(A[k])!==c) return;
    out.push.apply(out,_itensDoDia(k,k<fmt(new Date())));
  });
  return out;
}
function _itensDoDia(k,soFeitos){
  const l=_lerTopicos(k), est=(STATE.dias||{})[k]||{}, out=[];
  l.forEach(function(t,i){
    if(soFeitos&&!t.feito) return;
    const o={key:k,mat:t.mat,top:t.top,est:est,perc:t.n?_nivelDe(t.n):null,text:t.mat+": "+t.top};
    if(l.length>1) o.topIdx=i;
    out.push(o);
  });
  return out;
}
function _cicloRevisado(c){
  const l=_topicosDoCiclo(c);
  return l.length>0&&l.every(function(t){ return !!t.est.exRevisao; });
}
function _minisFeitos(){
  const out=[];
  Object.keys(STATE.dias||{}).forEach(function(k){
    const d=STATE.dias[k]||{}, e=(STATE.agenda||{})[k]||{};
    if(!d.simuladoFeito) return;
    if(d.miniNum) out.push(d.miniNum); else if(e.t==="mini") out.push(e.m||e.c/3);
  });
  return out;
}
function _parametros(st,de){
  const A=STATE.agenda||{}, prova=STATE.prova||null;
  const rgs=prova?Object.keys(A).filter(function(k){ return A[k].t==="rg"&&k<de&&_difDias(k,prova)<=11; }):[];
  const rgFeita=rgs.length>=2||rgs.some(function(k){ return ((STATE.dias||{})[k]||{}).revisaoGeralFeita||_somaDias(k,1)===de&&k===fmt(new Date()); });
  return {de:de,livres:STATE.diasLivres||[],n:_porSessao(STATE.horasDia),prova:prova,p:st.p,c:st.c,of:st.of,
    temCiclo:st.temCiclo!=null?st.temCiclo:_topicosDoCiclo(st.c).length>0,
    exPronto:st.p>=5&&_cicloRevisado(st.c)?st.c+1:0, minis:_minisFeitos(), rgFeita:rgFeita,
    retaFinal:!!prova&&!rgFeita&&STATE.inicio<_somaDias(prova,-11)&&!diaRevisaoGeral(prova,STATE.diasLivres||[],de)};
}
/* De onde o futuro parte. Com o dia de hoje aberto, conta com ele feito: se não
   for, amanhã a conta se refaz sozinha. */
function _partida(h,ignorarHoje){
  const e=ignorarHoje?null:(STATE.agenda||{})[h];
  if(h<STATE.inicio) return {de:STATE.inicio,coach:STATE.inicio,st:{p:0,c:0,of:1,temCiclo:false},hoje:[]};
  if(!e) return {de:h,coach:h===STATE.inicio?h:null,st:_estadoAntes(h),hoje:[]};
  const st=e.p==null?_estadoAntes(h):Object.assign(_avancar(e.p,e.c,e.t),{of:1});
  if(e.t==="conteudo") st.temCiclo=true;
  return {de:_somaDias(h,1),coach:null,st:st,hoje:e.tops||[]};
}
function _mapaVivo(){
  const h=fmt(new Date()), e=(STATE.agenda||{})[h];
  const sig=[_planoVer,h,STATE.inicio,STATE.prova,STATE.diasLivres,STATE.horasDia,STATE.prefeitura,STATE.ordemPlano,STATE.deixarPorUltimo,
    Object.keys(STATE.dias||{}).length,JSON.stringify((STATE.dias||{})[h]||0).length,e?e.t+(e.tops||[]).length:"-"].join("|");
  if(_mapaMemo&&_mapaMemo.st===STATE&&_mapaMemo.sig===sig) return _mapaMemo.r;
  const a=_partida(h), r=planejarDias(Object.assign(_parametros(a.st,a.de),{fila:filaDeTopicos(a.hoje),coach:a.coach}));
  /* Fila vazia porque o resto do edital está na lista de hoje. */
  if(!r.faltam&&!r.fim) r.fim=a.hoje.length?h:_ultimoConteudo();
  _mapaMemo={st:STATE,sig:sig,r:r};
  return r;
}
function _ultimoConteudo(){
  const h=fmt(new Date());
  return Object.keys(STATE.dias||{}).filter(function(k){ return k<=h&&_lerTopicos(k).some(function(t){ return t.feito; }); }).sort().pop()||null;
}
function _entrada(k){ return (STATE.agenda||{})[k]||_mapaVivo().dias[k]||null; }

/* Tipo do dia, na mesma língua para o plano vivo e para o antigo. */
function tipoDoDia(k){
  if(!STATE.inicio||k<STATE.inicio) return "antes";
  if(isProvaDay(k)) return "prova";
  if(STATE.prova&&k>STATE.prova) return "fora";
  if(_vivo()){
    const e=_entrada(k); if(e) return e.t;
    if(isDiaLivre(parseDate(k).getDay())) return "descanso";
    return k<fmt(new Date())?"falta":"reforco";
  }
  if(isRevisaoGeralDay(k)) return "rg";
  if(isSimuladoDay(k)) return "mini";
  if(k===STATE.inicio) return "coach";
  const p=getCicloPos(k);
  return p===-1?"descanso":p===5?"rt":p===6?"ex":isRetaFinalDay(k)?"treino":"conteudo";
}
/* Resumo que a tela mostra: quando termina e quanto sobra até a prova. */
function resumoDoPlano(){
  if(!_vivo()) return null;
  const m=_mapaVivo(), total=getSequenciaTopicos().length;
  return {total:total,estudados:total-filaDeTopicos().length,faltam:m.faltam,fora:m.fora,fim:m.fim,rg:_chaveRG(),
    antes:STATE.prova&&m.fim?_difDias(m.fim,STATE.prova):null,prova:STATE.prova||null,auto:!!STATE.provaAuto};
}
function _chaveRG(){
  const m=_mapaVivo(); if(m.rg) return m.rg;
  return Object.keys(STATE.agenda||{}).filter(function(k){ return STATE.agenda[k].t==="rg"&&STATE.prova&&k<STATE.prova&&_difDias(k,STATE.prova)<=11; }).sort().pop()||null;
}

/* ── A virada do dia ──
   Fecha os dias que passaram, preenche os que o app não abriu e fixa a lista
   de hoje. Devolve true quando mexeu em algo, para quem chama salvar. */
function _fecharDia(k){
  const e=STATE.agenda[k]; if(!Array.isArray(e.tops)) return;
  const l=_lerTopicos(k), fica=l.filter(function(t){ return t.feito; });
  if(!STATE.lidos) STATE.lidos={};
  l.forEach(function(t){ if(!t.feito&&t.lido) STATE.lidos[_chaveTop(t)]=1; });
  e.seg=l.filter(function(t){ return !t.feito&&!t.ad; }).length;
  e.adn=fica.filter(function(t){ return t.ad; }).length;
  const d=STATE.dias[k], coach=k===STATE.inicio;
  if(l.length&&d){
    if(fica.length){ d.lido=true; _gravarTopicos(d,fica); }
    else{
      ["topicosFix","estrelasList","percepcoes","lidosList","lido","exercicios","aberto","collapsed"].forEach(function(c){ delete d[c]; });
      if(!coach){ delete d.estrelas; delete d.percepcao; }
      if(!Object.keys(d).filter(function(c){ return c!=="registradoEm"; }).length) delete STATE.dias[k];
    }
  }
  delete e.tops;
}
function abrirDia(){
  if(!_vivo()) return false;
  const h=fmt(new Date()); if(!STATE.agenda) STATE.agenda={}; if(!STATE.dias) STATE.dias={};
  const A=STATE.agenda; let mudou=false, faltas=0, seguiram=0, adiantou=0;
  Object.keys(A).sort().forEach(function(k){
    if(k>h){ delete A[k]; mudou=true; }        // relógio do aparelho voltou no tempo
    else if(k<h&&Array.isArray(A[k].tops)){ _fecharDia(k); seguiram+=A[k].seg; adiantou+=A[k].adn; mudou=true; }
  });
  if(A[h]||h<STATE.inicio) return mudou;
  const ini=STATE.inicio, ult=Object.keys(A).sort().pop();
  for(let k=ult?_somaDias(ult,1):ini;k<h;k=_somaDias(k,1)){
    const st=_estadoAntes(k), d=STATE.dias[k];
    if(k===ini) A[k]={t:"coach",p:0,c:0};
    else if(STATE.prova&&k===STATE.prova) A[k]={t:"prova",c:st.c};
    else if(STATE.prova&&k>STATE.prova) A[k]={t:"descanso",c:st.c};     // entre uma prova e o próximo plano ninguém deve nada
    /* Aluno com o app antigo ainda aberto em outro aparelho: o dia tem
       registro, só não tem agenda. */
    else if(d&&Array.isArray(d.topicosFix)&&_lerTopicos(k).some(function(t){ return t.feito; })) A[k]={t:"conteudo",p:st.p<5?st.p:4,c:st.c};
    else if(isDiaLivre(parseDate(k).getDay())) A[k]={t:"descanso",c:st.c};
    else{ A[k]={t:"falta",c:st.c}; faltas++; }
    mudou=true;
  }
  planoMudou();
  if(STATE.prova&&h>STATE.prova){ if(!STATE.provaAuto||!filaDeTopicos().length) return mudou; }
  if(STATE.provaAuto) _atualizarPrevisao();
  const a=_partida(h), r=planejarDias(Object.assign(_parametros(a.st,a.de),{fila:filaDeTopicos(),coach:a.coach}));
  const e=r.dias[h]; if(!e) return mudou;
  A[h]=Object.assign({},e); if(e.tops) A[h].tops=e.tops.map(function(t){ return {mat:t.mat,top:t.top,peso:t.peso}; });
  /* Registro que já existe em hoje (migração) entra depois dos tópicos do plano. */
  const d=STATE.dias[h];
  if(d&&Array.isArray(d.topicosFix)&&d.topicosFix.length){
    const planejados=A[h].tops||[]; delete A[h].tops;
    const ja=_lerTopicos(h), tem=new Set(ja.map(_chaveTop));
    const lista=planejados.filter(function(t){ return !tem.has(_chaveTop(t)); }).concat(ja.map(function(t){ return Object.assign(t,{ad:1}); }));
    A[h].tops=lista.map(function(t){ return t.ad?{mat:t.mat,top:t.top,peso:t.peso,ad:1}:{mat:t.mat,top:t.top,peso:t.peso}; });
    _gravarTopicos(d,lista);
  }
  /* Aula aberta antes da hora chega marcada como lida. */
  const lidos=STATE.lidos||{}, ts=A[h].tops||[];
  if(ts.some(function(t){ return lidos[_chaveTop(t)]; })){
    if(!STATE.dias[h]) STATE.dias[h]={};
    const l=_lerTopicos(h); l.forEach(function(t){ if(lidos[_chaveTop(t)]){ t.lido=true; delete lidos[_chaveTop(t)]; } });
    _gravarTopicos(STATE.dias[h],l);
  }
  planoMudou();
  if(adiantou) STATE.avisoPlano={k:h,tipo:"adiantou",n:adiantou};
  else if(faltas||seguiram) STATE.avisoPlano={k:h,tipo:"ajuste",n:faltas};
  else if(STATE.avisoPlano&&STATE.avisoPlano.k!==h) delete STATE.avisoPlano;
  return true;
}
/* Sem data marcada, a prova é uma previsão e anda junto com o plano. */
function _atualizarPrevisao(){
  const h=fmt(new Date()), a=_partida(h), fila=filaDeTopicos(a.hoje);
  if(!fila.length&&!a.hoje.length){
    const f=_ultimoConteudo(); if(f&&(!STATE.prova||STATE.prova<f)) STATE.prova=previsaoProva(f,STATE.diasLivres||[]);
    return;
  }
  const prova=STATE.prova; STATE.prova=null;
  const r=planejarDias(Object.assign(_parametros(a.st,a.de),{fila:fila,coach:a.coach}));
  STATE.prova=(r.fim||(!fila.length&&h))?previsaoProva(r.fim||h,STATE.diasLivres||[]):prova;
  if(STATE.prova&&STATE.prova<=h) STATE.prova=_somaDias(h,8);
  planoMudou();
}
/* A rotina ou a prova mudou: o dia de hoje só é refeito se ainda está intacto. */
function replanejar(){
  if(!_vivo()) return;
  const h=fmt(new Date()), A=STATE.agenda||(STATE.agenda={});
  abrirDia();
  if(A[h]&&!_hojeComecou()){
    delete A[h];
    const d=STATE.dias[h];
    if(d){ delete d.topicosFix; delete d.lidosList; delete d.lido; delete d.exercicios; if(!Object.keys(d).length) delete STATE.dias[h]; }
  }
  planoMudou(); abrirDia();
  if(STATE.provaAuto) _atualizarPrevisao();
  planoMudou();
}
function _hojeComecou(){
  const h=fmt(new Date());
  return _diaFeito(h)||_lerTopicos(h).some(function(t){ return t.n||t.lido||t.feito; });
}

/* ── Estudar fora da ordem ──
   A nota de um tópico do futuro entra em HOJE, que é quando ele foi estudado.
   Antes ela ia para o dia em que o tópico estava marcado, e o plano não
   percebia que o aluno tinha se adiantado. Devolve {key, ti}. */
function prepararRegistro(mat,top){
  const ag=indexarAgendaTopicos()[_normTexto(mat)+"|"+_normTexto(top)], h=fmt(new Date());
  if(!_vivo()||!ag||(ag.key<=h&&!ag.fora)) return ag?{key:ag.key,ti:ag.ti}:null;
  comecarHoje();                               // começou antes do combinado: o plano começa junto
  abrirDia();
  const A=STATE.agenda, e=A[h]||(A[h]={t:"descanso",c:_estadoAntes(h).c});
  const t=getSequenciaTopicos().find(function(x){ return _normTexto(x.mat)===_normTexto(mat)&&_normTexto(x.top)===_normTexto(top); });
  if(!t) return null;
  if(!STATE.dias[h]) STATE.dias[h]={};
  const l=_lerTopicos(h); if(!Array.isArray(e.tops)) e.tops=[];
  const k=_chaveTop(t), lido=!!(STATE.lidos||{})[k]; if(lido) delete STATE.lidos[k];
  e.tops.push({mat:t.mat,top:t.top,peso:t.peso,ad:1});
  l.push({mat:t.mat,top:t.top,peso:t.peso,n:0,lido:lido});
  _gravarTopicos(STATE.dias[h],l);
  planoMudou();
  return {key:h,ti:l.length-1};
}
/* Aluno que faz o Dia 1 antes da data marcada: o plano começa hoje, senão o
   primeiro dia de verdade amanheceria sem nada para estudar. */
function comecarHoje(){
  const h=fmt(new Date());
  if(!_vivo()||h>=STATE.inicio) return STATE.inicio;
  if(STATE.dias[STATE.inicio]){ STATE.dias[h]=Object.assign(STATE.dias[h]||{},STATE.dias[STATE.inicio]); delete STATE.dias[STATE.inicio]; }
  STATE.inicio=h; planoMudou(); abrirDia();
  return h;
}
/* "Apagar registro" de hoje: some a nota e somem os adiantados, que voltam
   para o lugar deles na fila. */
function planoDiaLimpo(k){
  const e=(STATE.agenda||{})[k];
  if(e&&Array.isArray(e.tops)) e.tops=e.tops.filter(function(t){ return !t.ad; });
  planoMudou();
}

/* ── Ciclos de revisão e mini simulados ──
   Quem identifica uma revisão é o NÚMERO do ciclo, e não a data: a data anda
   com o plano, e o resultado do aluno não pode se perder no caminho. `rid` é o
   que entra na chave do resultado; revisão de antes do plano vivo mantém a
   data, senão a nota antiga sumiria. */
function _todasEntradas(){
  const h=fmt(new Date()), A=STATE.agenda||{}, M=_mapaVivo().dias, o={};
  Object.keys(A).forEach(function(k){ if(k<=h) o[k]=A[k]; });
  Object.keys(M).forEach(function(k){ if(!o[k]) o[k]=M[k]; });
  return o;
}
function ciclosDoPlano(){
  const h=fmt(new Date());
  if(!_vivo()){
    const out=[]; if(!STATE.inicio) return out;
    const f=new Date(), fim=STATE.prova||fmt(new Date(f.getFullYear(),f.getMonth()+3,f.getDate()));
    let n=0;
    for(let k=STATE.inicio;k<=fim;k=_somaDias(k,1)){
      if(getCicloPos(k)!==6) continue;
      const d=parseDate(k), dow=d.getDay(); d.setDate(d.getDate()+(dow===0?-6:1-dow));
      n++; out.push({num:n,key:k,rid:k,topicos:getTopicosFracos(d)});
    }
    return out;
  }
  const E=_todasEntradas(), tops={}, ex={};
  Object.keys(E).sort().forEach(function(k){
    const e=E[k], c=_cicloDe(e);
    const l=k>h||(!(STATE.agenda||{})[k])?(e.tops||[]).map(function(t){ return {key:k,mat:t.mat,top:t.top,est:{},perc:null,text:t.mat+": "+t.top}; }):_itensDoDia(k,k<h);
    if(l.length) (tops[c]=tops[c]||[]).push.apply(tops[c],l);
    if(e.t==="ex"&&!(ex[e.c]&&((STATE.dias||{})[ex[e.c]]||{}).revisaoFeita)) ex[e.c]=k;
  });
  const cedo={}; Object.keys(STATE.dias||{}).forEach(function(k){ const n=(STATE.dias[k]||{}).revisaoNum; if(n) cedo[n-1]=k; });
  return Object.keys(tops).map(Number).sort(function(a,b){ return a-b; }).map(function(c){
    const l=tops[c], key=cedo[c]||ex[c]||(l.every(function(t){ return !!t.perc; })?l[l.length-1].key:null);
    return key?{num:c+1,key:key,rid:((STATE.agenda||{})[key]||{}).leg?key:"c"+(c+1),topicos:l}:null;
  }).filter(Boolean);
}
function minisDoPlano(){
  if(!_vivo()){
    const out=[]; if(!STATE.inicio||!STATE.prova) return out;
    for(let k=STATE.inicio;k<=STATE.prova;k=_somaDias(k,1)) if(isSimuladoDay(k)){
      const u=getNumRevisao(getPrevNonFreeDay(k));
      out.push({num:u/3,key:k,rid:k,revNums:[Math.max(1,u-2),u-1,u].filter(function(n,i,a){ return n>0&&a.indexOf(n)===i; })});
    }
    return out;
  }
  const E=_todasEntradas(), por={};
  const poe=function(num,k,e){ if(por[num]&&((STATE.dias||{})[por[num].key]||{}).simuladoFeito) return;
    por[num]={num:num,key:k,rid:e&&e.leg?k:"c"+num,revNums:(e&&e.rv)||[3*num-2,3*num-1,3*num]}; };
  Object.keys(E).sort().forEach(function(k){ if(E[k].t==="mini") poe(E[k].m||E[k].c/3,k,E[k]); });
  Object.keys(STATE.dias||{}).forEach(function(k){ const d=STATE.dias[k]||{}; if(d.miniNum&&d.simuladoFeito) por[d.miniNum]={num:d.miniNum,key:k,rid:((STATE.agenda||{})[k]||{}).leg?k:"c"+d.miniNum,revNums:[3*d.miniNum-2,3*d.miniNum-1,3*d.miniNum]}; });
  return Object.keys(por).map(Number).sort(function(a,b){ return a-b; }).map(function(n){ return por[n]; });
}
/* Dia em que o registro de uma revisão ou simulado feito antes da hora entra. */
function diaDoRegistro(k){ const h=fmt(new Date()); return _vivo()&&k>h?h:k; }

/* ── Simular sem gravar ──
   É o que a configuração usa para mostrar o plano antes de o aluno decidir. */
function primeiroDiaDeEstudo(de,livres){
  let k=de; for(let i=0;i<7;i++,k=_somaDias(k,1)) if(!livres.includes(parseDate(k).getDay())) return k;
  return de;
}
function simularPlano(o){
  o=o||{}; const h=fmt(new Date());
  const guarda={}; ["prefeitura","diasLivres","horasDia","prova","inicio","ordemPlano","agenda","dias","plano"].forEach(function(c){ guarda[c]=STATE[c]; });
  try{
    if(o.prefeitura) STATE.prefeitura=o.prefeitura;
    if(o.diasLivres) STATE.diasLivres=o.diasLivres;
    if(o.horasDia) STATE.horasDia=o.horasDia;
    if(o.novo||!STATE.inicio){
      STATE.ordemPlano="recomendada"; STATE.agenda={}; STATE.dias={}; STATE.plano="vivo";
      STATE.inicio=primeiroDiaDeEstudo(h,STATE.diasLivres||[]);
    }
    const livres=STATE.diasLivres||[]; if(livres.length>=7) return null;
    const total=getSequenciaTopicos().length; if(!total) return null;
    const a=_partida(h,!_hojeComecou()), fila=filaDeTopicos(a.hoje);
    const roda=function(prova,n){ STATE.prova=prova; const x=_parametros(a.st,a.de); if(n) x.n=n;
      return planejarDias(Object.assign(x,{fila:fila,coach:a.coach})); };
    const solto=roda(null), fimSolto=solto.fim||(a.hoje.length?h:_ultimoConteudo())||h;
    const prev=previsaoProva(fimSolto,livres), n=_porSessao(STATE.horasDia);
    const out={inicio:STATE.inicio,total:total,restantes:fila.length+a.hoje.length,n:n,fimLivre:fimSolto,previsao:prev<=h?_somaDias(h,8):prev,
      fim:fimSolto,antes:null,rg:null,faltam:0,cabem:total,fora:[]};
    if(o.prova){
      const r=roda(o.prova);
      out.fim=r.faltam?null:(r.fim||fimSolto); out.rg=r.rg; out.faltam=r.faltam; out.fora=r.fora; out.cabem=total-r.faltam;
      out.antes=out.fim?_difDias(out.fim,o.prova):null;
      if(r.faltam){
        for(let m=n+1;m<=12;m++) if(!roda(o.prova,m).faltam){ out.horasQueCobrem=m*MIN_POR_TOPICO_H; break; }
      }
    }
    return out;
  } finally { Object.assign(STATE,guarda); planoMudou(); }
}
/* Matérias por acerto nas questões, da mais forte para a mais fraca. Só entra
   quem tem resposta suficiente para a média dizer alguma coisa. */
function materiasMaisFortes(){
  const ac=calcAcertoPorTopico(), m={};
  Object.keys(ac).forEach(function(k){ const a=ac[k], x=m[a.mat]||(m[a.mat]={n:0,ok:0}); x.n+=a.respondidas; x.ok+=a.certas; });
  return Object.keys(m).filter(function(k){ return m[k].n>=5; }).sort(function(a,b){ return m[b].ok/m[b].n-m[a].ok/m[a].n; });
}

/* ── Quem já usava o app ──
   Congela o passado do jeito que ele aconteceu e passa o resto para a fila.
   Precisa ler tudo com as regras antigas ANTES de ligar o plano vivo. */
function migrarParaVivo(){
  if(!STATE.inicio||STATE.plano==="vivo") return false;
  const h=fmt(new Date()), ini=STATE.inicio, D=STATE.dias||(STATE.dias={});
  if(ini>h&&!Object.keys(D).length){ STATE.plano="vivo"; STATE.agenda={}; planoMudou(); return true; }
  const rec=function(k){ return getTopicosDoDia(k).map(function(t){ return {mat:t.mat,top:t.top,peso:t.peso}; }); };
  const lido={}, base={}; Object.keys(D).forEach(function(k){ lido[k]=rec(k); base[k]=getTopicosDiaBase(k).length; });
  const tipos={}, fimPassado=STATE.prova&&STATE.prova<h?STATE.prova:h;
  for(let k=ini;k<=fimPassado;k=_somaDias(k,1)) tipos[k]={t:tipoDoDia(k),p:getCicloPos(k)};
  const A={}, futuros=[]; let c=0, temCiclo=false, revs=[];
  STATE.agenda=A;                                    // _lerTopicos olha a agenda primeiro: aqui ela precisa estar vazia
  const limpa=function(d){ ["transferido","recuperado","skipped"].forEach(function(x){ delete d[x]; }); };
  Object.keys(D).sort().forEach(function(k){
    const d=D[k]||{};
    /* Nota solta num dia que ganhou tópico de recuperação vale só para os
       tópicos do plano, nunca para o extra. */
    if(d.percepcao&&k!==ini&&!Object.keys(d.percepcoes||{}).length&&!Object.keys(d.estrelasList||{}).length&&base[k]<lido[k].length){
      d.estrelasList={}; for(let i=0;i<base[k];i++) d.estrelasList[i]=d.estrelas||_estrelasDe(d.percepcao);
    }
    if(lido[k].length) d.topicosFix=lido[k];
    if(k>h){
      _lerTopicos(k).forEach(function(t){ if(t.n||t.lido) futuros.push(t); });
      if(d.simuladoFeito&&!(D[h]||{}).simuladoFeito) futuros.sim=d;
      delete D[k];
    }
  });
  Object.keys(tipos).sort().forEach(function(k){
    if(k===h) return;
    const x=tipos[k], d=D[k], l=d?_lerTopicos(k).filter(function(t){ return t.feito; }):[];
    if(d) limpa(d);
    if(k===ini&&x.t!=="descanso") A[k]={t:"coach",p:0,c:c};
    else if(l.length){ A[k]={t:"conteudo",p:x.p>=0&&x.p<5?x.p:4,c:c};
      if(d.simuladoFeito){ d.miniNum=Math.max(1,Math.round(c/3)); A[k].leg=1; } }
    else if(x.t==="rt"&&d&&d.rtFeito) A[k]={t:"rt",p:5,c:c,n:2};
    else if(x.t==="ex"&&temCiclo){ A[k]={t:"ex",p:6,c:c,n:2,leg:1}; c++; temCiclo=false; revs.push(c); }
    else if(d&&d.simuladoFeito) A[k]={t:"mini",p:7,c:c,n:2,leg:1,m:Math.max(1,Math.round(c/3)),rv:revs.slice(-3)};
    else if(x.t==="rg") A[k]={t:"rg",c:c};
    else if(x.t==="descanso"||x.t==="prova") A[k]={t:x.t,c:c};
    else A[k]={t:"falta",c:c};
    if(d&&!coachDe(k)){ if(l.length){ _gravarTopicos(d,l); temCiclo=true; }
      else if(Array.isArray(d.topicosFix)){ ["topicosFix","estrelasList","percepcoes","lidosList","lido","exercicios"].forEach(function(y){ delete d[y]; }); if(!Object.keys(d).length) delete D[k]; } }
    else if(d) delete d.topicosFix;
  });
  function coachDe(k){ return k===ini; }
  /* Hoje: se o aluno já tinha começado, a lista antiga dele vale até meia-noite. */
  const dh=D[h], comecou=dh&&h>ini&&(_diaFeito(h)||_lerTopicos(h).some(function(t){ return t.n||t.lido; }));
  if(dh) limpa(dh);
  STATE.plano="vivo"; STATE.extrasPorDia={}; STATE.recuperacao=[];
  delete STATE.recuperacaoData; delete STATE.redistribuindo; delete STATE.diasRedistribuir; delete STATE.recoveryShownDate;
  if(comecou&&tipos[h]){
    const st=_estadoAntes(h), t=tipos[h].t;
    if(t==="rt"||t==="ex"||t==="mini") A[h]={t:t,p:t==="rt"?5:t==="ex"?6:7,c:st.c,n:1};
    else if(t==="descanso"||t==="rg") A[h]={t:t,c:st.c};
    else A[h]={t:"conteudo",p:Math.min(4,st.p),c:st.c};
    const l=_lerTopicos(h);
    if(l.length&&A[h].t==="conteudo"){ A[h].tops=l.map(function(x){ return {mat:x.mat,top:x.top,peso:x.peso}; }); _gravarTopicos(dh,l); }
  } else if(dh&&h!==ini){ ["topicosFix","estrelasList","percepcoes","lidosList"].forEach(function(y){ delete dh[y]; }); if(!Object.keys(dh).length) delete D[h]; }
  else if(dh) delete dh.topicosFix;
  planoMudou();
  /* O que estava registrado em dia futuro é estudo adiantado: conta hoje. */
  STATE.lidos=STATE.lidos||{};
  futuros.forEach(function(t){
    if(!t.n){ STATE.lidos[_chaveTop(t)]=1; return; }
    const r=prepararRegistro(t.mat,t.top); if(!r||r.key!==h) return;
    const l=_lerTopicos(h); l[r.ti==null?0:r.ti].n=t.n; l[r.ti==null?0:r.ti].lido=true; _gravarTopicos(D[h],l); planoMudou();
  });
  abrirDia();
  if(futuros.sim){ if(!D[h]) D[h]={}; D[h].simuladoFeito=true; D[h].simuladoScore=futuros.sim.simuladoScore; D[h].miniNum=Math.floor(_estadoAntes(h).c/3)+1; }
  STATE.avisoPlano={k:h,tipo:"novo"};
  planoMudou();
  return true;
}
/* Prova vencida: os dias entre ela e o novo plano não são falta de ninguém. */
function comecarNovoCiclo(){
  if(!_vivo()||!STATE.prova) return;
  const h=fmt(new Date()), A=STATE.agenda, c=_estadoAntes(h).c;
  for(let k=_somaDias(STATE.prova,1);k<h;k=_somaDias(k,1)) if(!A[k]) A[k]={t:"descanso",c:c};
  planoMudou();
}
/* Porta única: liga o plano vivo em quem ainda não tem e vira o dia. */
function garantirPlanoVivo(){
  if(!STATE.inicio) return false;
  const m=migrarParaVivo(), v=abrirDia();
  /* Data prevista que ficou curta (rotina mudada em outro aparelho, por
     exemplo) se corrige sozinha: previsão não deixa tópico de fora. */
  if(_vivo()&&STATE.provaAuto&&_mapaVivo().faltam){ _atualizarPrevisao(); return true; }
  return v||m;
}

/* ── Export para Node (testes). No navegador, as funções já são globais. ── */
if(typeof module!=="undefined"&&module.exports){
  module.exports={calcCoberturaEdital,calcAntecipacao,calcPrazoConteudo,getLimiteConteudo,MIN_POR_TOPICO_H,
    fmt,parseDate,isDiaLivre,isDiaEstudo,getCicloPos,getNumRevisao,
    getMaterias,getTopicos,getTopicoDiaByKey,getTopicosDiaBase,getTopicosDoDia,
    getSequenciaTopicos,ORDEM_RECOMENDADA,
    getExtrasDoDia,getPrevNonFreeDay,isSimuladoDay,calcRevisoes,calcExpectedPerSubject,getTopicosFracos,buildAgendaSemanaICS,isProvaDay,isRevisaoGeralDay,isRetaFinalDay,
    _densityFor,aggregateEstrelas,calcStreaks,calcHeatmapConsistencia,calcRitmoSemanal,calcMarcos,MARCOS_SEQUENCIA,calcRumo,RUMO_TAGS,calcMesConsistencia,calcMedalhas,
    calcDominio,DOMINIO_MIN_AMOSTRA,calcAcertoPorTopico,ACERTO_MIN_AMOSTRA,
    getAulas,getAulaLink,getProvedores,getProvedor,contarTopicosComAula,_normTexto,
    getQuestoes,temQuestoes,contarQuestoes,listarQuestoes,statusQuestao,registrarResposta,podarHistoricoExercicios,PODA_JANELA_DIAS,apagarHistoricoExercicios,calcExercicios,
    indexarAgendaTopicos,
    congelarTopicosDia,registrarEstudoEmDiaLivre,topicoExercitado,marcarDiaAutomatico,registrarLeituraTopico,reavaliarDiasAutomaticos,
    getConteudo,temConteudo,contarTopicosComConteudo,
    planejarDias,diaRevisaoGeral,previsaoProva,planoMudou,tipoDoDia,resumoDoPlano,abrirDia,replanejar,comecarHoje,prepararRegistro,planoDiaLimpo,
    ciclosDoPlano,minisDoPlano,diaDoRegistro,simularPlano,primeiroDiaDeEstudo,migrarParaVivo,garantirPlanoVivo,comecarNovoCiclo,
    materiasMaisFortes,topicosEstudados,filaDeTopicos};
}
