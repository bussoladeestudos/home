/* ════════════════════════════════════════════════════════════════
   BÚSSOLA DE ESTUDOS — UI (renderização e interação)
   Toda a camada visual: renders, navegação, modais, onboarding.
   Interação via EVENT DELEGATION: elementos declaram data-action
   (e data-* com os argumentos); o dispatcher abaixo resolve no
   registro ACTIONS. Nenhum handler inline no HTML.
   Segurança: esc() escapa dados vindos de backup/localStorage (B10).
   ════════════════════════════════════════════════════════════════ */

/* ── Escape de HTML (B10) ── */
function esc(s){ return String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }

/* ── SUPORTE / FALE CONOSCO (MVP: link externo, sem backend) ──────────────
   >>> COLE AQUI o seu link de suporte (WhatsApp, formulário ou e-mail).
       WhatsApp:  https://wa.me/55DDDNUMERO   (ex.: https://wa.me/5561996278462)
       Formulário: cole a URL do Google Forms
       E-mail:     "mailto:seuemail@dominio.com?subject=Suporte%20Bussola"
   Enquanto ficar vazio, o clique só mostra um aviso (não abre aba quebrada). */
const SUPORTE_URL = "mailto:suporte@bussoladeestudos.com.br?subject=Suporte%20B%C3%BAssola%20de%20Estudos";   // <-- link do Fale Conosco

/* ── COACH COM IA (redação) ──
   URL do Cloudflare Worker que redige a Palavra do Coach (cloud/coach-ia-worker.js).
   Vazio = desativado (Coach usa só o motor de regras, como sempre).
   A chave da IA vive NO WORKER — nunca neste repositório (regra do handoff).
   Cache: 1 chamada por aluno/dia, guardada em STATE.coachIA {texto,data}. */
const COACH_IA_URL = "https://coach-bussola.adriano-m-goulart.workers.dev";
function abrirSuporte(){
  if(!SUPORTE_URL){ showToast("💬 Canal de suporte em configuração. Volte em breve!"); return; }
  if(SUPORTE_URL.indexOf("mailto:")===0) window.location.href=SUPORTE_URL;  // e-mail: abre o app de e-mail, sem perder o painel
  else window.open(SUPORTE_URL, "_blank", "noopener");                      // link web (WhatsApp/formulário): nova aba
  closeSidebarMobile();
}

/* ── Registro central de ações (data-action → função) ── */
const ACTIONS={
  mixGeralIniciar:()=>mixGeralIniciar(),
  mixRetomar:d=>mixRetomar(d.modo),
  mixResponder:d=>mixResponder(d.token,d.op),
  mixCasoEscolher:d=>mixCasoEscolher(d.token,d.no,d.op),
  mixCasoConfirmar:d=>mixCasoConfirmar(d.token,d.no),
  mixNavegar:d=>mixNavegar(+d.i),
  mixEntregar:()=>mixEntregar(),
  mixVoltar:()=>mixVoltar(),
  provaIniciar:()=>provaIniciar(),
  provaRetomar:()=>provaRetomar(),
  provaResponder:d=>provaResponder(d.id,d.op),
  provaNavegar:d=>provaNavegar(+d.i),
  provaEntregar:()=>provaEntregar(),
  provaVoltar:()=>{_provaAberta=false;renderSimuladoPage();},
  // navegação e layout
  navTo:d=>navTo(d.page),
  abrirDe:d=>abrirDe(d.page),
  voltarDaPagina:()=>voltarDaPagina(),
  irParaHojeCronograma:()=>irParaHojeCronograma(),
  irParaExercicios:d=>{navTo("revisoes");scrollToExercicio(+d.num);},
  irParaSimulados:d=>irParaSimulados(d.key),
  setCronView:d=>setCronView(d.view),
  navegarSemana:d=>navegarSemana(+d.dir),
  navegarMes:d=>navegarMes(+d.dir),
  toggleSidebar:()=>toggleSidebar(),
  toggleDashView:()=>toggleDashView(),
  toggleRail:()=>toggleRail(),
  irEtapa:d=>irEtapaSetup(+d.etapa),
  etapaProxima:()=>etapaSetup(+1),
  etapaAnterior:()=>etapaSetup(-1),
  toggleGerenciar:()=>toggleGerenciar(),
  toggleInfo511:()=>toggleInfo511(),
  // autenticação
  fazerLogin:()=>fazerLogin(),
  fazerLogout:()=>fazerLogout(),
  esqueceuSenha:()=>esqueceuSenha(),
  // setup / modais
  openSetupModal:()=>openSetupModal(),
  fecharModal:()=>fecharModal(),
  toggleConcursoDropdown:()=>toggleConcursoDropdown(),
  selecionarEdital:d=>selecionarEdital(d.key),
  toggleDow:d=>toggleDow(+d.i),
  avisoConfianca:d=>avisoConfianca(d.mat,d.top),
  confirmarTrocaCurso:()=>confirmarTrocaCurso(),
  cancelarTrocaCurso:()=>cancelarTrocaCurso(),
  treinarErradas:d=>treinarErradas(d.mat,d.top),
  exSetPeriodo:d=>exSetPeriodo(d.p),
  limparFilaRecuperacao:()=>limparFilaRecuperacao(),
  iniciarBussola:()=>iniciarBússola(),
  marcarTreinoFeito:d=>marcarTreinoFeito(d.key),
  confirmarReinicio:()=>confirmarReinicio(),
  reiniciarCompleto:()=>reiniciarCompleto(),
  cancelarReinicio:()=>cancelarReinicio(),
  // onboarding / tour
  iniciarConfiguracao:()=>iniciarConfiguracao(),
  endTour:()=>endTour(true),
  tourPrev:()=>tourPrev(),
  tourNext:()=>tourNext(),
  // recuperação
  escolherHoras:d=>escolherHoras(+d.h),
  setupSaida:d=>setupSaida(d.tipo),
  planoSaida:d=>planoSaida(d.tipo),
  cicloResultado:d=>cicloResultado(d.r),
  abrirConfiguracao:()=>openSetupModal(),
  // dia a dia / cronograma
  toggleDia:d=>toggleDia(d.key),
  toggleCheck:d=>toggleCheck(d.key,d.campo),
  setStar:d=>setStar(d.key,+d.n),
  setStarTopico:d=>setStarTopico(d.key,+d.ti,+d.n),
  setStarHoje:d=>setStarHoje(+d.n,d.key),
  setStarHojeTopico:d=>setStarHojeTopico(d.key,+d.ti,+d.n),
  setSabStar:d=>setSabStar(d.key,+d.n,d.source,d.ti,d.sab),
  toggleSabMais:d=>toggleSabMais(d.key),
  popupSegundaAgenda:()=>popupSegundaAgenda(),
  fecharPopupSegunda:()=>fecharPopupSegunda(),
  irParaDia:d=>scrollAteCard(d.key),
  instalarPwa:()=>instalarPwa(),
  adiarPwa:()=>adiarPwa(),
  menuInstalarApp:()=>menuInstalarApp(),
  toggleMapaTudo:()=>toggleMapaTudo(),
  verMedalha:d=>verMedalha(d.id),
  fecharMedalhaPopup:()=>fecharMedalhaPopup(),
  navegarMesHabito:d=>navegarMesHabito(+d.dir),
  limparDia:(d,el,e)=>{e.stopPropagation();limparDia(d.key);},
  marcarDia1Concluido:d=>marcarDia1Concluido(d.key),
  calCellClick:d=>calCellClick(d.key),
  // revisões / simulados
  toggleRevCiclo:d=>toggleRevCiclo(+d.num),
  toggleExRevisao:d=>toggleExRevisao(d.key),
  toggleStatusCard:d=>toggleStatusCard(d.id),
  filtrarRevMat:d=>filtrarRevMat(d.mat),
  marcarRevisada:d=>marcarRevisada(d.key,d.tipo),
  abrirSimulado:d=>abrirSimulado(d.key),
  exportarAgendaIcs:()=>{
    const {ics}=buildAgendaSemanaICS(fmt(_agendaSegundaAtual()),STATE.agendaHora||"19:00");
    const blob=new Blob([ics],{type:"text/calendar;charset=utf-8"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download="bussola-semana.ics";
    document.body.appendChild(a); a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000);
    showToast("📅 Arquivo da semana baixado! Toque nele para adicionar ao seu calendário.");
  },
  abrirRevisaoGeral:d=>abrirRevisaoGeral(d.key),
  confirmarRevisaoGeral:()=>confirmarRevisaoGeral(),
  fecharRgModal:()=>fecharRgModal(),
  // Fale Conosco (link externo)
  abrirSuporte:()=>abrirSuporte(),
  // Conteúdo de estudo do tópico
  abrirConteudo:d=>abrirConteudo(d.mat,d.top),
  voltarDoConteudo:()=>navTo(_conteudoVoltarPara||"cronograma"),
  contSetStar:d=>contSetStar(+d.n),
  contPraticar:()=>contPraticar(),
  contProximo:()=>contProximo(),
  contIr:d=>contIr(d.alvo),
  hojePraticar:()=>hojePraticar(),
  limparBuscaConteudo:()=>limparBuscaConteudo(),
  toggleMateria:d=>toggleMateria(d.i),
  toggleTodasMaterias:()=>toggleTodasMaterias(),
  fecharDicaConteudo:()=>fecharDicaConteudo(),
  // Menu de exercícios
  exToggleNivel:d=>exToggleNivel(d.nivel),
  exToggleTopico:d=>exToggleTopico(d.i),
  exMarcarVisiveis:()=>exMarcarVisiveis(),
  exLimparTopicos:()=>exLimparTopicos(),
  exToggleErradas:()=>exToggleErradas(),
  exToggleNovas:()=>exToggleNovas(),
  exLimparFiltro:()=>exLimparFiltro(),
  exComecar:()=>exComecar(),
  revIniciarQuestoes:d=>revIniciarQuestoes(Number(d.num)),
  miniIniciarQuestoes:d=>miniIniciarQuestoes(d.key),
  rgIniciarQuestoes:d=>rgIniciarQuestoes(d.key),
  exApagarHistorico:d=>exApagarHistorico(d.periodo),
  exSair:()=>exSair(),
  exSelecionar:d=>exSelecionar(d.op),
  exResponder:d=>exResponder(d.id,d.op),
  exVerComentario:()=>exVerComentario(),
  exProxima:()=>exProxima(),
  exRefazerErradas:()=>exRefazerErradas(),
  exRefazerAtividade:()=>exRefazerAtividade(),
};

/* ── Dispatcher (event delegation) ── */
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-action]");
  if(!el) return;
  window._bussolaUserActed=true; // saves passam a carimbar updatedAt (sync)
  const fn=ACTIONS[el.dataset.action];
  if(fn) fn(el.dataset,el,e);
});
/* Busca do Conteúdo programático: precisa de "input" (a cada tecla),
   e não de "change" (só ao sair do campo). */
document.addEventListener("input",e=>{
  if(!e.target||!e.target.dataset) return;
  if(e.target.dataset.input==="filtrarConteudo") filtrarConteudo(e.target.value);
  else if(e.target.dataset.input==="exQuantidade"){ _exQuantidade=e.target.value; _exAtualizarContagem(); }
  else if(e.target.dataset.input==="exBuscarTopico") exBuscarTopico(e.target.value);
});
document.addEventListener("change",e=>{
  if(!e.target.dataset) return;
  else if(e.target.dataset.change==="salvarCursinho"){
    window._bussolaUserActed=true;
    STATE.cursinho=e.target.value||"";
    save();
    renderCursinhoNota();
    renderCronogramaPage&&renderCronogramaPage();
    renderHoje&&renderHoje();
  }
  else if(e.target.dataset.change==="exMateria"){ window._bussolaUserActed=true; exSetMateria(e.target.value); }
  else if(e.target.dataset.change==="provaManual"){ renderPlanoSetup(); }
  else if(e.target.dataset.change==="agendaHora"){
    window._bussolaUserActed=true;
    STATE.agendaHora=e.target.value||"19:00";
    save();
  }
});
document.addEventListener("input",e=>{
  if(e.target.dataset&&e.target.dataset.input==="salvarNotaSemana"){ window._bussolaUserActed=true; salvarNotaSemana(e.target.value); }
});
document.addEventListener("keydown",e=>{
  const t=e.target;
  if(e.key==="Enter"&&t&&t.dataset&&t.dataset.enter){
    const idx=t.dataset.enter.indexOf(":");
    const kind=t.dataset.enter.slice(0,idx), val=t.dataset.enter.slice(idx+1);
    if(kind==="focus"){ const el2=document.getElementById(val); if(el2) el2.focus(); }
    else if(kind==="action"&&ACTIONS[val]) ACTIONS[val](t.dataset,t,e);
    return;
  }
  // Enter/Espaço aciona data-action em elementos com papel de botão (acessibilidade)
  if((e.key==="Enter"||e.key===" ")&&t&&t.getAttribute&&t.getAttribute("role")==="button"&&t.dataset&&t.dataset.action){
    e.preventDefault();
    const fn=ACTIONS[t.dataset.action];
    if(fn) fn(t.dataset,t,e);
  }
});
/* Hover funcional das estrelas (substitui onmouseover/onmouseout inline) */
document.addEventListener("mouseover",e=>{
  const el=e.target.closest("[data-hover]");
  if(!el) return;
  if(el.dataset.hover==="star") hoverStar(el.dataset.key,+el.dataset.n);
  else if(el.dataset.hover==="starTopico") paintStars(el.dataset.key+"-"+el.dataset.ti,+el.dataset.n);
  else if(el.dataset.hover==="sabstar") hoverSabStar(el.dataset.key,+el.dataset.n,el.dataset.ti);
});
document.addEventListener("mouseout",e=>{
  const el=e.target.closest("[data-hover]");
  if(!el) return;
  if(el.dataset.hover==="star") unhoverStar(el.dataset.key);
  else if(el.dataset.hover==="starTopico") unhoverStarTopico(el.dataset.key,el.dataset.ti);
  else if(el.dataset.hover==="sabstar") unhoverSabStar(el.dataset.key,+el.dataset.cur,el.dataset.source,el.dataset.ti);
});

/* ════════════════════════════════════════════
   EDITAIS — base de dados das certificações (chave por exame)
   ════════════════════════════════════════════
   Para adicionar uma nova certificação, crie uma nova chave no arquivo
   editais.js (fonte única de dados) seguindo o formato:

   chaveUnica: {
     nome:   "Prefeitura de ...",        // exibido no seletor e topbar
     estado: "UF",
     cargos: ["Cargo 1","Cargo 2"],      // opções do select de cargo
     materias: [                          // peso = % de questões na prova
       {nome:"Matéria", peso:20, prog:0, conf:0, cor:"gray"},
     ],                                   // prog/conf/cor são calculados
     topicos: {                           // em runtime; iniciar zerados
       "Matéria": ["Tópico 1","Tópico 2"], // 1 tópico estudado por dia;
     }                                    // toda matéria precisa de entrada
   }

   A soma dos pesos deve dar 100. O cronograma 5+1+1 distribui os
   tópicos automaticamente por peso — nada mais precisa ser alterado.
   ════════════════════════════════════════════ */
/* ── STATE ── */
/* O estado (STATE), persistência e backup vivem em js/state.js;
   as funções de cálculo em js/engine.js — ambos carregados antes deste bloco. */
function nomeDow(d){ return["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"][d]; }

/* ── TOAST ── */
let _toastEl=null,_toastTimer=null;
function showToast(msg){
  if(!_toastEl){
    _toastEl=document.createElement("div");
    _toastEl.className="cronos-toast";
    document.body.appendChild(_toastEl);
  }
  _toastEl.textContent=msg;
  clearTimeout(_toastTimer);
  _toastEl.classList.remove("show");
  void _toastEl.offsetWidth; // reinicia a animação em toasts consecutivos
  _toastEl.classList.add("show");
  _toastTimer=setTimeout(()=>_toastEl.classList.remove("show"),2600);
}

/* ══ CONFIANÇA POR TÓPICO ESTUDADO ════════════════════════════════
   Fonte única de "quanto o aluno sabe deste tópico", para o painel por
   matéria e a confiança média não divergirem nunca.

   SUBSTITUIÇÃO, e não mistura (decisão do dono em 28/11/2026): havendo
   amostra de questões, o acerto medido ENTRA NO LUGAR da estrela. Medido
   ganha de declarado sempre que o medido existe. Misturar os dois numa
   média ponderada esconderia justamente a divergência entre eles, que é
   a informação mais útil que este cruzamento libera e que vira o bloco
   "Você acha que sabe".

   A estrela continua sendo a fonte no dia em que o tópico foi estudado,
   quando ainda não existe questão respondida, e continua sendo o que
   marca o dia como feito. Ela não foi automatizada e não deve ser.

   Devolve um item POR TÓPICO estudado, e não por dia: dia multi-tópico
   tem uma nota por tópico em percepcoes[i]. */
function _confTopicosEstudados(){
  const medidos=(typeof calcAcertoPorTopico==="function")?calcAcertoPorTopico():{};
  const out=[];
  const empurra=(mat,top,nivel)=>{
    if(!nivel||!mat) return;
    const declarado=nivel==="alta"?100:nivel==="media"?67:33;
    const m=medidos[mat+"||"+top];
    const temMedida=!!(m&&m.medido);
    out.push({mat,top,declarado,
      medido:temMedida?m.pct:null,
      amostra:m?m.respondidas:0,
      valor:temMedida?m.pct:declarado});
  };
  Object.entries(STATE.dias).forEach(([key,v])=>{
    if(v.percepcoes&&Object.keys(v.percepcoes).length>0){
      getTopicosDoDia(key).forEach((t,ti)=>empurra(t.mat,t.top,v.percepcoes[ti]));
      return;
    }
    if(!v.percepcao) return;
    const td=getTopicoDiaByKey(key);
    if(td) empurra(td.mat,td.top,v.percepcao);
  });
  return out;
}

/* ══ RÉGUA DO ALERTA ═══════════════════════════════════════════════
   Revisada pelo dono em 28/11/2026, depois de ver a primeira versão.
   Duas condições, e as duas restringem:

   1. SÓ COM NOTA MÁXIMA. Quem se deu 3 ou 4 estrelas já está dizendo
      que tem dúvida, então o aviso não acrescenta nada: ele estaria
      repetindo em laranja o que o aluno acabou de admitir. O alerta só
      faz sentido contra quem afirmou que domina.
   2. MARGEM DE 70%. O alerta aparece com acerto ABAIXO de 70%; 70
      cravado passa. Acertar 70% ou mais tendo se dado 5 estrelas é
      coerência, não ilusão.
   3. PELO MENOS DOIS ERROS. Um erro isolado nunca acusa ninguém. Sem
      isto, com a amostra mínima em uma questão, errar a única que
      respondeu levava o tópico a 0% e disparava o alerta na hora. A
      condição ataca a causa, que é amostra minúscula, em vez do
      sintoma, que seria ficar mexendo no número da margem.

   A régua anterior era de 30 pontos de distância em qualquer nível, e
   acusava também quem tinha se declarado médio. */
const ALERTA_ACERTO_OK=70;
const ALERTA_MIN_ERROS=2;

/* O mapa de acerto é varrido do banco inteiro, então não pode ser
   recalculado por tópico dentro da grade da semana: seriam até 21 varreduras
   por render. A assinatura soma as tentativas, e não só a quantidade de
   questões distintas, senão refazer uma questão não invalidaria o cache. */
let _acertoMemo=null,_acertoSig=null;
function acertoTopicos(){
  const q=STATE.questoes||{};
  let tentativas=0;
  for(const k in q) tentativas+=(q[k].n||0);
  const sig=(STATE.prefeitura||"")+"|"+tentativas;
  if(sig!==_acertoSig){ _acertoSig=sig; _acertoMemo=calcAcertoPorTopico(); }
  return _acertoMemo;
}

/* ══ SINAIS DE UM TÓPICO NO CARTÃO DO CRONOGRAMA ══════════════════
   Dois sinais, com réguas diferentes de propósito:

   FEITO (o tique, só no verde): o aluno se deu NOTA MÁXIMA e respondeu ao
   menos uma questão daquele tópico. É o único estado que significa "fechei
   este tópico". Uma questão basta porque aqui a pergunta é "você fez as
   duas coisas?", e não "quanto você sabe?". Quem deu 3 ou 4 estrelas tem a
   letra âmbar e não ganha tique: ele mesmo disse que não fechou.

   ALERTA (o "!"): só para quem se deu 5 estrelas E acerta ALERTA_ACERTO_OK
   por cento ou menos. Exige ACERTO_MIN_AMOSTRA questões distintas, porque
   este sinal afirma algo sobre o que o aluno sabe e não pode sair de uma
   resposta só. Ver o comentário da régua, acima.

   Decisão do dono em 28/11/2026: isto substituiu o bloco "Você acha que
   sabe" no dashboard. O aviso vale mais onde o aluno decide o que estudar
   do que num painel que ele lê de vez em quando. */
function sinalTopico(mat,top,nivel){
  const m=acertoTopicos()[mat+"||"+top];
  const declarado=nivel==="alta"?100:nivel==="media"?67:nivel==="baixa"?33:0;
  const medido=(m&&m.medido)?m.pct:null;
  return {
    feito:nivel==="alta"&&!!(m&&m.respondidas>0),
    alerta:nivel==="alta"&&medido!==null&&medido<ALERTA_ACERTO_OK
           &&(m?m.erros:0)>=ALERTA_MIN_ERROS,
    estrelas:nivelToStars(nivel||""),
    pct:medido,
    amostra:m?m.respondidas:0,
    erros:m?m.erros:0
  };
}

const TXT_ALERTA_CONF="Atenção! Sua avaliação do conteúdo está acima do seu acerto nas questões.";
/* A linha do tópico no cartão do dia, com os dois sinais. O título do "!"
   atende o mouse no computador; o toque no celular cai no data-action. */
function linhaTopico(classe,mat,top,nivel){
  const s=sinalTopico(mat,top,nivel);
  /* A cor da letra é o nível, e só ela: o cartão não é mais pintado. */
  const cor=nivel==="alta"?" tp-alta":nivel==="media"?" tp-media":nivel==="baixa"?" tp-baixa":"";
  const tique=s.feito?'<span class="tp-tique" aria-hidden="true">✓</span>':"";
  const alerta=s.alerta
    ?`<span class="tp-alerta" role="button" tabindex="0" data-action="avisoConfianca"`
      +` data-mat="${esc(mat)}" data-top="${esc(top)}"`
      +` title="${esc(TXT_ALERTA_CONF)}" aria-label="${esc(TXT_ALERTA_CONF)}">!</span>`
    :"";
  return `<div class="${classe}${cor}">${esc(top)}${tique}${alerta}</div>`;
}
/* O toque no "!" APENAS INFORMA. Ele chegou a levar o aluno direto para
   Exercícios nas erradas daquele tópico, e o dono mandou tirar em
   28/11/2026: um sinal de alerta dentro do cronograma não deve tirar
   ninguém da tela sem pedir. Navegar tem de ser escolha, e para isso existe
   o botão "↻ refazer as erradas", que fica no grupo do Retorno Técnico e diz
   no rótulo para onde leva. O atalho continua no `treinarErradas`, usado só
   por aquele botão. */
function avisoConfianca(mat,top){
  const s=sinalTopico(mat,top,null);
  let detalhe="";
  if(s.pct!==null) detalhe=` (${s.pct}% de acerto em ${s.amostra} quest${s.amostra>1?"ões":"ão"})`;
  showToast(TXT_ALERTA_CONF+detalhe);
}

/* Abre Exercícios já filtrado no tópico, só com as que o aluno errou. */
function treinarErradas(mat,top){
  if(!mat||!top) return;
  _exFiltro.materia=mat;
  _exFiltro.topicos=[{mat:mat,top:top}];
  _exFiltro.niveis=[];
  _exFiltro.soErradas=true;
  _exFiltro.soNaoRespondidas=false;
  _exChegadaPorAtalho(top);
}
function calcMateriasStats(){
  const materias = getMaterias();
  const topicos  = getTopicos();
  // Agrupa entradas do STATE.dias por matéria
  const byMat = {};
  materias.forEach(m => { byMat[m.nome] = { confs:[], totalTopicos:(topicos[m.nome]||[]).length }; });
  /* O valor de cada tópico sai do _confTopicosEstudados: acerto medido
     quando há amostra, estrela quando não há. Ver o comentário de lá. */
  _confTopicosEstudados().forEach(e => { if(byMat[e.mat]) byMat[e.mat].confs.push(e.valor); });
  return materias.map(m => {
    const s = byMat[m.nome]||{confs:[],totalTopicos:1};
    const totalTop = Math.max(1, s.totalTopicos);
    // Se há dados reais, usa-os; senão, mantém os valores demo do EDITAIS
    if(s.confs.length===0) return {...m, prog:0, conf:0, cor:'gray',
      avaliados:0, totalTop, dominio:0, confParcial:false};
    const conf = Math.round(s.confs.reduce((a,b)=>a+b,0)/s.confs.length);
    const prog = Math.min(100,Math.round((s.confs.length/totalTop)*100));
    const cor  = conf>=70?"green":conf>=50?"yellow":"red";
    // Domínio = confiança PESADA pela cobertura da matéria (ver engine.calcDominio).
    // Evita o paradoxo "100% de confiança sobre 2 de 8 tópicos".
    const d = calcDominio(conf, prog);
    return {...m, prog, conf, cor,
      avaliados:s.confs.length, totalTop, dominio:d.dominio, confParcial:d.confParcial};
  });
}

/* ── CÁLCULOS DINÂMICOS ── */
/* Dia que entra na conta de aderência. No plano vivo vale o que o dia era
   quando foi vivido, para mudar a rotina hoje não criar falta no passado. */
function _diaCobrado(d,dow){
  const k=fmt(d);
  return (_vivo()?_diaPrevisto(k)&&k!==STATE.prova:isDiaEstudo(dow))&&!retornoTecnicoSemPendencia(k);
}
function calcProgresso(){
  if(!STATE.inicio||!STATE.prova) return 0;
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  const pro=parseDate(STATE.prova);  pro.setHours(0,0,0,0);
  const hoje=new Date(); hoje.setHours(0,0,0,0);

  // Conta TODOS os dias com percepcao a partir do inicio
  let done=0;
  Object.entries(STATE.dias).forEach(([k,v])=>{
    if(!v.percepcao) return;
    const d=parseDate(k); d.setHours(0,0,0,0);
    if(d>=ini) done++;
  });

  // Total esperado: dias úteis (seg-sex) de inicio até hoje
  const fimRef=hoje<=pro?hoje:pro;
  let total=0;
  for(let d=new Date(ini);d<=fimRef;d.setDate(d.getDate()+1)){
    const dow=d.getDay();
    if(_diaCobrado(d,dow)) total++;
  }

  const base=Math.max(total, done, 1);
  return Math.min(100, Math.round((done/base)*100));
}
function calcProgressoDetalhado(){
  if(!STATE.inicio||!STATE.prova) return {pct:0, done:0, total:0};
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  const pro=parseDate(STATE.prova);  pro.setHours(0,0,0,0);
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  let done=0;
  Object.entries(STATE.dias).forEach(([k,v])=>{
    if(!v.percepcao) return;
    const d=parseDate(k); d.setHours(0,0,0,0);
    if(d>=ini) done++;
  });
  const fimRef=hoje<=pro?hoje:pro;
  let total=0;
  for(let d=new Date(ini);d<=fimRef;d.setDate(d.getDate()+1)){
    const dow=d.getDay();
    if(_diaCobrado(d,dow)) total++;
  }
  // total previsto até a prova
  let totalProva=0;
  for(let d=new Date(ini);d<=pro;d.setDate(d.getDate()+1)){
    const dow=d.getDay();
    if(_diaCobrado(d,dow)) totalProva++;
  }
  const base=Math.max(total,done,1);
  return {pct:Math.min(100,Math.round((done/base)*100)), done, total:Math.max(total,done), totalProva};
}

function calcCobertura(){
  // Cobertura real de conteúdo: tópicos únicos estudados / total de tópicos do edital
  if(!STATE.inicio) return {pct:0, cobertos:0, total:0};
  const topicos=getTopicos();
  const materias=getMaterias();
  let totalTopicos=0;
  materias.forEach(m=>totalTopicos+=(topicos[m.nome]||[]).length);
  if(totalTopicos===0) return {pct:0, cobertos:0, total:0};
  const cobertos=new Set();
  Object.entries(STATE.dias).forEach(([k,v])=>{
    /* Conta por tópico. Esperar o dia inteiro fechar escondia o que o aluno já
       tinha concluído hoje. */
    const porTopico=v.percepcoes&&Object.keys(v.percepcoes).length>0;
    if(!v.percepcao&&!porTopico) return;
    getTopicosDiaBase(k).forEach((td,i)=>{ if(td&&td.mat&&td.top&&(!porTopico||v.percepcoes[i])) cobertos.add(td.mat+'|'+td.top); });
  });
  const pct=Math.min(100,Math.round((cobertos.size/totalTopicos)*100));
  return {pct, cobertos:cobertos.size, total:totalTopicos};
}
/* Mesma fonte do painel por matéria, para os dois números não brigarem.
   Mudou de média POR DIA para média POR TÓPICO em 28/11/2026: dia
   multi-tópico contava uma nota só e pesava igual a um dia de um tópico. */
function calcConfiancaMedia(){
  const l=_confTopicosEstudados();
  if(!l.length) return null;
  return Math.round(l.reduce((a,e)=>a+e.valor,0)/l.length);
}


function calcDiasConcluidos(){
  return Object.values(STATE.dias).filter(d=>d.percepcao).length;
}

/* Um contador só. Este olhava apenas a nota do dia, então Retorno Técnico,
   exercícios e simulado zeravam a sequência na tela Hoje e na lateral, enquanto
   o Dashboard, que usa o motor, seguia contando. */
function calcStreak(){ return calcStreaks().atual; }

function calcRitmo(){
  const prog=calcProgresso();
  if(!STATE.inicio||!STATE.prova) return{label:"⏳ Configure a certificação",emoji:"⏳",curto:"Configure a certificação"};
  /* No plano vivo o ritmo é uma pergunta só: no passo da rotina atual, o
     conteúdo termina antes da prova? Dia perdido já foi absorvido. */
  if(_vivo()){
    const v=resumoDoPlano();
    if(v.faltam) return{label:"🔴 Prazo curto",emoji:"🔴",curto:"Prazo curto para o edital"};
    if(v.auto||v.antes==null||v.antes>=14) return{label:"🟢 Ritmo Confortável",emoji:"🟢",curto:"No ritmo para aprovação"};
    return{label:"🟡 Ritmo Moderado",emoji:"🟡",curto:"Ritmo moderado"};
  }
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  const pro=parseDate(STATE.prova);  pro.setHours(0,0,0,0);
  const total=Math.max(1,Math.round((pro-ini)/86400000));
  const pass=Math.max(0,Math.round((hoje-ini)/86400000));
  const pT=pass/total, pC=prog/100;
  if(pC>=pT+.07) return{label:"🟢 Ritmo Confortável",emoji:"🟢",curto:"No ritmo para aprovação"};
  if(pC>=pT-.05) return{label:"🟡 Ritmo Moderado",emoji:"🟡",curto:"Ritmo moderado"};
  return{label:"🔴 Atraso — acelere!",emoji:"🔴",curto:"Atraso — acelere!"};
}

function calcDiasRestantes(){
  if(!STATE.prova) return null;
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const prova=parseDate(STATE.prova); prova.setHours(0,0,0,0);
  return Math.max(0,Math.round((prova-hoje)/86400000));
}

function calcProjecao(){
  // Quantos dias antes da prova o aluno terminará se mantiver o ritmo
  if(_vivo()){ const v=resumoDoPlano(); return v.faltam?-v.faltam:v.antes; }
  const prog=calcProgresso();
  if(!prog||!STATE.inicio||!STATE.prova) return null;
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const ini=parseDate(STATE.inicio); ini.setHours(0,0,0,0);
  const pro=parseDate(STATE.prova); pro.setHours(0,0,0,0);
  const diasPassados=Math.max(1,Math.round((hoje-ini)/86400000));
  const diasTotal=Math.round((pro-ini)/86400000);
  if(diasPassados<=0) return null;
  const ritmoPorDia=prog/diasPassados;
  if(ritmoPorDia<=0) return null;
  const diasNecessarios=Math.ceil(100/ritmoPorDia);
  const folga=diasTotal-diasNecessarios;
  return folga;
}

function isRetaFinal(){
  if(!STATE.inicio||!STATE.prova) return {active:false, diasRestantes:null};
  const dias=calcDiasRestantes();
  if(dias===null||dias<0) return {active:false, diasRestantes:dias};
  const cob=calcCobertura();
  const active=(dias<=21||cob.pct>=90)&&dias>=0;
  return {active, diasRestantes:dias, cobertura:cob.pct};
}

function renderRetaFinal(){
  const el=document.getElementById("retaFinalBanner");
  if(!el) return;
  const rf=isRetaFinal();
  /* calcDiasRestantes para em zero: sem isto, a semana seguinte dizia "A prova e hoje". */
  if(!rf.active||_dashSemRegistro()||STATE.prova<fmt(new Date())){ el.style.display="none"; return; }
  el.style.display="block";
  /* Na vespera e no dia, "faca um simulado" ao lado de "nao estude" se
     contradiz. Sobra uma orientacao so. */
  if(rf.diasRestantes<=1){
    el.innerHTML=`<section class="ds-card ds-reta"><div class="ds-head"><h2>${rf.diasRestantes?"A prova é amanhã":"A prova é hoje"}</h2></div>
      <p class="ds-nota" style="margin-bottom:0">${rf.diasRestantes?"Não estude hoje. Separe o documento, confira o horário e o local, e durma cedo.":"Leve o documento e chegue com antecedência. Boa prova."}</p></section>`;
    return;
  }
  const fracas=calcMateriasStats().filter(m=>m.prog>0&&m.dominio<70).sort((a,b)=>a.dominio-b.dominio).slice(0,3);
  const dias=rf.diasRestantes, lista=xs=>`<ul>${xs.map(x=>`<li>${x}</li>`).join("")}</ul>`;
  const nSim=Math.min(dias-1,5), simular=[`Faça ${nSim} ${nSim===1?"simulado":"simulados"} com o tempo da prova`];
  simular.push("Corrija cada erro na hora");
  const descansar=["Na véspera, não estude"];
  if(dias>3) descansar.push("Durma bem nas 3 noites antes da prova");
  el.innerHTML=`<section class="ds-card ds-reta">
    <div class="ds-head"><h2>Reta final</h2></div>
    <p class="ds-nota">${rf.cobertura>=90?`Você já estudou ${rf.cobertura}% do edital. Agora é revisar e simular.`:"Priorize revisões e simulados daqui até a prova."}</p>
    <div class="ds-reta-cols">
      <div><h3>Reforçar</h3>${fracas.length?lista(fracas.map(m=>`${esc(m.nome)}, ${m.dominio}% de domínio`)):lista(["Nenhuma matéria estudada está fraca"])}</div>
      <div><h3>Simular</h3>${lista(simular)}</div>
      <div><h3>Descansar</h3>${lista(descansar)}</div>
    </div></section>`;
}

/* ── INIT ── */
window.addEventListener("DOMContentLoaded",async ()=>{
  if(!Object.keys(EDITAIS).length){
    document.getElementById("tbCargo").textContent="Erro ao carregar certificações";
    alert("\u26A0\uFE0F N\u00e3o foi poss\u00edvel carregar a lista de certificações (editais.js n\u00e3o encontrado ao lado do index.html). Recarregue a p\u00e1gina.");
    return;
  }
  if(!EDITAIS[_prefSelecionada]) _prefSelecionada=Object.keys(EDITAIS)[0];
  renderPrefButtons();
  load();
  _dowSelected=[...(STATE.diasLivres||[])];
  renderRotinaSetup();
  // Se a prefeitura salva não existe mais no EDITAIS, reseta para campinas
  if(!EDITAIS[STATE.prefeitura]) STATE.prefeitura=Object.keys(EDITAIS)[0];
  if(STATE.inicio){
    /* Uma vez por conta: os dias que já têm registro guardam os tópicos que
       estavam valendo quando foram estudados. Protege o histórico de
       qualquer mudança futura na lista do edital. */
    if(!STATE.topicosCongelados){
      try{
        Object.keys(STATE.dias||{}).forEach(k=>congelarTopicosDoDia(k));
        STATE.topicosCongelados=1; save();
      }catch(e){}
    }
    document.getElementById("setupModal").classList.remove("open");
    renderTudo();
    /* Abre na sessao do dia, nao no painel de metricas (27/12/2026). O
       Dashboard era a tela de abertura e, para compensar, o botao Hoje
       piscava 1,2s depois. Com a abertura certa a piscada saiu junto. */
    navTo("hoje");
    selecionarPref(STATE.prefeitura, false);
    // Usuário já configurado, mas que ainda não viu o tour (ex.: novidade): roda uma vez
    if(!onboardDone()) setTimeout(()=>startTour(), 1600);
  } else {
    navTo("hoje");
    selecionarPref(Object.keys(EDITAIS)[0], false);
    // Primeiro acesso: mostra boas-vindas; depois disso, o setup.
    /* Abrir pelo openSetupModal, e não pela classe: o modal precisa ser
       populado a partir do STATE. Abrindo só pela classe, o select de horas
       ficava no primeiro item, 1h, em vez do padrão de 3h, e as etapas não
       eram inicializadas. */
    if(!onboardDone()) showWelcome();
    else openSetupModal();
  }
  setTopbarDate();
  // Fechar modal Revisão Geral com Escape
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){
      const rg=document.getElementById("rgModal");
      if(rg&&!rg.classList.contains("hidden")) fecharRgModal();
    }
  });
});


/* ── SELEÇÃO EM DOIS NÍVEIS: grupo → cargo/vaga ── */
function getGrupos(){
  const grupos={};
  for(const [key,ed] of Object.entries(EDITAIS)){
    const g=ed.grupo||ed.estado||"Outros";
    if(!grupos[g]) grupos[g]=[];
    grupos[g].push({key,ed});
  }
  return grupos;
}

let _grupoSelecionado=null;
let _prefSelecionada=Object.keys(EDITAIS||{})[0]||"cpaAnbima";

/* A lista mostra os EXAMES, e não os grupos. Antes eram dois campos em
   sequência, "Certificação: Certificações" e depois "Exame: CPA Anbima",
   o que fazia o aluno escolher duas vezes a mesma coisa e lia como
   repetição. Agora a escolha é uma só; o grupo virou cabeçalho da lista,
   que é o papel que ele realmente tem. O select #inputCargo continua no
   DOM, escondido, porque iniciarBússola e o resto do app leem o edital
   dali. */
function renderPrefButtons(){
  const grid=document.getElementById("prefGrid");
  const grupos=getGrupos();
  grid.innerHTML=Object.entries(grupos).map(([g,items])=>
    `<div class="pref-grupo">${esc(g)}</div>`+
    items.map(({key,ed})=>{
      const nome=(ed.cargos&&ed.cargos[0])?ed.cargos[0]:ed.nome;
      return `<button class="pref-btn${_prefSelecionada===key?" selected":""}" id="edital-btn-${CSS.escape(key)}" data-action="selecionarEdital" data-key="${esc(key)}" role="option" aria-selected="${_prefSelecionada===key}" type="button"><span class="pref-btn-name">${esc(nome)}</span></button>`;
    }).join("")
  ).join("");
}
function selecionarEdital(key){
  selecionarPref(key,true);
  closeConcursoDropdown();
}

function _setupCargoOnChange(){
  const cargoSel=document.getElementById("inputCargo");
  cargoSel.onchange=function(){
    _prefSelecionada=this.value;
    const ed=EDITAIS[_prefSelecionada];
    const isCert=!ed||!ed.dataProva;
    document.getElementById("inputProva").value=(ed&&ed.dataProva)||"";
    atualizarModoProva(isCert);
  };
}

function atualizarModoProva(isCert){
  const provaEl=document.getElementById("inputProva");
  const lockSpan=document.getElementById("provaLockSpan");
  // estilo por classe, e não inline: o campo tem paleta própria no modal
  if(isCert){
    provaEl.removeAttribute("readonly");
    provaEl.classList.remove("travado");
    provaEl.title="Defina a data do seu exame";
    if(lockSpan) lockSpan.textContent="se já tiver marcado";
  } else {
    provaEl.setAttribute("readonly","");
    provaEl.classList.add("travado");
    provaEl.title="Data fixada pelo edital";
    if(lockSpan) lockSpan.textContent="fixada pelo edital";
  }
  renderPlanoSetup();
}

/* ── ETAPA 3: O PLANO MONTADO (27/12/2026) ───────────────────────
   A ordem é do dono: primeiro o que vai estudar, depois os dias e o tempo, e
   por último o plano pronto. A data de início saiu do formulário, porque
   plano que começa no passado já nascia atrasado. A data da prova é opcional:
   sem ela o app mostra a partir de quando dá para marcar, e a previsão anda
   junto com o plano.
   Nada é gravado aqui: simularPlano mede com um STATE temporário e desfaz. */
function _provaDoFormulario(){
  return STATE.prova&&!STATE.provaAuto&&STATE.prova>fmt(new Date())?STATE.prova:"";
}
function _editalDoFormulario(){
  const c=document.getElementById("inputCargo");
  return (c&&c.value)||_prefSelecionada;
}
function _simularFormulario(prova){
  const key=_editalDoFormulario();
  if(!key||!EDITAIS[key]||!_horasSel||_dowSelected.length>4) return null;
  return simularPlano({novo:!STATE.inicio||key!==STATE.prefeitura,prefeitura:key,
    diasLivres:[..._dowSelected].sort((a,b)=>a-b),horasDia:_horasSel,prova:prova||null});
}
function _dataPlano(iso){
  const h=fmt(new Date()), n=Math.round((parseDate(iso)-parseDate(h))/86400000), dm=_dm(iso);
  if(n===0) return "hoje, "+dm;
  if(n===1) return "amanhã, "+dm;
  if(n>0&&n<7) return parseDate(iso).toLocaleDateString("pt-BR",{weekday:"short"}).replace(/\.$/,"")+"., "+dm;
  return n>330?dm+"/"+iso.slice(0,4):dm;
}
function renderPlanoSetup(){
  const el=document.getElementById("setupPlano"), campo=document.getElementById("inputProva");
  if(!el||!campo) return;
  const btn=document.getElementById("btnIniciarBússola"), jaTem=!!STATE.inicio&&_editalDoFormulario()===STATE.prefeitura;
  const prova=campo.value, h=fmt(new Date());
  const s=_simularFormulario(prova>h?prova:null);
  if(btn) btn.textContent=jaTem?"Salvar":"Começar";
  if(!s){ el.innerHTML=""; ajustarAlturaSetup(); return; }
  const li=(t,v,c)=>`<li${c?` class="${c}"`:""}><span>${t}</span><b>${v}</b></li>`;
  const cartao=(tit,corpo)=>`<div class="su-plano"><h2>${tit}</h2>${corpo}</div>`;
  if(prova&&prova<=h){
    el.innerHTML=cartao("Essa data já passou",`<p>Escolha uma data de prova depois de hoje, ou deixe em branco se ainda não marcou.</p>`);
  } else if(s.faltam){
    const saidas=[];
    if(s.horasQueCobrem) saidas.push(`<button type="button" class="su-saida" data-action="setupSaida" data-tipo="horas">Estudar ${_rotuloHoras(s.horasQueCobrem)} por dia<span>cabe tudo</span></button>`);
    saidas.push(`<button type="button" class="su-saida" data-action="setupSaida" data-tipo="prova">Mudar a prova para ${_dataPlano(s.previsao)}<span>cabe tudo</span></button>`);
    el.innerHTML=cartao(`Até ${_dm(prova)} cabem ${s.cabem} dos ${s.total} tópicos`,
      `<p>Com ${_rotuloHoras(_horasSel)} por dia, ${s.faltam===1?"1 fica":s.faltam+" ficam"} de fora. Escolha como resolver:</p>${saidas.join("")}`);
    if(btn) btn.textContent=jaTem?"Salvar mesmo assim":"Começar mesmo assim";
  } else {
    const feitos=s.total-s.restantes, n=s.antes;
    const linhas=[jaTem?(feitos?li("Tópicos já estudados",`${feitos} de ${s.total}`):""):li("Você começa",_dataPlano(s.inicio)),
      s.restantes?li(feitos&&jaTem?`Termina os ${s.restantes} que faltam`:`Termina os ${s.total} tópicos`,_dataPlano(s.fim)):"",
      s.rg?li("Revisão Geral",_dataPlano(s.rg)):"",
      prova?li(s.restantes&&n>0?`Prova, ${n} ${n===1?"dia":"dias"} depois do conteúdo`:"Prova",_dataPlano(prova),"fim")
        :li("Pronto para a prova a partir de",_dataPlano(s.previsao),"fim")].join("");
    el.innerHTML=cartao(jaTem?"Seu plano, de hoje em diante":"Seu plano está montado",`<ul>${linhas}</ul>`);
  }
  ajustarAlturaSetup();
}
/* Aplica a saída no formulário e mostra o plano de novo, já resolvido. */
function setupSaida(tipo){
  const campo=document.getElementById("inputProva"), s=_simularFormulario(campo.value);
  if(!s) return;
  if(tipo==="horas"&&s.horasQueCobrem){ _horasSel=s.horasQueCobrem; renderRotinaSetup(); }
  if(tipo==="prova") campo.value=s.previsao;
  renderPlanoSetup();
}

/* backward-compat: dado key do edital, restaura grupo+cargo corretos */
function selecionarPref(key, userAction){
  const ed=EDITAIS[key];
  if(!ed) return;
  _prefSelecionada=key;
  const grupo=ed.grupo||ed.estado||"Outros";
  _grupoSelecionado=grupo;
  document.querySelectorAll(".pref-btn").forEach(b=>{b.classList.remove("selected");b.setAttribute("aria-selected","false");});
  const btn=document.getElementById("grupo-btn-"+CSS.escape(grupo));
  if(btn){btn.classList.add("selected");btn.setAttribute("aria-selected","true");}
  const triggerText=document.getElementById("concursoTriggerText");
  const nomeExame=(ed.cargos&&ed.cargos[0])?ed.cargos[0]:ed.nome;
  if(triggerText){triggerText.textContent=nomeExame;triggerText.classList.remove("concurso-trigger-placeholder");}
  const grupos=getGrupos();
  const items=grupos[grupo]||[];
  const cargoSel=document.getElementById("inputCargo");
  cargoSel.innerHTML=items.map(({key:k,ed:e})=>`<option value="${k}"${k===key?" selected":""}>${e.cargos&&e.cargos[0]?e.cargos[0]:e.nome}</option>`).join("");
  cargoSel.value=key;
  document.querySelectorAll(".pref-btn").forEach(b=>{
    const sel=b.id==="edital-btn-"+key;
    b.classList.toggle("selected",sel); b.setAttribute("aria-selected",sel?"true":"false");
  });
  const isCertPref=!ed.dataProva;
  if(ed.dataProva) document.getElementById("inputProva").value=ed.dataProva;
  else document.getElementById("inputProva").value=_provaDoFormulario();
  atualizarModoProva(isCertPref);
  // o exame já aparece no próprio seletor: a linha extra seria repetição
  document.getElementById("cargoRow").style.display="none";
  _setupCargoOnChange();
  renderCursinhoSelect();
  if(userAction&&STATE.inicio) document.getElementById("inputNome").value=STATE.nome||"";
  if(userAction) _prefEscolhida=true;
  // cargo e cursinho aparecem/somem conforme a certificação: a etapa muda de altura
  ajustarAlturaSetup();
}

function toggleConcursoDropdown(){
  const dd=document.getElementById("concursoDropdown");
  const trigger=document.getElementById("concursoTrigger");
  const isOpen=dd.classList.contains("open");
  if(isOpen){ closeConcursoDropdown(); }
  else{
    dd.classList.add("open");
    trigger.classList.add("open");
    trigger.setAttribute("aria-expanded","true");
    ajustarAlturaSetup();
  }
}
function closeConcursoDropdown(){
  const dd=document.getElementById("concursoDropdown");
  const trigger=document.getElementById("concursoTrigger");
  if(dd){ dd.classList.remove("open"); }
  if(trigger){ trigger.classList.remove("open"); trigger.setAttribute("aria-expanded","false"); }
  ajustarAlturaSetup();
}
// Close dropdown on outside click
document.addEventListener("click",function(e){
  const picker=e.target.closest(".concurso-picker");
  if(!picker) closeConcursoDropdown();
});


/* ── BACKUP: EXPORTAR / IMPORTAR ── */
function toggleInfo511(forcar){
  const body=document.getElementById("info511Body"), cx=document.getElementById("info511");
  if(!body) return;
  const abrir=forcar!==undefined?forcar:body.style.display==="none";
  body.style.display=abrir?"block":"none";
  if(cx){ cx.classList.toggle("aberto",abrir); cx.querySelector("button").setAttribute("aria-expanded",String(abrir)); }
}


let _confirmReinicio=false;
/* ══ APAGAR TAMBÉM O HISTÓRICO DE EXERCÍCIOS ═══════════════════════
   Oferecido nas duas confirmações que zeram cronograma, e DESMARCADO
   por padrão: o app não destrói dado do aluno sem ele pedir.

   Por que a opção existe, já que a medição de acerto passou a ignorar
   resposta anterior ao início do plano:
   1. ESPAÇO. Medido em 28/11/2026: um aluno que responde o banco inteiro
      da C-Pro R uma vez gera 216 KB, que é 99% do documento dele no
      Firestore, cujo limite é 1 MB e não aumenta em plano pago nenhum.
   2. O FILTRO "ainda não respondi". Com o histórico mantido, quem
      reinicia para refazer o curso continua vendo as questões marcadas
      como respondidas, e o filtro fica inútil justamente para ele.

   Não vale apagar por causa do número na tela: desde 28/11/2026 a janela
   do plano já cuida disso. */
function _histKB(){
  try{ return Math.round(JSON.stringify(STATE.questoes||{}).length/1024); }
  catch(e){ return 0; }
}
function _temHistorico(){ return Object.keys(STATE.questoes||{}).length>0; }
function _rotuloHistorico(){
  const n=Object.keys(STATE.questoes||{}).length, kb=_histKB();
  return `(${n} quest${n>1?"ões":"ão"}${kb?", cerca de "+kb+" KB":""})`;
}
/* Apaga de verdade, reusando o caminho que já existe em Exercícios. */
function _apagarHistoricoSeMarcado(idCaixa){
  const c=document.getElementById(idCaixa);
  if(!c||!c.checked) return false;
  try{ apagarHistoricoExercicios("sempre"); }catch(e){}
  return true;
}
function confirmarReinicio(){
  if(!_confirmReinicio){
    _confirmReinicio=true;
    document.getElementById("btnConfirmReinicio").style.display="inline-block";
    document.getElementById("btnCancelReinicio").style.display="inline-block";
    document.getElementById("reinicioWarning").style.display="block";
    const row=document.getElementById("rowApagarHist");
    const tam=document.getElementById("histTam");
    const chk=document.getElementById("chkApagarHist");
    if(chk) chk.checked=false;
    if(tam) tam.textContent=_rotuloHistorico();
    if(row) row.style.display=_temHistorico()?"flex":"none";
    return;
  }
  reiniciarCompleto();
}
function cancelarReinicio(){
  _confirmReinicio=false;
  document.getElementById("btnConfirmReinicio").style.display="none";
  document.getElementById("btnCancelReinicio").style.display="none";
  document.getElementById("reinicioWarning").style.display="none";
}
function reiniciarCompleto(){
  /* Reiniciar tem de apagar TUDO que está preso ao cronograma antigo, e não só
     STATE.dias. Era o bug: a fila de recuperação sobrevivia ao reinício e
     continuava desenhando a lista inteira no mesmo Retorno Técnico, para
     sempre, porque nada no sistema jamais esvaziava essa fila.
     O que NÃO se apaga aqui, de propósito: as anotações da semana e o
     histórico de exercícios (STATE.questoes). São do aluno e não são
     cronograma; quem quiser apagar exercício apaga em outro lugar. */
  _confirmReinicio=false;
  const apagou=_apagarHistoricoSeMarcado("chkApagarHist");
  _zerarPlano();
  STATE.semanaOffset=0; STATE.mesOffset=0;
  save(); renderTudo(); navTo("hoje");
  document.getElementById("setupModal").classList.remove("open");
  cancelarReinicio();
  showToast(apagou?"Plano recomeçado e histórico de exercícios apagado.":"Plano recomeçado do zero.");
}
/* Plano novo em folha, começando no próximo dia de estudo. Usado por quem
   recomeça e por quem troca de curso. Os resultados das revisões vão junto:
   a chave deles é o número do ciclo, e o ciclo 1 agora é outro. */
function _zerarPlano(){
  STATE.dias={}; STATE.agenda={}; STATE.lidos={}; STATE.extrasPorDia={}; STATE.recuperacao=[]; STATE.revisoesResultados={};
  ["recuperacaoData","redistribuindo","diasRedistribuir","recoveryShownDate","avisoPlano","deixarPorUltimo","prazoAceito","avisoAdiado","cicloEncerrado"].forEach(c=>delete STATE[c]);
  const hoje=fmt(new Date());
  STATE.plano="vivo"; STATE.ordemPlano="recomendada"; STATE.inicio=primeiroDiaDeEstudo(hoje,STATE.diasLivres||[]);
  if(STATE.provaAuto||!STATE.prova||STATE.prova<=STATE.inicio){ STATE.provaAuto=true; STATE.prova=null; }
  replanejar();
}

/* ── ETAPA 2: ROTINA ──
   O aluno marca os dias em que ESTUDA. O estado continua guardando os de
   descanso (STATE.diasLivres), que é a língua do motor. */
let _dowSelected=[], _horasSel=0;
const _SETUP_HORAS=[.5,1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6];   // sempre de 30 em 30, porque um tópico leva 30 minutos
function _rotuloHoras(v){ const h=Math.floor(v); return !h?"30 min":h+"h"+(v>h?"30":""); }
function renderRotinaSetup(){
  const dias=document.getElementById("dowGrid"), tempo=document.getElementById("horasGrid"), nota=document.getElementById("rotinaNota");
  if(!dias||!tempo) return;
  const nomes=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"], longos=["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
  dias.innerHTML=[1,2,3,4,5,6,0].map(i=>{ const on=!_dowSelected.includes(i);
    return `<button type="button" class="su-op${on?" on":""}" data-action="toggleDow" data-i="${i}" aria-pressed="${on}" aria-label="${longos[i]}">${nomes[i]}</button>`; }).join("");
  tempo.innerHTML=_SETUP_HORAS.map(v=>`<button type="button" class="su-op${v===_horasSel?" on":""}" data-action="escolherHoras" data-h="${v}" aria-pressed="${v===_horasSel}">${_rotuloHoras(v)}</button>`).join("");
  if(nota){
    const n=Math.max(1,Math.floor(_horasSel/MIN_POR_TOPICO_H));
    nota.innerHTML=_horasSel?`<b>${n===1?"1 tópico":n+" tópicos"} por dia.</b> Cada um leva 30 minutos, com leitura e exercícios.`
      :"Cada tópico leva 30 minutos, com leitura e exercícios.";
  }
  ajustarAlturaSetup();
}
function _refocar(sel){ const e=document.querySelector(sel); if(e) e.focus({preventScroll:true}); }
function toggleDow(i){
  const idx=_dowSelected.indexOf(i);
  if(idx>=0) _dowSelected.splice(idx,1); else _dowSelected.push(i);
  renderRotinaSetup(); _refocar(`#dowGrid [data-i="${i}"]`);
}
function escolherHoras(h){ _horasSel=h; renderRotinaSetup(); _refocar(`#horasGrid [data-h="${h}"]`); }

/* ── MEU CURSINHO ──────────────────────────────────────────────
   O aluno informa o curso que já assina e os tópicos passam a
   exibir o link da aula. A lista sai de cursos.js, filtrada pelo
   edital ativo: quem estuda para concurso não vê cursinho de CFP.

   CHAVE ÚNICA DO RECURSO (25/08/2026): CURSOS_ATIVO=false apaga a
   feature inteira — some o seletor de Configurações e some o botão
   de aula em todo tópico. Mesmo papel que COACH_IA_URL="" faz com o
   Coach. O código e os 8 testes continuam de pé; só os dados saíram
   de cursos.js. Religar exige DUAS coisas: trocar para true aqui E
   repor os dados em cursos.js (ver cabeçalho daquele arquivo). Não
   religue sem autorização escrita do fornecedor do curso. */
const CURSOS_ATIVO=false;
function renderCursinhoSelect(){
  const row=document.getElementById("rowCursinho");
  const sel=document.getElementById("selCursinho");
  if(!row||!sel) return;
  if(!CURSOS_ATIVO){ row.style.display="none"; sel.innerHTML=""; return; }
  const edital=_prefSelecionada||STATE.prefeitura||"";
  const lista=getProvedores(edital);
  if(!lista.length){ row.style.display="none"; sel.innerHTML=""; return; }
  row.style.display="";
  sel.innerHTML=`<option value="">Não tenho cursinho / prefiro não informar</option>`+
    lista.map(function(p){
      const n=contarTopicosComAula(edital,p.id);
      const marca=n>0?` — ${n} tópico${n!==1?"s":""} com aula`:" — em breve";
      return `<option value="${esc(p.id)}"${STATE.cursinho===p.id?" selected":""}>${esc(p.nome)}${marca}</option>`;
    }).join("");
  renderCursinhoNota();
}
function renderCursinhoNota(){
  const el=document.getElementById("cursinhoNota");
  if(!el) return;
  const edital=_prefSelecionada||STATE.prefeitura||"";
  const p=STATE.cursinho?getProvedor(STATE.cursinho):null;
  if(!p){ el.innerHTML="Informe seu cursinho para abrir a aula direto do tópico do cronograma."; return; }
  const n=contarTopicosComAula(edital,p.id);
  el.innerHTML=n>0
    ? `▶ ${n} tópico${n!==1?"s":""} já abre${n===1?"":"m"} a aula do ${esc(p.nome)} direto do cronograma. O acesso continua sendo pela sua conta no curso.`
    : `Ainda não há aulas vinculadas ao ${esc(p.nome)} neste edital. Assim que houver, elas aparecem sozinhas nos tópicos.`;
}

/* ── CONFIGURAÇÃO EM ETAPAS ─────────────────────────────────────
   Três etapas: 1 certificação, 2 rotina, 3 prazo. A ordem não é
   estética: a etapa 3 só tem o que dizer depois que a 1 e a 2 foram
   respondidas, porque o prazo é calculado a partir delas.

   O deslize é um translateX no trilho. A altura do palco é escrita
   aqui, em pixel, porque `overflow:hidden` é o que impede a etapa
   vizinha de aparecer de lado, e com overflow escondido a altura
   precisa ser dada. medirEtapa devolve a altura da etapa ativa já
   contando o dropdown de certificação, que é absoluto e seria
   cortado pelo overflow se ele não entrasse na conta.

   _setupNavegavel: aluno já configurado pode pular direto para a
   etapa que quer mudar; aluno novo segue a ordem, senão chegaria na
   etapa 3 sem ter dito nem qual é a certificação. */
let _setupEtapa=1, _setupNavegavel=false;
/* Diz se o aluno ESCOLHEU a certificação, e não apenas se existe uma
   selecionada: o boot já pré-seleciona a primeira da lista. */
let _prefEscolhida=false;
const SETUP_ETAPAS=3;

function medirEtapaSetup(el){
  if(!el) return 0;
  let h=el.offsetHeight;
  // dropdown de certificação aberto: é absolute, então não entra no
  // offsetHeight da etapa, mas seria cortado pelo overflow do palco.
  const dd=el.querySelector(".concurso-dropdown.open");
  if(dd){
    /* offsetTop do gatilho é relativo ao .concurso-picker, que é
       position:relative, e não à etapa: media quase zero e a lista saía
       cortada. Medir pelo retângulo na tela resolve, e já inclui a
       rolagem interna do dropdown. */
    const topo=el.getBoundingClientRect().top;
    const fim=dd.getBoundingClientRect().bottom;
    h=Math.max(h,Math.ceil(fim-topo)+8);
  }
  return h;
}
function ajustarAlturaSetup(){
  const palco=document.getElementById("setupPalco");
  if(!palco) return;
  const ativa=palco.querySelector('.setup-etapa[data-etapa="'+_setupEtapa+'"]');
  const h=medirEtapaSetup(ativa);
  if(h) palco.style.height=h+"px";
}
function pintarTrilhaSetup(){
  const trilha=document.getElementById("setupTrilha");
  if(!trilha) return;
  trilha.classList.toggle("navegavel",_setupNavegavel);
  trilha.querySelectorAll(".su-passo").forEach(b=>{
    const n=+b.dataset.etapa;
    b.classList.toggle("ativo",n===_setupEtapa);
    b.classList.toggle("feito",n<_setupEtapa);
    b.setAttribute("aria-selected",n===_setupEtapa?"true":"false");
    b.disabled=!_setupNavegavel&&n!==_setupEtapa;
  });
}
function irEtapaSetup(n,semFoco){
  if(n<1||n>SETUP_ETAPAS) return;
  if(n!==_setupEtapa&&!_setupNavegavel&&n>_setupEtapa&&!validarEtapaSetup(_setupEtapa)) return;
  closeConcursoDropdown();
  _setupEtapa=n;
  const trilho=document.getElementById("setupTrilho");
  if(trilho){
    trilho.style.transform="translateX(-"+((n-1)*100)+"%)";
    trilho.querySelectorAll(".setup-etapa").forEach(s=>{
      s.classList.toggle("ativa",+s.dataset.etapa===n);
    });
  }
  pintarTrilhaSetup();
  // a etapa 3 é a conta: monta o plano antes de medir, senão a altura sai errada
  if(n===SETUP_ETAPAS) renderPlanoSetup();
  ajustarAlturaSetup();
  const voltar=document.getElementById("btnSetupVoltar");
  const avancar=document.getElementById("btnSetupAvancar");
  const salvar=document.getElementById("btnIniciarBússola");
  if(voltar)  voltar.style.visibility=n>1?"visible":"hidden";
  if(avancar) avancar.style.display=n<SETUP_ETAPAS?"block":"none";
  if(salvar)  salvar.style.display=n===SETUP_ETAPAS?"block":"none";
  if(!semFoco){
    const alvo=document.querySelector('.setup-etapa[data-etapa="'+n+'"] .form-input, .setup-etapa[data-etapa="'+n+'"] .concurso-trigger');
    if(alvo&&window.innerWidth>768) setTimeout(()=>{try{alvo.focus({preventScroll:true});}catch(e){}},340);
  }
}
function etapaSetup(passo){ irEtapaSetup(_setupEtapa+passo); }
/* Girar o celular ou redimensionar a janela muda a altura da etapa:
   sem remedir, o palco corta o conteúdo ou sobra espaço em branco. */
window.addEventListener("resize",()=>{
  const m=document.getElementById("setupModal");
  if(m&&m.classList.contains("open")) ajustarAlturaSetup();
});

/* Só barra o avanço no que impede a etapa seguinte de fazer sentido.
   Nome em branco não barra: iniciarBússola já assume "Candidato". */
function validarEtapaSetup(n){
  if(n===1){
    /* O app pré-seleciona a primeira certificação da lista no boot, então
       checar só _prefSelecionada deixaria passar quem nunca abriu o
       seletor e levaria o aluno para o edital errado calado. _prefEscolhida
       só fica true quando o aluno escolhe, ou quando o plano já existe. */
    if(!_prefEscolhida){
      showToast("Escolha a certificação para continuar.");
      const trig=document.getElementById("concursoTrigger");
      if(trig) try{ trig.focus({preventScroll:true}); }catch(e){}
      return false;
    }
  }
  if(n===2){
    if(_dowSelected.length>4){ showToast("Escolha pelo menos 3 dias de estudo por semana."); return false; }
    if(!_horasSel){ showToast("Escolha quanto tempo por dia você tem."); return false; }
  }
  return true;
}
/* Devolve o seletor de certificação ao estado em branco. O boot chama
   selecionarPref com a primeira da lista para o app ter um edital de
   trabalho; isso preenche o gatilho e abre a linha do exame. Para quem
   nunca configurou, a tela precisa voltar a mostrar "Selecione". */
function limparSelecaoPref(){
  const txt=document.getElementById("concursoTriggerText");
  if(txt){ txt.textContent="Selecione"; txt.classList.add("concurso-trigger-placeholder"); }
  const cargo=document.getElementById("cargoRow");
  if(cargo) cargo.style.display="none";
  const curs=document.getElementById("rowCursinho");
  if(curs) curs.style.display="none";
  document.querySelectorAll(".pref-btn").forEach(b=>{
    b.classList.remove("selected"); b.setAttribute("aria-selected","false");
  });
}
function toggleGerenciar(){
  const sec=document.getElementById("restartSection");
  if(!sec) return;
  const aberto=sec.style.display==="block";
  if(aberto) cancelarReinicio();
  sec.style.display=aberto?"none":"block";
}

function openSetupModal(){
  const hasInicio=!!STATE.inicio;
  /* Tudo em branco para quem nunca configurou (decisão do dono em
     29/09/2026). Valor pré-preenchido faz o aluno aceitar uma rotina que não
     é a dele, e o plano inteiro sai da rotina. */
  _dowSelected=hasInicio?[...(STATE.diasLivres||[])]:[0,1,2,3,4,5,6];
  _horasSel=hasInicio?(STATE.horasDia||3):0;
  document.getElementById("inputNome").value=STATE.nome||"";
  const _edAtual=EDITAIS[STATE.prefeitura]||EDITAIS[_prefSelecionada];
  document.getElementById("inputProva").value=(_edAtual&&_edAtual.dataProva)||_provaDoFormulario();
  atualizarModoProva(!(_edAtual&&_edAtual.dataProva));
  if(STATE.prefeitura&&EDITAIS[STATE.prefeitura]) selecionarPref(STATE.prefeitura,false);
  document.getElementById("btnFecharModal").style.display=hasInicio?"block":"none";
  const btnSalvar=document.getElementById("btnIniciarBússola");
  btnSalvar.textContent=hasInicio?"Salvar":"Começar";
  btnSalvar.disabled=false;
  // certificação só conta como escolhida quando o plano já existe
  _prefEscolhida=hasInicio&&!!EDITAIS[STATE.prefeitura];
  if(!_prefEscolhida) limparSelecaoPref();
  renderRotinaSetup();
  renderCursinhoSelect();
  renderPlanoSetup();
  // Já configurado: a trilha vira atalho e abre na etapa 1 mesmo assim,
  // porque o aluno pode ter vindo por qualquer motivo. Novo: trilha travada.
  _setupNavegavel=hasInicio;
  document.getElementById("setupGerenciar").style.display=hasInicio?"block":"none";
  document.getElementById("restartSection").style.display="none";
  document.getElementById("setupModal").classList.add("open");
  irEtapaSetup(1,true);
  // o palco só mede direito depois que o modal está na tela
  requestAnimationFrame(()=>ajustarAlturaSetup());
}
function fecharModal(){
  cancelarReinicio();
  document.getElementById("setupModal").classList.remove("open");
}

function iniciarBússola(){
  const nome=document.getElementById("inputNome").value.trim()||"Candidato";
  const editKey=_editalDoFormulario();
  const ed=EDITAIS[editKey];
  const cargoText=ed&&ed.cargos&&ed.cargos[0]?ed.cargos[0]:editKey;
  const p=document.getElementById("inputProva").value, hoje=fmt(new Date());
  /* Quem já tem plano salta de etapa pela trilha, então a rotina é conferida
     aqui também. */
  if(!validarEtapaSetup(2)){ _setupNavegavel=true; irEtapaSetup(2,true); return; }
  if(p&&p<=hoje){ showToast("Escolha uma data de prova depois de hoje, ou deixe em branco."); return; }
  /* TROCA DE CURSO: as notas e revisões pertencem a um curso só. */
  if(!_trocaCursoOk && STATE.prefeitura && editKey!==STATE.prefeitura
     && Object.keys(STATE.dias||{}).length){
    document.getElementById("setupModal").classList.remove("open");
    abrirModalTrocaCurso(editKey);
    return;
  }
  const novo=!STATE.inicio||editKey!==STATE.prefeitura;
  const s=_simularFormulario(p);
  if(!novo&&STATE.prova&&STATE.prova<hoje) comecarNovoCiclo();
  _prefSelecionada=editKey;
  STATE.nome=nome; STATE.prefeitura=editKey; STATE.cargo=cargoText;
  STATE.concurso=ed?`${ed.nome.replace("Prefeitura de ","")} — ${cargoText}`:editKey;
  STATE.horasDia=_horasSel;
  STATE.diasLivres=[..._dowSelected].sort((a,b)=>a-b);
  STATE.provaAuto=!p; STATE.prova=p||null;
  if(novo){
    _zerarPlano();
  } else {
    if(STATE.inicio>hoje) STATE.inicio=primeiroDiaDeEstudo(hoje,STATE.diasLivres);
    delete STATE.cicloEncerrado; delete STATE.avisoAdiado; delete STATE.avisoPlano;
    _aceitarPrazo(s&&p?s.faltam:0);
    replanejar();
  }
  if(novo) _aceitarPrazo(s&&p?s.faltam:0);
  STATE.semanaOffset=0; save();
  document.getElementById("setupModal").classList.remove("open");
  renderTudo();
  navTo("hoje");
  showToast(novo?"🧭 Plano criado! Comece por aqui.":"Plano atualizado.");
  // Logo após configurar, inicia o tour guiado (apenas no primeiro acesso)
  if(!onboardDone()) setTimeout(()=>startTour(), 650);
}
/* O aluno viu que o prazo não cobre tudo e decidiu seguir. O app não pergunta
   de novo enquanto a conta não piorar, e deixa por último os tópicos das
   matérias em que ele mais acerta. */
function _aceitarPrazo(faltam){
  if(faltam>0){ STATE.prazoAceito=faltam; STATE.deixarPorUltimo=materiasMaisFortes(); }
  else { delete STATE.prazoAceito; delete STATE.deixarPorUltimo; }
}

/* ══ TROCA DE CURSO ════════════════════════════════════════════════
   O STATE guarda um plano por conta, com notas e revisões de um curso só.
   Levar isso para outro curso misturaria os dois, então a troca pede
   confirmação e começa um plano novo. */
let _trocaCursoOk=false;
function abrirModalTrocaCurso(editKey){
  const nome=ed=>((ed&&ed.cargos&&ed.cargos[0])||(ed&&ed.nome)||"");
  const novo=nome(EDITAIS[editKey])||editKey;
  const atual=nome(EDITAIS[STATE.prefeitura])||STATE.prefeitura;
  const n=Object.keys(STATE.dias||{}).length;
  const el=document.getElementById("trocaCursoBody");
  if(el) el.innerHTML=
    `<p style="margin:0 0 .6rem;font-size:.86rem;line-height:1.5">Seu cronograma atual é de`
    +` <strong>${esc(atual)}</strong> e tem <strong>${n} dia${n>1?"s":""}</strong> com registro.`
    +` Para começar <strong>${esc(novo)}</strong>, ele precisa ser refeito do zero.</p>`
    +`<p style="margin:0;font-size:.86rem;line-height:1.5">Seguindo, você perde as`
    +` <strong>estrelas e os dias marcados</strong> do curso anterior. O plano novo começa no seu próximo dia de estudo.</p>`
    +(_temHistorico()
      ?`<label class="apagar-hist"><input type="checkbox" id="chkApagarHistTroca">`
        +` Apagar também o histórico de exercícios ${_rotuloHistorico()}</label>`
      :"");
  const m=document.getElementById("trocaCursoModal");
  if(m) m.classList.add("open");
}
function cancelarTrocaCurso(){
  const m=document.getElementById("trocaCursoModal");
  if(m) m.classList.remove("open");
  openSetupModal();
}
function confirmarTrocaCurso(){
  _apagarHistoricoSeMarcado("chkApagarHistTroca");   // o plano novo sai de iniciarBússola, que vê o curso diferente
  STATE.semanaOffset=0; STATE.mesOffset=0;
  const m=document.getElementById("trocaCursoModal");
  if(m) m.classList.remove("open");
  _trocaCursoOk=true;
  try{ iniciarBússola(); } finally { _trocaCursoOk=false; }
}

/* ───────── ONBOARDING: BOAS-VINDAS + TOUR GUIADO ───────── */
function onboardDone(){ try{ return localStorage.getItem("bussola_onboard_done")==="1"; }catch(e){ return false; } }
function markOnboardDone(){ try{ localStorage.setItem("bussola_onboard_done","1"); }catch(e){} }
function showWelcome(){
  document.getElementById("setupModal").classList.remove("open");
  document.getElementById("welcomeOverlay").classList.add("open");
}
function iniciarConfiguracao(){
  document.getElementById("welcomeOverlay").classList.remove("open");
  // openSetupModal e nao classList: ver o comentario no boot. Aqui nada foi
  // digitado ainda, entao repovoar a partir do STATE nao perde nada.
  setTimeout(()=>{ openSetupModal(); }, 250);
}

const TOUR_STEPS=[
  {id:"nav-hoje",       t:"Hoje",                   d:"Seu ponto de partida diário: a Bússola mostra exatamente a tarefa de estudo do dia."},
  {id:"nav-cronograma", t:"Cronograma",             d:"Seu plano completo da semana, que se ajusta sozinho quando você falta ou se adianta."},
  {id:"nav-revisoes",   t:"Revisões",               d:"As revisões espaçadas aparecem aqui no momento certo de revisar cada matéria."},
  {id:"nav-simulado",   t:"Simulados",              d:"Registre seus simulados e acompanhe a evolução do seu desempenho."},
  {id:"nav-exercicios", t:"Exercícios",             d:"Questões por matéria e por tópico, com comentário liberado depois que você responde."},
  {id:"nav-materias",   t:"Conteúdo programático",  d:"Todo o conteúdo do edital organizado, com seu progresso em cada tópico."},
];
let _tourI=0, _tourMobile=false;
function startTour(){
  if(document.getElementById("welcomeOverlay").classList.contains("open")) return;
  if(document.getElementById("setupModal").classList.contains("open")) return;
  _tourMobile = window.innerWidth<=768;
  if(_tourMobile){ document.getElementById("sidebar").classList.add("open"); }
  document.getElementById("tourDots").innerHTML=TOUR_STEPS.map(()=>`<span class="tour-dot"></span>`).join("");
  document.getElementById("tourRing").style.display="block";
  document.getElementById("tourCard").style.display="block";
  window.addEventListener("resize", _tourReposition);
  showTourStep(0);
}
function showTourStep(i){
  _tourI=i;
  const step=TOUR_STEPS[i];
  const el=document.getElementById(step.id);
  if(!el){ tourNext(); return; }
  try{ el.scrollIntoView({block:"nearest"}); }catch(e){}
  const r=el.getBoundingClientRect();
  const pad=6;
  const ring=document.getElementById("tourRing");
  ring.style.top=(r.top-pad)+"px";
  ring.style.left=(r.left-pad)+"px";
  ring.style.width=(r.width+pad*2)+"px";
  ring.style.height=(r.height+pad*2)+"px";
  document.getElementById("tourStepLabel").textContent=`Passo ${i+1} de ${TOUR_STEPS.length}`;
  document.getElementById("tourTitle").textContent=step.t;
  document.getElementById("tourText").textContent=step.d;
  document.getElementById("tourPrevBtn").style.visibility = i===0?"hidden":"visible";
  document.getElementById("tourNextBtn").textContent = i===TOUR_STEPS.length-1?"Concluir ✓":"Próximo";
  document.querySelectorAll("#tourDots .tour-dot").forEach((d,idx)=>d.classList.toggle("on",idx===i));
  // posiciona o card: à direita do item se couber, senão abaixo
  const card=document.getElementById("tourCard");
  const arrow=document.getElementById("tourArrow");
  const cw=card.offsetWidth, ch=card.offsetHeight, gap=16;
  let left, top;
  if(r.right+gap+cw < window.innerWidth-8){
    left=r.right+gap;
    top=Math.min(Math.max(8, r.top + r.height/2 - ch/2), window.innerHeight-ch-8);
    arrow.style.display="block";
    arrow.style.left="-7px";
    arrow.style.top=Math.min(Math.max(12, (r.top+r.height/2)-top-7), ch-22)+"px";
  } else {
    top=Math.min(r.bottom+gap, window.innerHeight-ch-8);
    left=Math.min(Math.max(8, r.left), window.innerWidth-cw-8);
    arrow.style.display="block";
    arrow.style.top="-7px";
    arrow.style.left=Math.min(Math.max(12, (r.left+r.width/2)-left-7), cw-22)+"px";
  }
  card.style.left=left+"px";
  card.style.top=top+"px";
}
function tourNext(){ if(_tourI>=TOUR_STEPS.length-1){ endTour(false); } else { showTourStep(_tourI+1); } }
function tourPrev(){ if(_tourI>0) showTourStep(_tourI-1); }
function _tourReposition(){ showTourStep(_tourI); }
function endTour(skipped){
  document.getElementById("tourRing").style.display="none";
  document.getElementById("tourCard").style.display="none";
  window.removeEventListener("resize", _tourReposition);
  if(_tourMobile){ document.getElementById("sidebar").classList.remove("open"); }
  markOnboardDone();
  if(!skipped) showToast("🧭 Tudo pronto! Bons estudos.");
}

/* ── ANÁLISE DO EDITAL (PDF servido como arquivo) ──
   A análise é escolhida em 3 níveis: primeiro por CHAVE de edital (override,
   útil quando um grupo tem vários exames distintos — ex.: Certificações),
   depois pelo GRUPO do edital ativo, e por fim o fallback.
   Para adicionar a análise de uma certificação: suba o PDF na pasta app/ e
   registre uma entrada { url, sub, arquivo } por grupo (ou por chave). */
const EDITAL_ANALISES={
  /* Nível 2 (por GRUPO) está VAZIO desde 25/08/2026: com o produto só de
     certificações, todas caem no mesmo grupo "Certificações" e cada uma
     precisa da sua própria análise, resolvida por CHAVE abaixo. O mapa
     fica de pé para quando existir um grupo com análise compartilhada. */
};
const EDITAL_ANALISES_POR_CHAVE={
  "cpaAnbima":{ url:"edital-cpa.pdf", sub:"Análise do Edital · CPA Anbima", arquivo:"Analise_do_Edital_CPA_Anbima.pdf" },
  "cproRAnbima":{ url:"edital-cpror.pdf", sub:"Análise do Edital · C-Pro R Anbima", arquivo:"Analise_do_Edital_CPRO_R_Anbima.pdf" }
};
/* NÃO EXISTE MAIS FALLBACK (25/08/2026). Antes, quem não tinha análise
   registrada caía na do Campina Grande, o que passou a ser impossível
   quando os concursos saíram. Agora getEditalAnalise devolve null e a
   tela avisa que a análise ainda não saiu, em vez de mostrar a análise
   de outro exame. CA-600 e FBB estão nesse estado até os PDFs chegarem. */
const EDITAL_ANALISE_FALLBACK=null;
function getEditalAnalise(){
  const ed=(typeof EDITAIS!=="undefined"&&EDITAIS[STATE.prefeitura])||null;
  return EDITAL_ANALISES_POR_CHAVE[STATE.prefeitura]
      || (ed&&EDITAL_ANALISES[ed.grupo])
      || EDITAL_ANALISE_FALLBACK;
}
function getEditalUrl(){ const a=getEditalAnalise(); return a?a.url:""; }
function renderEdital(){
  const a=getEditalAnalise();
  const f=document.getElementById("editalFrame");
  const d=document.getElementById("editalDownload");
  const s=document.getElementById("editalSubtitulo");
  const box=f?f.parentElement:null;
  if(!a){                       // certificação ainda sem análise publicada
    if(f) f.removeAttribute("src");
    if(box) box.style.display="none";
    if(d) d.style.display="none";
    if(s) s.textContent="A análise desta certificação ainda não foi publicada. Assim que sair, ela aparece aqui.";
    return;
  }
  if(box) box.style.display="";
  if(d) d.style.display="";
  if(f&&f.getAttribute("src")!==a.url) f.src=a.url;
  if(d){ d.href=a.url; d.setAttribute("download",a.arquivo); }
  if(s) s.textContent=a.sub;
}

/* ── POPUP DE SEGUNDA-FEIRA (motivação + Adicionar ao Calendário) ──
   Abre 1x por semana, só na segunda, para aluno com cronograma ativo.
   A frase é determinística pela semana (a mesma o dia inteiro, mesmo
   recarregando). STATE.popupSegundaEm guarda a segunda já exibida e
   sincroniza via Firestore — não reaparece em outro dispositivo. */
const FRASES_SEGUNDA=[
  "Ninguém decora um edital numa semana. Aprova quem soma segundas como esta, uma depois da outra.",
  "Enquanto a maioria espera a vontade aparecer, você já tem o dia de hoje decidido. Abra o cronograma.",
  "Cada tópico que você fecha nesta semana é uma questão a menos para te assustar na prova.",
  "Talento resolve um dia bom. Aprovação exige o dia comum, feito mesmo sem vontade.",
  "A banca não pergunta se você estava inspirado. Ela pergunta o conteúdo. Segunda é dia de responder.",
  "Sua semana não precisa ser perfeita. Precisa acontecer.",
  "O edital chegou igual para todo mundo. A diferença aparece no que você faz com a segunda-feira.",
  "Cinco dias de conteúdo, um de retorno técnico, um de exercícios. Parece pouco. É isso que vira nomeação.",
  "As semanas que ninguém vê são as que decidem o resultado que todo mundo comenta.",
  "Estudar hoje custa algumas horas. Recomeçar do zero no próximo edital custa um ano.",
  "Revisão de 7 dias rende mais que maratona de véspera. O método já sabe disso por você.",
  "Quem estuda com plano não corre atrás do tempo. Anda ao lado dele.",
  "Ansiedade não cobre matéria. Uma semana de execução, sim.",
  "A data da prova não muda. Muda quanto do edital você leva até lá.",
  "Quem revisa é quem lembra na hora da questão. Seu ciclo recomeça agora.",
  "Todo aprovado que você admira já começou numa segunda-feira comum, igual a esta.",
  "Estudar cansado ainda conta. Planejar descansado, não.",
  "A cada tópico dominado, encolhe o grupo de concorrentes que sabe aquilo tão bem quanto você.",
  "Seu cronograma já decidiu o que estudar hoje. Sobrou a parte mais simples: fazer.",
  "Consistência é o único atalho que existe. Ele começa toda segunda.",
  "O que a constância resolve agora, a reta final cobra com juros.",
  "A prova dura uma manhã. A preparação é todo dia, inclusive hoje.",
  "Aprovação é feita de semanas comuns, bem executadas. Esta é uma delas.",
  "Você tem uma semana nova e um plano pronto. Falta abrir o cronograma e começar.",
];
function checarPopupSegunda(){
  if(!STATE.inicio) return;
  const hoje=new Date();
  if(hoje.getDay()!==1) return;                        // só segunda-feira
  const hojeKey=fmt(hoje);
  if(STATE.prova&&hojeKey>STATE.prova) return;         // depois da prova, não
  if(STATE.popupSegundaEm===hojeKey) return;           // já mostrou esta semana
  if(document.getElementById("popupSegunda")) return;  // já está aberto
  const idx=Math.floor(hoje.getTime()/604800000)%FRASES_SEGUNDA.length;
  const ov=document.createElement("div");
  ov.className="ps-overlay"; ov.id="popupSegunda";
  ov.innerHTML=`<div class="ps-card">
    <div class="ps-emoji">🧭</div>
    <div class="ps-titulo">Boa semana de estudos!</div>
    <p class="ps-frase">${esc(FRASES_SEGUNDA[idx])}</p>
    <button class="ps-cta" data-action="popupSegundaAgenda">📅 Adicionar a semana ao meu calendário</button>
    <button class="ps-depois" data-action="fecharPopupSegunda">Agora não</button>
  </div>`;
  document.body.appendChild(ov);
  STATE.popupSegundaEm=hojeKey; save();
}
function fecharPopupSegunda(){ const el=document.getElementById("popupSegunda"); if(el) el.remove(); }
function popupSegundaAgenda(){ fecharPopupSegunda(); navTo("agenda"); }

/* ── BALÃO DE INSTALAÇÃO DO PWA ──
   Intercepta o prompt nativo do navegador (beforeinstallprompt) e mostra,
   no lugar, um convite no estilo do app — bolha de chat do Coach, no canto
   inferior. Regras: só celular, só aluno com cronograma, só se o app ainda
   não está instalado, e "agora não" silencia por 14 dias (localStorage —
   instalação é por aparelho, não sincroniza). iPhone não tem o prompt:
   o botão mostra o passo a passo do Safari. */
let _pwaPromptEvt=null;
if(typeof window!=="undefined"){
  window.addEventListener("beforeinstallprompt",(e)=>{
    e.preventDefault();          // cala o aviso nativo do navegador
    _pwaPromptEvt=e;
    setTimeout(checarBalaoPwa,1200);
  });
}
function _pwaInstalado(){
  try{
    return (window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true;
  }catch(e){ return false; }
}
function _ehIos(){ return /iphone|ipad|ipod/i.test(navigator.userAgent); }
function checarBalaoPwa(){
  if(_pwaInstalado()) return;
  if(!STATE.inicio) return;
  if(window.innerWidth>768) return;                       // foco no celular
  if(!_pwaPromptEvt&&!_ehIos()) return;                    // sem como instalar
  if(document.getElementById("pwaBalao")) return;
  if(document.getElementById("popupSegunda")) return;      // não concorre com o popup
  try{
    const adiado=+localStorage.getItem("bussola_pwa_adiado")||0;
    if(Date.now()-adiado<14*86400000) return;              // adiado há menos de 14 dias
  }catch(e){}
  _montarBalaoPwa();
}
function _montarBalaoPwa(){
  const b=document.createElement("div");
  b.className="pwa-balao"; b.id="pwaBalao";
  b.innerHTML=`<div class="pb-avatar">🧭</div>
    <div class="pb-corpo">
      <div class="pb-texto"><strong>Estude pelo app!</strong> Instale a Bússola na sua tela inicial: tela cheia, mais rápido e funciona offline.</div>
      <div class="pb-acoes">
        <button class="pb-instalar" data-action="instalarPwa">📲 Instalar</button>
        <button class="pb-depois" data-action="adiarPwa">Agora não</button>
      </div>
    </div>`;
  document.body.appendChild(b);
  _reservarEspacoPwa();
}
/* O balão é position:fixed e cobria o topo do dashboard: a bússola do
   rumo, parte da galeria e o botão de visualização ficavam embaixo dele,
   sem como serem tocados. Em vez de mexer no z-index, que só trocaria
   quem fica escondido, a página reserva a altura do balão enquanto ele
   estiver na tela. */
function _reservarEspacoPwa(){
  const b=document.getElementById("pwaBalao");
  if(!b){
    document.body.classList.remove("pwa-balao-visivel");
    document.body.style.removeProperty("--pwa-balao-h");
    return;
  }
  const h=Math.ceil(b.getBoundingClientRect().height)+14;
  document.body.style.setProperty("--pwa-balao-h",h+"px");
  document.body.classList.add("pwa-balao-visivel");
}
/* Menu Recursos -> "Instalar o App": caminho manual para quem dispensou o
   balão e mudou de ideia (ou quer instalar no computador). */
function menuInstalarApp(){
  if(typeof closeSidebarMobile==="function") closeSidebarMobile();
  if(_pwaInstalado()){ showToast("📲 Você já está usando o app instalado!"); return; }
  try{ localStorage.removeItem("bussola_pwa_adiado"); }catch(e){}
  if(_pwaPromptEvt){ instalarPwa(); return; }
  if(_ehIos()){
    const b=document.getElementById("pwaBalao"); if(b) b.remove(); _reservarEspacoPwa();
    _montarBalaoPwa();
    instalarPwa();                       // troca o balão pelo passo a passo do Safari
    return;
  }
  showToast("📲 No menu do navegador (⋮ ou barra de endereço), toque em \"Instalar app\" / \"Adicionar à tela inicial\".");
}
async function instalarPwa(){
  const b=document.getElementById("pwaBalao");
  if(_pwaPromptEvt){
    const evt=_pwaPromptEvt; _pwaPromptEvt=null;
    if(b) b.remove(); _reservarEspacoPwa();
    try{
      evt.prompt();
      const r=await evt.userChoice;
      if(r&&r.outcome==="accepted") showToast("📲 Bússola instalada! Procure o ícone na sua tela inicial.");
    }catch(e){}
    return;
  }
  // iPhone/iPad: sem prompt — vira passo a passo
  if(b) b.querySelector(".pb-corpo").innerHTML=`
    <div class="pb-texto"><strong>No iPhone é assim:</strong><br>1. Toque em <strong>Compartilhar</strong> (□↑) na barra do Safari<br>2. Escolha <strong>"Adicionar à Tela de Início"</strong></div>
    <div class="pb-acoes"><button class="pb-depois" data-action="adiarPwa">Entendi</button></div>`;
  _reservarEspacoPwa();   // o passo a passo do iPhone deixa o balão mais alto
}
function adiarPwa(){
  try{ localStorage.setItem("bussola_pwa_adiado",String(Date.now())); }catch(e){}
  const b=document.getElementById("pwaBalao"); if(b) b.remove(); _reservarEspacoPwa();
}

/* ── NAVEGAÇÃO ── */
/* ── Modo de visualização do dashboard ──────────────────────────
   Pedido do dono em 28/09/2026: alguns alunos gostaram do dashboard
   como ele aparece no computador, outros do celular. O botão deixa o
   aluno escolher.

   Como funciona: em vez de duplicar as dezenas de media queries do
   dashboard, o modo computador reescreve a largura do viewport. O
   navegador passa a calcular TODAS as media queries em 1100px e
   desenha exatamente o layout do computador, reduzido para caber na
   tela. É o mesmo mecanismo do "Solicitar site para computador" do
   navegador, só que ligado por dentro do app.

   Vale só enquanto o dashboard está aberto: ao navegar para outra
   página o viewport volta ao normal, porque o pedido foi de trocar a
   visualização do dashboard, e não do app inteiro.

   O modo painel NÃO fica salvo (decisão do dono em 29/09/2026). O
   dashboard é primariamente em coluna: ele abre em coluna sempre, e o
   painel é uma olhada, não uma configuração. Guardar a escolha fazia o
   aluno sair para outro menu, voltar ao dashboard e reencontrar o
   painel, com o menu ocupando parte da tela quando ele já esperava a
   coluna de volta. Por isso o estado vive só em memória e zera ao sair
   da tela. */
let _dashView="auto";
const DASH_VIEW_LARGURA=1100;
const VIEWPORT_AUTO="width=device-width, initial-scale=1.0";

function getDashView(){ return _dashView==="pc"?"pc":"auto"; }
function setDashView(v){ _dashView=(v==="pc")?"pc":"auto"; }
/* Chamada em toda troca de página e na carga: o modo computador só
   pode estar ligado com o dashboard na tela. */
function aplicarDashView(){
  const meta=document.querySelector('meta[name="viewport"]');
  if(document.body){
    const toque=!!(window.matchMedia&&window.matchMedia("(pointer:coarse)").matches);
    document.body.classList.toggle("toque",toque);
  }
  // sair do dashboard devolve o modo coluna: o painel é uma olhada, não
  // uma configuração, e voltar já em painel surpreende o aluno
  if(STATE.pagina!=="dashboard") _dashView="auto";
  const pc=getDashView()==="pc"&&STATE.pagina==="dashboard";
  if(meta){
    const alvo=pc?("width="+DASH_VIEW_LARGURA):VIEWPORT_AUTO;
    if(meta.getAttribute("content")!==alvo) meta.setAttribute("content",alvo);
  }
  if(document.body){
    document.body.classList.toggle("dash-pc",pc);
    if(!pc) document.body.classList.remove("rail-aberto");
  }
  const btn=document.getElementById("dashViewBtn");
  if(btn){
    btn.textContent=pc?"☰ Visualizar em coluna":"⊞ Visualizar em painel";
    btn.setAttribute("aria-pressed",pc?"true":"false");
    btn.title=pc?"Volta os blocos do dashboard para uma coluna só, um embaixo do outro"
                :"Mostra os blocos do dashboard lado a lado, como no computador";
  }
}
/* O trilho de ícones abre no hover do mouse, que tela de toque não tem.
   Aqui o logo faz o papel do hover. Só vale no modo painel: fora dele o
   menu é o de sempre e o clique no logo não faz nada. */
function toggleRail(){
  if(!document.body.classList.contains("dash-pc")) return;
  document.body.classList.toggle("rail-aberto");
}

function toggleDashView(){
  setDashView(getDashView()==="pc"?"auto":"pc");
  aplicarDashView();
  window.scrollTo(0,0);
}


/* Coach e Analise do Edital sairam da barra lateral (27/12/2026). Os dois
   continuam sendo paginas inteiras, mas agora entram pelo lugar onde a
   informacao serve: o Coach a partir de Hoje e do painel, o Edital a partir
   do conteudo programatico. Como nao ha mais linha de menu para eles, cada um
   guarda de onde o aluno veio e devolve ele para la. */
let _voltarPara=null;
function abrirDe(pg){ _voltarPara=STATE.pagina; navTo(pg); }
function voltarDaPagina(){ const p=_voltarPara||"hoje"; _voltarPara=null; navTo(p); }
/* UMA PORTA PARA AS QUESTOES (27/12/2026)
   Exercicios, Revisoes e Simulados viraram abas de page-questoes. Havia 15
   lugares no app que levam o aluno direto para uma dessas telas: o chip do
   painel, os botoes da tela Hoje, o calendario, o fim de um simulado, o dia
   livre. Reescrever os 15 seria onde o defeito entraria. Entao eles continuam
   dizendo navTo("revisoes"), e quem traduz modo em tela e esta funcao.
   Ela e pura de proposito: o teste questoes-uma-porta.test.js roda ela de
   verdade, num contexto sem DOM. */
function alvoNavegacao(pg){
  const modo=!!({exercicios:1,revisoes:1,simulado:1})[pg];
  return { painel:"page-"+pg,
           pagina: modo?"page-questoes":"page-"+pg,
           nav:    "nav-"+(modo?"questoes":pg),
           aba:    modo?pg:null };
}
function navTo(pg){
  STATE.pagina=pg; save();
  const alvo=alvoNavegacao(pg);
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n=>n.classList.remove("active"));
  /* Em Questoes sao duas camadas: a pagina que contem as abas e o painel do
     modo. Fora dela as duas apontam para o mesmo elemento. */
  const pageEl=document.getElementById(alvo.pagina);
  const painelEl=document.getElementById(alvo.painel);
  const navEl=document.getElementById(alvo.nav);
  if(pageEl)   pageEl.classList.add("active");
  if(painelEl) painelEl.classList.add("active");
  if(navEl)    navEl.classList.add("active");
  document.querySelectorAll(".qst-aba").forEach(b=>{
    const on=b.dataset.page===alvo.aba;
    b.classList.toggle("on",on);
    b.setAttribute("aria-selected",String(on));
  });
  if(pg==="cronograma"){
    setCronView(STATE.cronView||"semana");
    // Mobile: aluno cai direto no card de hoje (visão semanal, semana atual)
    if(window.innerWidth<=768&&(STATE.cronView||"semana")==="semana"&&!STATE.semanaOffset) scrollAteCardHoje();
  }
  if(pg==="dashboard")  { renderMapaCalorPage("mapaGrid"); renderDashboard(); }
  if(pg==="materias")   renderMaterias();
  if(pg==="exercicios") renderExercicios();
  if(pg==="revisoes")   renderRevisoesPage();
  if(pg==="simulado")   renderSimuladoPage();
  if(pg==="hoje")       renderHoje();
  if(pg==="edital")     renderEdital();
  if(pg==="conteudo")   renderConteudo();
  if(pg==="coach")      renderCoachPage();
  if(pg==="agenda")     renderAgendaPage();
  /* aplicarDashView ANTES de fechar o menu: sair do painel devolve o
     viewport de 1100px para a largura real do aparelho, e é essa largura
     que closeSidebarMobile consulta. Na ordem inversa ele media 1100,
     concluía que não era celular e deixava o menu aberto por cima do
     conteúdo. */
  aplicarDashView();
  closeSidebarMobile();
}

function toggleSidebar(){
  const sb=document.getElementById("sidebar");
  const ov=document.getElementById("sidebarOverlay");
  sb.classList.toggle("open");
  ov.classList.toggle("open");
}
function closeSidebarMobile(){
  if(window.innerWidth<=768){
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebarOverlay").classList.remove("open");
  }
}

/* ── RENDER GERAL ── */
function _diaRG(){ const l=getLimiteConteudo(); return l?fmt(l):null; }
function updateNavBadges(){
  const hojeKey=fmt(new Date());
  // hojeBadge
  const est=STATE.dias[hojeKey]||{}, tipoHoje=STATE.inicio?tipoDoDia(hojeKey):"antes";
  const feitoHoje={conteudo:!!getDayPercepcao(hojeKey),coach:!!est.percepcao,rt:!!est.rtFeito||!!est.percepcao,ex:!!est.revisaoFeita||!!est.percepcao,mini:!!est.simuladoFeito};
  const hojeFeito=!(tipoHoje in feitoHoje)||feitoHoje[tipoHoje];
  const hojeBadgeEl=document.getElementById("hojeBadge");
  if(hojeBadgeEl) hojeBadgeEl.style.display=hojeFeito?"none":"inline-block";
  // coachNavBadge — leitura diária da Palavra do Coach
  const coachPendente=!!STATE.inicio&&STATE.coachLidoEm!==hojeKey;
  const coachNavEl=document.getElementById("coachNavBadge");
  if(coachNavEl) coachNavEl.style.display=coachPendente?"inline-block":"none";
  // revBadge — só conta blocos com tópicos disponíveis
  const _bl=buildBlocosRevisao();
  const _revDisp=_bl.filter(b=>b.estado==="disponivel"&&b.total>0).length;
  const revBadgeEl=document.getElementById("revBadge");
  if(revBadgeEl){ revBadgeEl.textContent=_revDisp; revBadgeEl.style.display=_revDisp>0?"inline-block":"none"; }
  // simBadge — percorre do inicio até hoje: mini simulados + revisão geral
  /* Vai até a prova, não até hoje: simulado liberado antes da data por
     conteúdo concluído também é pendência, e era justamente esse que não
     avisava. Data futura só conta quando o simulado já abriu e tem tópico
     estudado, senão o menu ficaria com aviso permanente. */
  let simPendente=false;
  if(STATE.inicio){
    simPendente=minisDoPlano().some(m=>{
      if((STATE.dias[m.key]||{}).simuladoFeito) return false;
      if(m.key<=hojeKey) return true;
      const bl=miniBloco(m.key); return !!bl&&!bl.isFutura&&(bl.topicos||[]).length>0;
    });
    const rgk=_diaRG();
    if(!simPendente&&rgk&&!(STATE.dias[rgk]||{}).revisaoGeralFeita){
      const rb=rgBloco(rgk);
      simPendente=rgk<=hojeKey||(!!rb&&!rb.isFutura&&(rb.topicos||[]).length>0);
    }
  }
  const simBadgeEl=document.getElementById("simBadge");
  if(simBadgeEl) simBadgeEl.style.display=simPendente?"inline-block":"none";
  // notifDot
  const notifDotEl=document.getElementById("notifDot");
  if(notifDotEl) notifDotEl.style.display=(_revDisp>0||simPendente||!hojeFeito||coachPendente)?"block":"none";
}

/* O plano vira o dia aqui. O app pode ficar aberto de um dia para o outro, no
   celular principalmente: voltar para ele também precisa virar. */
let _diaAberto="";
function virarDia(){
  const h=fmt(new Date());
  if(STATE.inicio&&garantirPlanoVivo()) save();
  _diaAberto=h;
}
function _conferirVirada(){
  if(document.hidden||!STATE.inicio||!_diaAberto||_diaAberto===fmt(new Date())) return;
  if(["hoje","cronograma","dashboard"].includes(STATE.pagina)){ renderTudo(); navTo(STATE.pagina); }
}
document.addEventListener("visibilitychange",_conferirVirada);
setInterval(_conferirVirada,60000);

function renderTudo(){
  virarDia();
  const ed=EDITAIS[STATE.prefeitura];
  const partes=STATE.concurso.split("—");
  document.getElementById("tbNome").textContent=partes[0]?.trim()||"Bússola";
  document.getElementById("tbCargo").textContent=partes[1]?.trim()||"Configure";
  // Avatar iniciais
  const iniciais=STATE.nome.split(" ").map(w=>w[0]||"").slice(0,2).join("").toUpperCase()||"🧭";
  document.getElementById("topbarAvatar").textContent=iniciais;
  // Dias para prova
  const dias=calcDiasRestantes();
  document.getElementById("diasCount").textContent=dias!==null?dias:"—";
  const provaDate=STATE.prova?parseDate(STATE.prova):null;
  document.getElementById("diasSub").textContent=STATE.prova&&STATE.prova<fmt(new Date())?`A prova foi em ${_dm(STATE.prova)}`:dias===0?"Hoje é o dia! 🎯":STATE.provaAuto&&provaDate?`Data prevista: ${_dm(STATE.prova)}`:provaDate?`${nomeDiaSemana(provaDate)} · ${provaDate.toLocaleDateString("pt-BR")}`:"Configure o concurso";
  // Streak
  const streak=calcStreak();
  document.getElementById("streakCount").textContent=streak;
  const elDias=document.querySelector(".streak-label"); if(elDias) elDias.textContent=streak===1?"dia de estudo":"dias consecutivos";
  // Saudação
  const hr=new Date().getHours();
  const saud=hr<12?"Bom dia":hr<18?"Boa tarde":"Boa noite";
  const _mt=document.getElementById("mainTitle");
  if(_mt) _mt.textContent=`${saud}! 👋`;   // o dashboard não tem mais título: a bússola ocupa o topo
  // Hoje título
  document.getElementById("hojeTitulo").textContent="🎯 Foco de Hoje";
  document.getElementById("hojeSub").textContent="Sua missão de hoje.";
  updateNavBadges();
  renderDashboard();
}

function renderDashboard(){
  const prog=calcProgresso();
  const conf=calcConfiancaMedia();
  renderBussola(prog);
  renderPainelExercicios();
  renderMapaCalorPage("mapaGrid");
  renderHabito();
  renderMedalhas();
  renderRetaFinal();
  /* O texto do Coach mora na pagina dele. Aqui fica so o pedido da analise do
     dia, que roda em segundo plano e e guardada para quando ele abrir. */
  atualizarCoachIA(montarCoachDiagnostico(prog,conf,calcRitmo(),calcProjecao(),revisoesPendentes()));
  setTimeout(checarPopupSegunda,600);
  setTimeout(checarBalaoPwa,2500);
}
/* Antes do primeiro registro o Dashboard nao tem o que medir. Em vez de cinco
   cartoes zerados, mostra o rumo, as materias que vem pela frente e uma linha
   dizendo o que aparece depois. */
function _dashSemRegistro(){
  return !Object.keys(STATE.dias||{}).some(k=>_diaFeito(k))&&!Object.keys(STATE.questoes||{}).length;
}

/* Carimba a data REAL do registro (base do gráfico "quando você estuda").
   Campo aditivo e opcional — dias antigos simplesmente não têm. */
function _carimbarRegistro(key){
  if(!STATE.dias[key]) STATE.dias[key]={};
  if(!STATE.dias[key].registradoEm) STATE.dias[key].registradoEm=fmt(new Date());
}

/* ── DASHBOARD: HÁBITO (consistência + ritmo semanal) ──
   SVG desenhado à mão (sem libs, sem build). Os cálculos vivem no engine. */
const _DOW_PLURAL=["domingos","segundas","terças","quartas","quintas","sextas","sábados"];
/* Celebra uma única vez cada marca atingida (STATE.marcosVistos sincroniza). */
function _celebrarMarco(seq){
  if(!seq) return;
  if(MARCOS_SEQUENCIA.indexOf(seq)<0) return;
  const vistos=STATE.marcosVistos||[];
  if(vistos.indexOf(seq)>=0) return;
  STATE.marcosVistos=vistos.concat([seq]); save();
  setTimeout(function(){
    showToast(`${seq} dias seguidos de estudo.`);
  },400);
}
const _MES_LONGO=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
let _habMesOffset=0;
function navegarMesHabito(dir){
  const novo=_habMesOffset+dir;
  if(novo>0) return;                     // não navega para o futuro
  _habMesOffset=novo; renderHabito();
}
/* Grade do mes. Tres leituras: estudou, faltou e o resto. Descanso, futuro e
   fora do plano ficam so com o numero, porque nenhum deles pede atencao. */
function _htmlMes(mc){
  let cels=["D","S","T","Q","Q","S","S"].map(d=>`<span class="dow">${d}</span>`).join("");
  mc.celulas.forEach(c=>{
    if(c.vazio){ cels+="<span></span>"; return; }
    const oque={feito:"você estudou",bonus:"descanso, e você estudou",falha:"sem registro",livre:"descanso",futuro:"a fazer"}[c.estado]||"fora do plano";
    const tit=c.dia+"/"+String(mc.mes+1).padStart(2,"0")+": "+oque;
    cels+=`<span class="${esc(c.estado)}${c.hoje?" hoje":""}" title="${esc(tit)}"${c.estado!=="fora"?` data-action="calCellClick" data-key="${esc(c.key)}" role="button" tabindex="0" aria-label="${esc(tit)}"`:""}>${c.dia}</span>`;
  });
  return `<div class="ds-cal">${cels}</div>
    <div class="ds-cal-leg"><span><i class="a"></i>estudou</span><span><i class="b"></i>previsto, sem registro</span></div>`;
}
/* Uma frase no lugar do grafico de barras por dia da semana: o calendario ao
   lado ja mostra a coluna de cada dia, e o que ajuda e a leitura. */
function _insightRitmo(res){
  if(!res.total) return "";
  const L=res.maiorLote;
  if(L&&L.qtd>=3){
    const d=parseDate(L.data);
    return `Você registrou ${L.qtd} dias de uma vez em ${("0"+d.getDate()).slice(-2)}/${("0"+(d.getMonth()+1)).slice(-2)}. Marcando cada dia no próprio dia, o calendário mostra seu ritmo real.`;
  }
  const top=res.dias.slice().sort((a,b)=>b.registros-a.registros)[0];
  if(!top.registros) return "";
  const em=dow=>(dow===0||dow===6?"aos ":"às ")+_DOW_PLURAL[dow];
  if(top.pct>=40) return `${top.pct}% dos seus registros caem ${em(top.dow)}. Espalhar pela semana ajuda a fixar.`;
  const zero=res.dias.find(r=>!r.registros&&!r.livre);
  if(zero) return `Seu estudo se espalha bem pela semana. Só falta aparecer ${em(zero.dow)}.`;
  return "Seu estudo se espalha bem pela semana, e é assim que a revisão rende mais.";
}
/* Bússola do rumo: agulha aponta o Norte (Aprovação) quando o aluno está
   em dia com o plano e desvia quando o conteúdo não cabe até a prova. */
/* Tres ou mais dias de estudo em branco nas ultimas duas semanas. */
function _faltouHaPouco(){
  const h=fmt(new Date()); let n=0;
  for(let i=1;i<=14;i++){ const k=_somaDias(h,-i); if(_diaPrevisto(k)&&!_diaFeito(k)&&!retornoTecnicoSemPendencia(k)) n++; }
  return n>=3;
}
function renderBussola(prog){
  const el=document.getElementById("bussolaRumo");
  if(!el) return;
  if(!STATE.inicio){ el.innerHTML=""; return; }
  const temReg=Object.keys(STATE.dias||{}).some(function(k){ return _diaFeito(k); });
  const plano=resumoDoPlano()||{faltam:0,total:0,estudados:0,antes:null,fim:null};
  const r=calcRumo(Object.assign({},plano,{aceito:STATE.prazoAceito>=plano.faltam,retomando:_faltouHaPouco(),encerrado:!!STATE.prova&&STATE.prova<fmt(new Date())}),temReg);
  const cob=calcCobertura(), dias=calcDiasRestantes(), rev=revisoesPendentes(), novo=_dashSemRegistro();
  /* Na vespera e no dia da prova o app manda descansar: nada de cobrar revisao
     nem de falar em manter o ritmo. */
  const passou=!!STATE.prova&&STATE.prova<fmt(new Date());
  const vespera=!passou&&dias!==null&&dias>=0&&dias<=1;
  const frase=r.frase;
  /* Aqui ficava "Plano cumprido, 10 de 39 dias". Era cobranca de dia perdido ao
     lado de um plano que ja absorveu a falta (27/12/2026, decisao do dono). */
  const fim=plano.total&&plano.estudados>=plano.total?["concluído","todos os tópicos"]
    :plano.faltam?["não cabe",plano.faltam===1?"1 tópico fora":plano.faltam+" tópicos fora"]
    :plano.fim?[_dm(plano.fim),plano.auto||plano.antes==null?"previsão do seu ritmo":`${plano.antes} ${plano.antes===1?"dia":"dias"} antes da prova`]:null;
  const girando=r.angulo==null;
  // Mostrador com profundidade: gradiente radial de luz + sombra interna
  // (SVG filter, porque box-shadow inset não vale para forma SVG).
  el.innerHTML=`<section class="ds-card ds-rumo bz-${r.nivel}">
    <svg class="bz-svg" viewBox="0 0 120 120" role="img" aria-label="Bússola do seu rumo de estudos">
      <defs>
        <radialGradient id="bzFace" cx="36%" cy="30%" r="80%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="58%" stop-color="#FBF6EC"/>
          <stop offset="100%" stop-color="#EAE0D1"/>
        </radialGradient>
        <filter id="bzInset" x="-30%" y="-30%" width="160%" height="160%">
          <feComponentTransfer in="SourceAlpha"><feFuncA type="table" tableValues="1 0"/></feComponentTransfer>
          <feGaussianBlur stdDeviation="2.6"/>
          <feOffset dy="1.6" result="sombra"/>
          <feFlood flood-color="#8A7757" flood-opacity=".5"/>
          <feComposite in2="sombra" operator="in"/>
          <feComposite in2="SourceAlpha" operator="in"/>
          <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge>
        </filter>
      </defs>
      <circle cx="60" cy="60" r="57" class="bz-aro"/>
      <circle cx="60" cy="60" r="54" class="bz-fundo" fill="url(#bzFace)" filter="url(#bzInset)"/>
      <text x="60" y="19" class="bz-card bz-n">N</text>
      <text x="60" y="109" class="bz-card">S</text>
      <text x="106" y="63" class="bz-card">L</text>
      <text x="14" y="63" class="bz-card">O</text>
      <g class="bz-base${girando?" bz-girando":""}" style="transform:rotate(${girando?0:r.angulo}deg)">
        <g class="bz-osc">
          <polygon points="60,22 68,60 60,54 52,60" class="bz-norte"/>
          <polygon points="60,98 52,60 60,66 68,60" class="bz-sul"/>
        </g>
      </g>
      <circle cx="60" cy="60" r="5" class="bz-pino"/>
    </svg>
    <div class="ds-rumo-txt">
      <div>
        <h1 class="ds-rumo-tit">${esc(r.tag.charAt(0)+r.tag.slice(1).toLowerCase())}</h1>
        ${vespera?"":`<p class="ds-rumo-frase">${esc(frase)}</p>`}
      </div>
      <div class="ds-rumo-acoes">
        <button type="button" class="ds-btn" data-action="navTo" data-page="hoje">Ver o dia de hoje</button>
        <button type="button" class="ds-link" data-action="abrirDe" data-page="coach">Ver análise do Coach</button>
      </div>
    </div>
    <dl class="ds-nums">
      ${novo?`<div class="ds-num"><dt>Edital</dt><dd><div class="v">${cob.total} <small>tópicos</small></div></dd></div>`:`${fim?`<div class="ds-num"><dt>Fim do conteúdo</dt><dd><div class="v${/^\d/.test(fim[0])?"":" txt"}">${fim[0]}</div>
        <div class="s">${fim[1]}</div></dd></div>`:""}
      <div class="ds-num"><dt>Edital estudado</dt><dd><div class="v">${cob.pct}%</div>
        <div class="ds-barra"><i style="width:${cob.pct}%"></i></div>
        <div class="s">${cob.cobertos} de ${cob.total} tópicos</div></dd></div>`}
      ${dias!==null?`<div class="ds-num"><dt>Prova</dt><dd><div class="v${passou||dias===0?" txt":""}">${passou?"encerrada":dias===0?"hoje":`${dias} <small>${dias===1?"dia":"dias"}</small>`}</div>
        <div class="s">${parseDate(STATE.prova).toLocaleDateString("pt-BR")}</div></dd></div>`:""}
    </dl>
    ${rev&&!vespera?`<div class="ds-aviso"><span><b>${rev===1?"1 revisão pendente":rev+" revisões pendentes"}</b></span>
      <button type="button" class="ds-link" data-action="navTo" data-page="revisoes">Fazer agora</button></div>`:""}
  </section>`;
}


/* CONQUISTAS. Icones da Lucide (licenca ISC), traco unico, um por familia.
   XP, niveis e o pop-up de nivel sairam em 27/12/2026: o XP premiava a nota que
   o aluno dava a si mesmo e ignorava as questoes. */
const _CONQ_ICO={
  "Constância":'<path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/>',
  "Edital":'<path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/>',
  "Domínio":'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  "Revisão":'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  "Simulado":'<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  "Retorno":'<path d="m8 11 2 2 4-4"/><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  "Volume":'<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',
  "Resiliência":'<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/>'
};
/* Nome que o aluno le, quando o da familia e jargao interno. */
const _CONQ_NOME={"Volume":"Mês cheio","Retorno":"Retorno Técnico","Resiliência":"Retomada"};
const _conqIco=(fam,tem)=>`<span class="ds-ic${tem?" tem":""}" aria-hidden="true"><svg viewBox="0 0 24 24">${_CONQ_ICO[fam]||""}</svg></span>`;
const _conqUn=m=>(m.id.indexOf("cob")===0||m.id==="pont70")?"%":"";
/* Constancia mede o recorde e Mes cheio mede o melhor mes. Dizer "voce esta em
   14" com a sequencia zerada logo acima parecia erro. */
function _conqOnde(m){
  const v=esc(m.valor)+_conqUn(m);
  return m.familia==="Constância"?`Seu recorde é ${v}.`:m.familia==="Volume"?`Seu melhor mês teve ${v}.`:`Você está em ${v}.`;
}
function renderMedalhas(){
  const el=document.getElementById("dashMedalhas");
  if(!el) return;
  if(!STATE.inicio){ el.innerHTML=""; return; }
  if(_dashSemRegistro()){
    el.innerHTML=`<section class="ds-card ds-vazio"><p>Suas questões, sua constância e suas conquistas aparecem aqui depois do primeiro dia de estudo.</p></section>`;
    return;
  }
  const m=calcMedalhas(calcCobertura().pct), fams=[];
  m.medalhas.forEach(x=>{ let f=fams.find(y=>y.nome===x.familia); if(!f) fams.push(f={nome:x.familia,itens:[]}); f.itens.push(x); });
  el.innerHTML=`<section class="ds-card">
    <div class="ds-head"><h2>Conquistas</h2><span class="ds-conta">${m.conquistadas} de ${m.total}</span></div>
    <div class="ds-conqs">${fams.map(f=>{
      const ok=f.itens.filter(x=>x.ok).length, prox=f.itens.find(x=>!x.ok), alvo=prox||f.itens[f.itens.length-1];
      return `<button type="button" class="ds-conq${ok?" tem":""}" data-action="verMedalha" data-id="${esc(alvo.id)}">
        ${_conqIco(f.nome,ok)}
        <span><span class="ds-conq-t">${esc(_CONQ_NOME[f.nome]||f.nome)}<span class="ds-degraus" role="img" aria-label="${ok} de ${f.itens.length}">${f.itens.map((x,i)=>`<i${i<ok?' class="on"':""}></i>`).join("")}</span></span>
        <span class="ds-conq-s">${prox?`Meta: ${esc(prox.desc.charAt(0).toLowerCase()+prox.desc.slice(1))}.${prox.meta>1?" "+_conqOnde(prox):""}`:"Completa"}</span></span>
      </button>`;
    }).join("")}</div>
  </section>`;
}
function fecharMedalhaPopup(){ const el=document.getElementById("medalhaPopup"); if(el) el.remove(); }
function _mdPopup(corpo){
  fecharMedalhaPopup();
  const ov=document.createElement("div");
  ov.className="ps-overlay"; ov.id="medalhaPopup";
  ov.innerHTML=`<div class="ps-card md-pop">${corpo}
    <button class="ps-depois" type="button" data-action="fecharMedalhaPopup">Fechar</button>
  </div>`;
  document.body.appendChild(ov);
}
function _mdBarra(pct){
  return `<div class="md-pop-barra"><div class="md-pop-fill" style="width:${Math.max(0,Math.min(100,pct))}%"></div></div>`;
}
function verMedalha(id){
  const m=calcMedalhas(calcCobertura().pct).medalhas.find(function(x){ return x.id===id; });
  if(!m) return;
  const pct=m.meta>0?Math.round(100*Math.min(m.valor,m.meta)/m.meta):0;
  const estado=m.ok
    ? `<div class="md-pop-ok">Conquistada</div>`
    : `<div class="md-pop-falta">${_conqOnde(m)}</div>`;
  _mdPopup(`
    ${_conqIco(m.familia,m.ok)}
    <div class="ps-titulo">${esc(m.nome)}</div>
    <p class="ps-frase">${esc(m.desc)}</p>
    ${_mdBarra(pct)}${estado}`);
}
/* ── PAINEL DE EXERCÍCIOS ──────────────────────────────────────────
   Compila o que o menu Exercícios registra. Duas leituras lado a lado:
   QUANTO O ALUNO ACERTA (o anel, com o percentual no centro) e QUANTO ELE
   TREINA (as barras por dia). Uma sem a outra engana: 90% de acerto em cinco
   questões não é domínio, e 200 questões por dia com 40% de acerto é esforço
   no lugar errado.

   O anel é um medidor de uma medida só, e não um gráfico de pizza: o número
   grande no meio é a informação, o anel é a régua. Por isso são dois arcos e
   não seis fatias.

   Verde e vermelho aqui não são cores de série, são estado: certo e errado. É
   a mesma escala das estrelas, do mapa de calor e da cobertura, então o aluno
   já sabe lê-la sem legenda nova. */
let _exPeriodo="7";

function exSetPeriodo(p){ _exPeriodo=p||"7"; renderPainelExercicios(); }

function _anelDesempenho(pct,total){
  /* Verde e acerto, coral e erro, sempre. Quem julga e o numero no meio. */
  const R=54, C=2*Math.PI*R, ac=(pct/100)*C;
  return `<svg viewBox="0 0 130 130" role="img" aria-label="${pct}% de acertos em ${total} questões">
    <circle cx="65" cy="65" r="${R}" fill="none" stroke="${pct<100?"#FF5E3A":"#1C7A4B"}" stroke-width="12"/>
    <circle cx="65" cy="65" r="${R}" fill="none" stroke="#1C7A4B" stroke-width="12" stroke-dasharray="${ac.toFixed(1)} ${(C-ac).toFixed(1)}" transform="rotate(-90 65 65)"/>
    <text x="65" y="69" class="num" text-anchor="middle">${pct}%</text>
    <text x="65" y="86" class="lbl" text-anchor="middle">de acerto</text>
  </svg>`;
}
function _barrasPorDia(serie){
  const max=Math.max(1,...serie.map(d=>d.n)), longo=serie.length>12;
  return `<div class="ds-cols${longo?" longo":""}" role="img" aria-label="Questões respondidas por dia nos últimos ${serie.length} dias">${serie.map(d=>{
    const t=`${d.n} ${d.n===1?"questão":"questões"} em ${d.rotulo}${d.n?`, ${Math.round((d.ok/d.n)*100)}% de acerto`:""}`;
    return `<div class="ds-col${d.hoje?" hoje":""}" title="${esc(t)}"><span class="n">${d.n||""}</span><span class="t">${d.n?`<i style="height:${Math.max(3,Math.round((d.n/max)*100))}%"></i>`:""}</span><span class="d">${longo?d.rotulo.slice(0,2):d.hoje?"Hoje":esc(d.dow)}</span></div>`;
  }).join("")}</div>`;
}

function renderPainelExercicios(){
  const el=document.getElementById("painelExercicios");
  if(!el) return;
  if(!STATE.prefeitura||!STATE.inicio||_dashSemRegistro()){ el.innerHTML=""; return; }
  let r=null; try{ r=calcExercicios(_exPeriodo); }catch(e){}
  if(!r) { el.innerHTML=""; return; }
  if(!r.temDados){
    el.innerHTML=`<section class="ds-card"><div class="ds-head"><h2>Questões</h2></div>
      <div class="ds-vazio"><p>Você ainda não respondeu nenhuma questão. É o acerto nelas que mostra o que você domina de verdade.</p>
      <button type="button" class="ds-btn" data-action="navTo" data-page="exercicios">Responder questões</button></div></section>`;
    return;
  }
  const chip=(v,t)=>`<button type="button" class="ds-chip${_exPeriodo===v?" on":""}" data-action="exSetPeriodo" data-p="${v}" aria-pressed="${_exPeriodo===v}">${t}</button>`;
  const q=n=>n===1?"questão":"questões";
  const quando={hoje:"hoje",7:"nos últimos 7 dias",30:"nos últimos 30 dias",sempre:"desde o início"}[_exPeriodo];
  const total=r.acertos+r.erros;
  /* Sem nada na janela o grafico seria uma fileira de tracos. A frase ocupa
     menos e diz o que fazer. */
  if(!total&&!r.serie.some(d=>d.n)){
    el.innerHTML=`<section class="ds-card"><div class="ds-head meio"><h2>Questões</h2>
      <div class="ds-chips" role="group" aria-label="Período">${chip("hoje","Hoje")}${chip("7","7 dias")}${chip("30","30 dias")}${chip("sempre","Sempre")}</div></div>
      <div class="ds-vazio"><p>Nenhuma questão respondida ${quando}.</p>
      <button type="button" class="ds-btn" data-action="navTo" data-page="exercicios">Responder questões</button></div></section>`;
    return;
  }
  el.innerHTML=`<section class="ds-card">
    <div class="ds-head meio"><h2>Questões</h2>
      <div class="ds-chips" role="group" aria-label="Período">${chip("hoje","Hoje")}${chip("7","7 dias")}${chip("30","30 dias")}${chip("sempre","Sempre")}</div></div>
    <div class="ds-quest">
      <div class="ds-anel">${total
        ?`${_anelDesempenho(r.pct,total)}<ul class="ds-leg"><li><i></i><span><b>${r.acertos}</b> ${r.acertos===1?"certa":"certas"}</span></li><li class="e"><i></i><span><b>${r.erros}</b> ${r.erros===1?"errada":"erradas"}</span></li></ul>`
        :`<p class="ds-pe" style="margin:0">Nenhuma questão respondida ${quando}.</p>`}</div>
      <div class="ds-dias">${_barrasPorDia(r.serie)}
        <div class="ds-pe"><b>${r.mediaDiaria} ${q(r.mediaDiaria)} por dia</b> na última semana${r.variacao===null?"":r.variacao===0?", igual à anterior":`, ${Math.abs(r.variacao)}% ${r.variacao>0?"a mais":"a menos"} que na anterior`}.</div>
      </div>
    </div>
  </section>`;
}

function renderHabito(){
  const el=document.getElementById("dashConstancia");
  if(!el) return;
  if(!STATE.inicio||_dashSemRegistro()){ el.innerHTML=""; return; }
  const mc=calcMesConsistencia(_habMesOffset), r=calcHeatmapConsistencia(12).resumo, mk=calcMarcos(r.sequencia,r.recorde);
  const d=n=>n===1?"dia":"dias", alvo=r.recordeAnterior||0, mes=_MES_LONGO[mc.mes], mesAnt=_MES_LONGO[(mc.mes+11)%12], me=mc.resumo;
  const seq=!r.sequencia?"Um dia registrado já começa a sequência."
    :r.sequencia>=alvo?"É a sua maior sequência até agora."
    :`Seu recorde é ${alvo} ${d(alvo)}.`;
  const escudo=r.escudoUsado?"Uma falta por mês não zera a sequência, e a deste mês já foi usada.":"Uma falta por mês não zera a sequência.";
  const seta=x=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${x}"/></svg>`;
  const ins=r.sequencia?_insightRitmo(calcRitmoSemanal()):"";
  el.innerHTML=`<section class="ds-card">
    <div class="ds-head meio"><h2>Constância</h2>
      <div class="ds-mes"><button type="button" data-action="navegarMesHabito" data-dir="-1" aria-label="Mês anterior">${seta("m15 18-6-6 6-6")}</button><span>${mes} de ${mc.ano}</span><button type="button" data-action="navegarMesHabito" data-dir="1" aria-label="Próximo mês"${_habMesOffset>=0?" disabled":""}>${seta("m9 18 6-6-6-6")}</button></div></div>
    <div class="ds-const">
      <div>${_htmlMes(mc)}</div>
      <div class="ds-lado">
        <div class="ds-dado"><div class="v">${r.sequencia} <small>${d(r.sequencia)} ${r.sequencia===1?"seguido":"seguidos"}</small></div>
          <p>${seq}${r.sequencia&&mk.proximo?` Faltam ${mk.faltam} para chegar a ${mk.proximo}.`:""}</p><p>${escudo}</p></div>
        <div class="ds-dado"><div class="v">${me.estudados} <small>${d(me.estudados)} de estudo em ${mes}</small></div>
          ${me.mesAnterior?`<p>Foram ${me.mesAnterior} ${me.mesFechado?`em ${mesAnt}`:`no mesmo período de ${mesAnt}`}.</p>`:""}${ins?`<p>${ins}</p>`:""}</div>
      </div>
    </div>
  </section>`;
  _celebrarMarco(r.sequencia);
}

/* ── COACH COM IA (redação) ──
   O motor de regras continua diagnosticando (montarCoachDiagnostico coleta
   APENAS números e nomes de matérias já calculados); a IA apenas redige.
   Fallback garantido: sem URL, sem rede, sem login, file:// ou erro ->
   buildCoachHtml segue com o texto de regras. */
function montarCoachDiagnostico(prog,conf,ritmo,projecao,totalRev){
  const materias=calcMateriasStats();
  const cob=calcCobertura(), det=calcProgressoDetalhado(), pl=resumoDoPlano();
  const atras=materias.filter(m=>m.prog>0&&m.prog<cob.pct-10).sort((a,b)=>b.peso-a.peso).slice(0,2)
    .map(m=>({nome:m.nome,peso:m.peso,progPct:m.prog,confPct:m.conf,dominioPct:m.dominio}));
  // Risco = peso alto com pouco domínio (confiança já pesada pela cobertura)
  const fracas=materias.filter(m=>m.prog>0&&m.dominio<50).sort((a,b)=>(100-a.dominio)*a.peso<(100-b.dominio)*b.peso?1:-1).slice(0,2)
    .map(m=>({nome:m.nome,peso:m.peso,confPct:m.conf,dominioPct:m.dominio,topicosVistos:m.avaliados,topicosTotal:m.totalTop}));
  return {
    nome:(STATE.nome||"").split(" ")[0]||"Candidato",
    concurso:(EDITAIS[STATE.prefeitura]||{}).nome||"",
    diasRestantes:calcDiasRestantes(),
    /* O plano se refaz com a falta, entao "aderencia" e quanto do edital cabe
       nele. Mandar os dias do calendario faria a IA cobrar o que ja foi absorvido. */
    aderenciaPct:pl&&pl.total?Math.round(100*(pl.total-pl.faltam)/pl.total):prog,
    ritmo:ritmo&&ritmo.emoji==="🟢"?"acima do planejado":ritmo&&ritmo.emoji==="🟡"?"moderado":"abaixo do planejado",
    diasConcluidos:det.done, diasEsperados:det.done,
    sequenciaDias:calcStreak(),
    topicosCobertos:cob.cobertos, totalTopicos:cob.total, coberturaPct:cob.pct,
    confiancaMediaPct:conf,
    revisoesPendentes:totalRev,
    diasSemRegistro:0,   // dia perdido volta para a fila: não há o que cobrar
    materiasAtrasadas:atras, materiasFracas:fracas,
    recuperacaoAtiva:false
  };
}
let _coachIABusy=false;
async function atualizarCoachIA(diag){
  if(!COACH_IA_URL||!STATE.inicio||_coachIABusy) return;
  if(typeof location!=="undefined"&&location.protocol==="file:") return;
  const hoje=fmt(new Date());
  if(STATE.coachIA&&STATE.coachIA.data===hoje&&STATE.coachIA.texto) return; // cache do dia
  if(!Object.values(STATE.dias).some(d=>d.percepcao)) return; // onboarding fica com o guia de regras
  if(typeof firebase==="undefined"||!firebase.auth||!firebase.auth().currentUser) return;
  _coachIABusy=true;
  try{
    const token=await firebase.auth().currentUser.getIdToken();
    const resp=await fetch(COACH_IA_URL,{method:"POST",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
      body:JSON.stringify(diag)});
    if(resp.ok){
      const d=await resp.json();
      if(d&&d.texto){ STATE.coachIA={texto:String(d.texto).slice(0,2500),data:hoje}; save(); renderTudo(); }
    }
  }catch(e){ /* silencioso: o texto de regras permanece */ }
  _coachIABusy=false;
}
function getCoachIAHtml(){
  const c=STATE.coachIA;
  if(!c||!c.texto||c.data!==fmt(new Date())) return null;
  const pars=String(c.texto).split(/\n+/).map(s=>s.trim()).filter(Boolean);
  if(!pars.length) return null;
  return pars.map((p,i)=>`<p style="margin:0 0 ${i<pars.length-1?".8rem":"0"}">${esc(p)}</p>`).join("");
}

/* Gera o HTML da análise do Coach — usado no Dashboard (painel) e na
   página "Palavra do Coach" (menu Recursos). */
/* Aviso de cobertura do edital.
   Antes, quando a data da prova nao comportava todos os topicos, o excedente
   era descartado em silencio e o aluno estudava sem saber que nao zeraria o
   edital. Agora o sistema diz na cara: quanto cobre, o que fica de fora e o
   que fazer. Fonte dos numeros: calcCoberturaEdital() no engine. */
function _dm(iso){ try{ return parseDate(iso).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}); }catch(e){ return iso; } }

/* Linha de marcos do plano. O dono nao encontrava a data da Revisao Geral em
   lugar nenhum: ela existia no motor, mas nunca era escrita na tela. */
/* A data da prova e escolhida pelo aluno nas certificacoes; nos concursos ela
   vem do edital. So faz sentido sugerir antecipacao no primeiro caso. */
function _provaEhEscolhidaPeloAluno(){
  const ed=EDITAIS[STATE.prefeitura];
  return !!(ed&&!ed.dataProva);
}

/* Sugestao de antecipar a prova.
   Terminar cedo deixou de ser efeito colateral: virou informacao acionavel. */
function getSugestaoAntecipacaoHtml(){
  if(typeof calcAntecipacao!=="function") return "";
  if(!_provaEhEscolhidaPeloAluno()) return "";
  let a=null; try{ a=calcAntecipacao(); }catch(e){}
  if(!a||!a.podeAntecipar) return "";
  return `<div style="margin:0 0 .8rem;font-size:.85rem;color:#14532d;background:rgba(34,197,94,.08);border:1px solid rgba(34,197,94,.28);border-radius:8px;padding:.6rem .8rem;line-height:1.45">
    <strong>🎯 Você pode marcar a prova mais cedo.</strong>
    <p style="margin:.35rem 0 .15rem">No ritmo atual, o conteúdo termina em <strong>${_dm(a.fimConteudo)}</strong>, com <strong>${a.semanasFolga} semana(s)</strong> de sobra antes da Revisão Geral.</p>
    <p style="margin:.15rem 0 0">Mantendo o método, a prova poderia ser já em <strong>${_dm(a.provaMinima)}</strong>. Se preferir manter a data atual, esse tempo vira reforço com questões, o que também é bom.</p>
  </div>`;
}

function getMarcosHtml(){
  if(!STATE.prova||!STATE.inicio||STATE.prova<fmt(new Date())) return "";
  let lim=null; try{ lim=getLimiteConteudo(); }catch(e){}
  if(!lim) return "";
  const rg=fmt(lim);
  /* O dia em que o conteudo termina de verdade, e nao a vespera da Revisao Geral. */
  const pl=resumoDoPlano(), feito=pl&&pl.estudados>=pl.total;
  return `<p style="margin:0 0 .7rem;font-size:.78rem;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:.45rem .7rem">
    📌 <strong>Marcos do plano:</strong> ${feito?"conteúdo concluído":pl&&pl.fim?`conteúdo até <strong>${_dm(pl.fim)}</strong>`:"conteúdo até a Revisão Geral"} ·
    Revisão Geral em <strong>${_dm(rg)}</strong> ·
    prova em <strong>${_dm(STATE.prova)}</strong>.
    Entre a Revisão Geral e a prova só há exercícios e treino.</p>`;
}

function fmtHoras(v){
  const H=Math.floor(v), M=Math.round((v-H)*60);
  if(!H) return M+" minutos";
  return M?`${H}h${String(M).padStart(2,"0")}min`:`${H}h`;
}

/* Aviso de cobertura do edital.
   Texto curto de proposito: e um alerta de decisao, nao um relatorio.
   Sem travessao (regra do projeto). Passe semTitulo=true quando o container
   ja tiver titulo proprio, como no pop-up. */
function getAvisoCoberturaHtml(cPronta,semTitulo){
  if(typeof calcCoberturaEdital!=="function") return "";
  let c=cPronta; if(!c){ try{ c=calcCoberturaEdital(); }catch(e){ return ""; } }
  if(!c||c.cobre||!c.total) return "";
  const pct=Math.round((c.agendados/c.total)*100);
  const fora=c.materias.map(m=>
    `<li style="margin:.1rem 0">${esc(m.nome)}: <strong>${m.agendados===0?"todos os "+m.total:m.faltam+" de "+m.total}</strong></li>`
  ).join("");
  const sg=c.sugestoes||{};
  const saidas=[];
  if(sg.horas&&sg.horas.basta)
    saidas.push(`<li style="margin:.1rem 0"><strong>${fmtHoras(c.horasNecessarias)} por dia</strong>, em vez de ${fmtHoras(sg.horas.atuais)}. Resolve sozinho.</li>`);
  if(sg.diasLivres&&sg.diasLivres.atuais>0&&sg.diasLivres.ganho>0)
    saidas.push(`<li style="margin:.1rem 0"><strong>Menos descanso</strong> (hoje ${sg.diasLivres.atuais}): abre ${sg.diasLivres.ganho} vagas${sg.diasLivres.resolve?", e resolve":`, ainda faltam ${c.faltam-sg.diasLivres.ganho}`}.</li>`);
  if(sg.prazo)
    saidas.push(`<li style="margin:.1rem 0"><strong>Mais prazo</strong>: cerca de ${sg.prazo.semanasAMais} semana(s).</li>`);
  const titulo=semTitulo?"":`<strong>⚠️ Este prazo não cobre o edital.</strong><br>`;
  return `<div style="margin:0 0 .8rem;font-size:.85rem;color:#7c2d12;background:rgba(234,88,12,.07);border:1px solid rgba(234,88,12,.25);border-radius:8px;padding:.6rem .8rem;line-height:1.45">
    ${titulo}Cabem <strong>${c.agendados} de ${c.total}</strong> tópicos (${pct}%) até a Revisão Geral, em <strong>${c.limiteConteudo?_dm(c.limiteConteudo):"7 dias antes da prova"}</strong>.
    <p style="margin:.5rem 0 .15rem"><strong>Ficam de fora:</strong></p>
    <ul style="margin:0 0 0 1.1rem;padding:0">${fora}</ul>
    <p style="margin:.5rem 0 .15rem"><strong>Como resolver:</strong></p>
    <ul style="margin:0 0 0 1.1rem;padding:0">${saidas.join("")}</ul>
  </div>`;
}

function buildCoachHtml(prog, conf, ritmo, projecao, totalRev){
  if(!STATE.inicio){
    return `<span style="color:#94a3b8">Configure sua certificação para ativar o Coach Bússola.</span>`;
  }

  const diasRestantes=calcDiasRestantes();
  const streak=calcStreak();
  const materias=calcMateriasStats();
  const overallProg=prog;

  // ── Diagnóstico por matéria ──────────────────────────────────────
  const atrasadas=materias.filter(m=>m.prog>0&&m.prog<overallProg-10).sort((a,b)=>(b.peso-a.peso));
  const fracos=materias.filter(m=>m.conf<50&&m.conf>0).sort((a,b)=>(a.conf-b.conf));
  const adiantadas=materias.filter(m=>m.prog>overallProg+10).sort((a,b)=>(b.prog-a.prog));

  // ── Bloco 1: Situação Geral ────────────────────────────────────
  const temSessoes=Object.values(STATE.dias).some(d=>d.percepcao);
  let situacaoEmoji, situacaoTxt;
  if(!temSessoes){
    situacaoEmoji="🆕"; situacaoTxt="Nenhuma sessão registrada ainda";
  } else if(ritmo.emoji==="🟢"){ situacaoEmoji="🟢"; situacaoTxt="Plano em dia"; }
  else if(ritmo.emoji==="🟡"){ situacaoEmoji="🟡"; situacaoTxt="Ritmo moderado"; }
  else { situacaoEmoji="🔴"; situacaoTxt="Prazo curto para o edital"; }

  const det=calcProgressoDetalhado();
  const cob=calcCobertura();

  // ── Monta parágrafo de assessoria ─────────────────────────────
  let html=`<div class="coach-text">`;

  /* O aviso de cobertura vem ANTES da ramificacao, de proposito.
     Estava dentro de dois dos tres ramos e nao aparecia no terceiro — por isso
     um plano de 30 dias com 1h/dia passava sem alerta nenhum. */
  html+=getMarcosHtml();
  html+=getAvisoCoberturaHtml();
  html+=getSugestaoAntecipacaoHtml();

  if(!temSessoes){
    const primeiroNome=STATE.nome.split(" ")[0]||"Candidato";
    const topPeso=materias.slice().sort((a,b)=>b.peso-a.peso).slice(0,3);
    html+=`<p style="margin:0 0 .7rem">Olá, <strong>${esc(primeiroNome)}</strong>! Seu plano está configurado para <strong>${diasRestantes!==null?diasRestantes+" dias":"?"} de preparação</strong>. Bem-vindo à <strong>Bússola de Estudos</strong> — veja como a ferramenta funciona:</p>`;
    html+=`<p style="margin:0 0 .5rem;font-size:.83rem;color:#1e40af;font-weight:600;border-left:3px solid #3b82f6;padding-left:.6rem">🎯 Hoje — sua missão diária</p>`;
    html+=`<p style="margin:0 0 .6rem;font-size:.82rem;color:#475569;padding-left:.9rem">A aba <strong>Hoje</strong> mostra o tópico do dia, permite avaliar sua confiança com ⭐ estrelas e marca a sessão como concluída. O ícone <span style="color:#ef4444">!</span> no menu desaparece ao concluir.</p>`;
    html+=`<p style="margin:0 0 .5rem;font-size:.83rem;color:#065f46;font-weight:600;border-left:3px solid #22c55e;padding-left:.6rem">📅 Cronograma — o Método Bússola (5+1+1)</p>`;
    html+=`<p style="margin:0 0 .6rem;font-size:.82rem;color:#475569;padding-left:.9rem">5 dias de conteúdo → 1 <strong>Retorno Técnico</strong> (reavalie a confiança por tópico) → 1 <strong>Exercícios de Revisão</strong> (pratique questões). A cada 3 ciclos, um <strong>Mini Simulado</strong> é inserido automaticamente.</p>`;
    html+=`<p style="margin:0 0 .5rem;font-size:.83rem;color:#78350f;font-weight:600;border-left:3px solid #f59e0b;padding-left:.6rem">🔄 Revisões — ciclos de consolidação</p>`;
    html+=`<p style="margin:0 0 .6rem;font-size:.82rem;color:#475569;padding-left:.9rem">A cada ciclo de Exercícios concluído, um ciclo de revisão é liberado. Registre os exercícios para desbloqueios em cascata. O <strong>Dashboard</strong> rastreia cobertura e confiança por matéria.</p>`;
    const topStr=topPeso.map(m=>`<strong>${m.nome}</strong> (${m.peso}%)`).join(", ");
    html+=`<p style="margin:0;font-size:.82rem;color:#475569">Para começar: acesse <strong>Hoje</strong>, leia o edital, avalie com as estrelas e siga o cronograma. Priorize: ${topStr}.</p>`;
  } else if(getCoachIAHtml()){
    // ── Redação da IA (diagnóstico continua vindo do motor de regras) ──
    html+=getCoachIAHtml();
    html+=`<p style="margin:.8rem 0 0;font-size:.68rem;color:#94a3b8">✦ Redigido com IA a partir dos seus números de hoje</p>`;
  } else {
    // ── Parágrafo 1: situação geral ────────────────────────────
    let p1="";
    const pl=resumoDoPlano(), fimStr=!pl||!pl.fim||pl.estudados>=pl.total?"":pl.auto||pl.antes==null?`O conteúdo termina em <strong>${_dm(pl.fim)}</strong>. `
      :`O conteúdo termina <strong>${pl.antes} ${pl.antes===1?"dia":"dias"} antes da prova</strong>. `;
    const nomeUsuario=STATE.nome.split(" ")[0]||"Candidato";
    const diasStr=diasRestantes!==null?STATE.prova<fmt(new Date())?"":diasRestantes===0?" A prova é hoje.":` ${diasRestantes===1?"Falta":"Faltam"} <strong>${diasRestantes} ${diasRestantes===1?"dia":"dias"}</strong> para a prova.`:"";
    if(ritmo.emoji==="🟢"){
      p1=`<strong>${esc(nomeUsuario)}</strong>, seu plano está em dia. ${fimStr}Até aqui são <strong>${det.done} ${det.done===1?"dia":"dias"}</strong> de estudo.${diasStr}`;
    } else if(ritmo.emoji==="🟡"){
      p1=`<strong>${esc(nomeUsuario)}</strong>, dá tempo, com pouca folga. ${fimStr}Até aqui são <strong>${det.done} ${det.done===1?"dia":"dias"}</strong> de estudo.${diasStr}`;
    } else {
      p1=`<strong>${esc(nomeUsuario)}</strong>, no ritmo atual <strong>${Math.abs(projecao||0)} tópicos</strong> não cabem até a prova.${diasStr} A tela Hoje mostra as saídas: mais tempo por dia, outra data ou deixar os tópicos em que você já vai bem por último.`;
    }
    if(STATE.prova&&STATE.prova<fmt(new Date())) p1=`<strong>${esc(nomeUsuario)}</strong>, sua prova foi em <strong>${_dm(STATE.prova)}</strong>. Conte na tela Hoje como foi e monte o próximo plano.`;
    else if(streak>1) p1+=` Você mantém uma sequência de <strong>${streak} dias consecutivos</strong> de estudo — ótima consistência.`;
    html+=`<p style="margin:0 0 .8rem">${p1}</p>`;

    // ── Parágrafo 2: cobertura e confiança ─────────────────────
    let p2="";
    if(cob.cobertos>0){
      const confTexto=conf>=80?"boa segurança no que já viu":conf>=60?"segurança razoável, com margem para crescer":conf>=40?"segurança moderada, os exercícios precisam de mais atenção":"segurança baixa, revise antes de avançar";
      const domGeral=calcDominio(conf,cob.pct).dominio;
      p2=`Você cobriu <strong>${cob.cobertos} de ${cob.total} tópicos</strong> do edital (${cob.pct}%). A confiança média de <strong>${conf}%</strong> mostra ${confTexto}, mas ela vale só sobre o conteúdo já estudado. Pesando pela cobertura, seu domínio real do edital hoje é de <strong>${domGeral}%</strong>.`;
    }
    if(p2) html+=`<p style="margin:0 0 .8rem;font-size:.87rem;color:#334155">${p2}</p>`;

    // ── Parágrafo 3: diagnóstico de matérias ───────────────────
    let p3="";
    const matAtrasadas=materias.filter(m=>m.prog>0&&m.prog<cob.pct-10).sort((a,b)=>b.peso-a.peso);
    const matFracas=materias.filter(m=>m.prog>0&&m.dominio<50).sort((a,b)=>((100-a.dominio)*a.peso<(100-b.dominio)*b.peso?1:-1));
    const matOk=materias.filter(m=>m.prog>=cob.pct-5);
    if(matAtrasadas.length>0){
      const lista=matAtrasadas.slice(0,2).map(m=>`<strong>${m.nome}</strong> (peso ${m.peso}%, ${cob.pct-m.prog}% abaixo da média)`).join(" e ");
      p3+=`As matérias que precisam de atenção são ${lista}. `;
    }
    if(matFracas.length>0){
      const lista=matFracas.slice(0,2).map(m=>`<strong>${m.nome}</strong> (domínio ${m.dominio}%, ${m.avaliados} de ${m.totalTop} tópicos)`).join(" e ");
      p3+=`Domínio baixo do edital em ${lista}. Vale reforçar com exercícios no dia de Retorno Técnico e avançar nos tópicos que faltam. `;
    }
    if(!matAtrasadas.length&&!matFracas.length&&matOk.length>0){
      p3=`Todas as matérias estudadas estão no ritmo. Continue avançando no conteúdo sistematicamente.`;
    }
    if(p3) html+=`<p style="margin:0 0 .8rem;font-size:.87rem;color:#334155">${p3}</p>`;

    // ── Parágrafo 4: ação recomendada ──────────────────────────
    let p4="";
    if(totalRev>0){
      p4=`🔔 Há <strong>${totalRev} revisão(ões) pendentes</strong>. Acesse a aba <strong>Revisões</strong> para consolidar o conteúdo já estudado — a revisão espaçada é fundamental para fixação.`;
    } else if(matAtrasadas.length>0){
      const top=matAtrasadas[0];
      p4=`💡 Recomendo dedicar a sessão de hoje a <strong>${top.nome}</strong> (${top.peso}% ${usaPrioridadeEditorial()?"de prioridade de estudo":"do edital"}). Avance ${Math.min(5,top.peso)}% desta semana para reequilibrar o cronograma.`;
    } else if(matFracas.length>0){
      const top=matFracas[0];
      p4=`💡 Use o próximo <strong>Retorno Técnico</strong> para reforçar <strong>${top.nome}</strong> com exercícios práticos. Meta: elevar o domínio de ${top.dominio}% para 60%+.`;
    } else if(diasRestantes!==null&&diasRestantes>0&&diasRestantes<30){
      p4=`🏁 Você está na reta final. Com ${diasRestantes} dias, foque em <strong>simulados cronometrados</strong> e revisões dos tópicos de maior peso.`;
    } else if(projecao!==null&&projecao<0){
      p4=`O prazo atual deixa <strong>${Math.abs(projecao)} tópicos</strong> de fora. Escolha na tela <strong>Hoje</strong> como quer seguir.`;
    } else {
      p4=`✅ Tudo em ordem por hoje. Continue no ritmo, registre sua sessão ao final do dia e mantenha a sequência.`;
    }
    if(p4) html+=`<p style="margin:0;font-size:.87rem;color:#334155">${p4}</p>`;
  }

  html+=`</div>`;
  return html;
}

/* ── PÁGINA EXPORTAR PARA AGENDA ── */
function _agendaSegundaAtual(){
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const dow=hoje.getDay();
  const seg=new Date(hoje); seg.setDate(seg.getDate()+(dow===0?-6:1-dow));
  return seg;
}
function renderAgendaPage(){
  const el=document.getElementById("agendaConteudo");
  if(!el) return;
  if(!STATE.inicio){
    el.innerHTML=`<div style="text-align:center;padding:3rem 1rem;color:var(--gray-400)"><div style="font-size:2rem;margin-bottom:.5rem">📅</div><div style="font-weight:700;color:var(--gray-600)">Configure seu concurso primeiro</div><div style="font-size:.83rem">O calendário é gerado a partir do seu cronograma.</div></div>`;
    return;
  }
  const hora=STATE.agendaHora||"19:00";
  const seg=_agendaSegundaAtual();
  const fim=new Date(seg); fim.setDate(fim.getDate()+6);
  const {eventos}=buildAgendaSemanaICS(fmt(seg),hora);
  const nomes=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
  const lista=eventos.length
    ?eventos.map(ev=>{const d=parseDate(ev.k);return`<div style="display:flex;gap:.7rem;align-items:flex-start;padding:.55rem 0;border-bottom:1px solid var(--gray-100)"><span style="flex-shrink:0;font-size:.7rem;font-weight:800;color:var(--navy);background:var(--gray-100);border-radius:8px;padding:4px 8px;min-width:60px;text-align:center">${nomes[d.getDay()]} ${d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}</span><span style="font-size:.82rem;color:var(--gray-700);line-height:1.45">${esc(ev.titulo)}</span></div>`;}).join("")
    :`<div style="font-size:.83rem;color:var(--gray-400);font-style:italic">Nenhum dia de estudo nesta semana (dias livres ou após a prova).</div>`;
  el.innerHTML=`
  <div style="background:var(--white);border:1px solid var(--gray-200);border-radius:var(--radius-lg);padding:1.25rem 1.4rem;margin-bottom:1rem;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:.9rem;">
      <div>
        <div style="font-family:'Bricolage Grotesque',sans-serif;font-size:1rem;font-weight:700;color:var(--navy)">Semana de ${seg.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})} a ${fim.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})}</div>
        <div style="font-size:.78rem;color:var(--gray-500);margin-top:2px">${eventos.length} evento${eventos.length!==1?"s":""} de estudo, com lembrete e link de volta ao painel</div>
      </div>
      <div style="display:flex;align-items:center;gap:.6rem;flex-wrap:wrap">
        <label style="font-size:.78rem;font-weight:600;color:var(--gray-600)">Horário de estudo:</label>
        <input type="time" value="${hora}" data-change="agendaHora" style="border:1.5px solid var(--gray-200);border-radius:10px;padding:7px 10px;font-family:inherit;font-size:16px;color:var(--gray-700)">
        <button data-action="exportarAgendaIcs" style="background:#173E2C;color:#fff;border:none;border-radius:11px;padding:10px 18px;font-size:.85rem;font-weight:700;cursor:pointer;font-family:inherit" class="hv-dim">📅 Adicionar ao meu calendário</button>
      </div>
    </div>
    <div>${lista}</div>
  </div>
  <div style="background:#FBF6ED;border:1px solid #ECE2D1;border-radius:14px;padding:1.1rem 1.3rem;">
    <div style="font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#8A7322;margin-bottom:.7rem">Como adicionar ao seu calendário</div>
    <div style="font-size:.84rem;color:#4A4339;line-height:1.7;margin-bottom:.9rem">
      <strong>📱 iPhone:</strong> toque no botão acima, abra o arquivo <strong>bussola-semana.ics</strong> baixado e escolha <strong>"Adicionar tudo"</strong> ao seu Calendário.
    </div>
    <div style="font-size:.84rem;color:#4A4339;line-height:1.7;margin-bottom:.9rem">
      <strong>🤖 Android:</strong> toque no botão acima e, ao abrir o arquivo baixado, selecione seu app de calendário para importar os eventos.
    </div>
    <div style="font-size:.84rem;color:#4A4339;line-height:1.7;margin-bottom:.9rem">
      <strong>💻 No computador (Google / Outlook):</strong> baixe o arquivo e importe-o. No Google: ⚙️ <strong>Configurações → Importar e exportar → Importar</strong>. Depois, ative uma <strong>notificação padrão</strong> (ex.: 15 min antes).
    </div>
    <div style="font-size:.8rem;color:#8A7322;line-height:1.6;border-top:1px solid #ECE2D1;padding-top:.7rem">
      💡 Repita toda segunda-feira: a exportação é semanal de propósito, para o calendário acompanhar qualquer ajuste do cronograma. Reimportar substitui os eventos, sem duplicar.
    </div>
  </div>`;
}

/* ── PÁGINA PALAVRA DO COACH ── */
function renderCoachPage(){
  const el=document.getElementById("coachPageConteudo");
  if(!el) return;
  const prog=calcProgresso();
  const conf=calcConfiancaMedia();
  const ritmo=calcRitmo();
  const projecao=calcProjecao();
  const totalRev=revisoesPendentes();
  el.innerHTML=`
    <div class="coach-block" style="margin-bottom:1rem;">
      <div class="coach-header"><span class="coach-badge">✦ Coach Bússola</span></div>
      <div class="coach-text">${buildCoachHtml(prog,conf,ritmo,projecao,totalRev)}</div>
    </div>
    <div style="background:#FBF6ED;border:1px solid #ECE2D1;border-radius:14px;padding:1rem 1.25rem;">
      <div style="font-size:.7rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#8A7322;margin-bottom:.4rem;">💡 Dica do dia</div>
      <div style="font-size:.9rem;color:#4A4339;line-height:1.6;">${getDicaDoDia()}</div>
    </div>`;
  // Registra a leitura do dia (persiste e sincroniza) e apaga o badge
  const hojeKey=fmt(new Date());
  if(STATE.inicio&&STATE.coachLidoEm!==hojeKey){
    STATE.coachLidoEm=hojeKey;
    save();
    updateNavBadges();
  }
}

/* ── PÁGINA HOJE ── */
function getDicaDoDia(){
  const hojeKey=fmt(new Date());
  const pos=getCicloPos(hojeKey);
  const streak=calcStreak();
  const dias=calcDiasRestantes();
  const totalRev=revisoesPendentes();
  const diaIdx=new Date().getDate()%5;
  const dicas=[
    "Resolver questões sem consultar o material fortalece mais a memória do que releituras sucessivas.",
    "Errou uma questão? Revise apenas o ponto específico do erro — não releia todo o conteúdo.",
    "Pequenas sessões diárias superam maratonas semanais. Consistência vence intensidade.",
    "Faça uma pausa ativa de 5 min a cada 50 min. Seu cérebro consolida melhor o que aprendeu.",
    "Antes de estudar um tópico novo, tente lembrar o que já sabe sobre ele. Isso potencializa o aprendizado."
  ];
  if(pos===6||totalRev>0) return "A revisão de hoje é o que impede o esquecimento de amanhã. Resolva questões, não releia.";
  if(streak>=7) return `${streak} dias consecutivos. A disciplina já está trabalhando a seu favor — continue.`;
  if(dias!==null&&dias>0&&dias<=30) return `Faltam ${dias} dias. Priorize revisões e exercícios. Conteúdo novo só vale se consolidado.`;
  if(dias!==null&&dias>0&&STATE.dias&&Object.keys(STATE.dias).length===0) return "Não tente recuperar tudo de uma vez. Faça apenas a próxima tarefa do dia.";
  return dicas[diaIdx];
}

/* ── TELA HOJE: helpers da rotina do dia ────────────────────────────────
   A tela se chama Hoje, então o dia tem que ser o primeiro e o maior bloco.
   Antes ela abria com saudação, cartão de prazo e Coach, e a atividade
   aparecia em quarto lugar, o que fazia dela um resumo do Dashboard em vez
   de uma tela de execução. */

/* Próxima atividade real do cronograma. Em dia de descanso é ela que impede
   a tela de parecer vazia, e em dia de estudo dá o que vem depois. */
function _hojeProxAtividade(){
  if(!STATE.inicio) return null;
  const d=new Date(); d.setHours(0,0,0,0);
  for(let i=1;i<=21;i++){
    d.setDate(d.getDate()+1);
    const k=fmt(d);
    const t=tipoDoDia(k);
    if(t==="fora") return null;
    if(t==="descanso"||t==="antes") continue;
    const p=getCicloPos(k);
    const quando=i===1?"Amanhã"
      :(i<7?d.toLocaleDateString("pt-BR",{weekday:"long"})
           :d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}));
    if(p===5) return {quando,titulo:"Retorno Técnico",sub:"reforço dos pontos fracos da semana",key:k,revisoes:0};
    if(p===6) return {quando,titulo:"Exercícios de Revisão",sub:"questões dos ciclos encerrados",key:k,revisoes:1};
    if(_HJ_TIPOS[t]) return {quando,titulo:_HJ_TIPOS[t].titulo,sub:_HJ_TIPOS[t].curto,key:k,revisoes:0};
    const tops=(typeof getTopicosDoDia==="function")?getTopicosDoDia(k):[];
    if(!tops.length) continue;
    const mats=[...new Set(tops.map(t=>t.mat))];
    return {quando,titulo:mats.join(" · "),
      sub:tops.length>1?(tops.length+" tópicos"):tops[0].top,key:k,tops:tops.length,revisoes:0};
  }
  return null;
}
/* Próximo dia de Exercícios de Revisão, que é o fechamento do ciclo. */
function _hojeProxRevisao(){
  if(!STATE.inicio) return null;
  const d=new Date(); d.setHours(0,0,0,0);
  for(let i=0;i<=60;i++){
    const k=fmt(d);
    if(STATE.prova&&k>STATE.prova) return null;
    if(getCicloPos(k)===6){
      return {dias:i,rotulo:i===0?"hoje":i===1?"amanhã":i<7?("em "+i+" dias"):d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})};
    }
    d.setDate(d.getDate()+1);
  }
  return null;
}
/* Dias do plano que não são conteúdo, revisão nem descanso. Antes eles caíam no
   ramo de conteúdo e a tela dizia "Nenhum conteúdo novo previsto". */
const _HJ_TIPOS={
  mini:{selo:"Mini simulado",frase:"Hoje é dia de testar o que você aprendeu.",titulo:"Mini simulado",curto:"questões das três últimas revisões",
    sub:"Questões das três últimas revisões. Responda sem consultar o material.",botao:"Abrir o simulado",ir:"simulado"},
  rg:{selo:"Revisão Geral",frase:"Hoje é o ensaio da prova.",titulo:"Revisão Geral",curto:"simulado completo",
    sub:"Simule a prova inteira, com o tempo real e sem consultar.",botao:"Abrir a Revisão Geral",ir:"simulado"},
  treino:{selo:"Treino",frase:"Agora é treino até a prova.",titulo:"Treino de questões",curto:"sem conteúdo novo",
    sub:"Não há conteúdo novo daqui até a prova. Refaça as questões que você errou.",botao:"Responder questões",ir:"exercicios"},
  reforco:{selo:"Edital concluído",frase:"Você estudou o edital inteiro.",titulo:"Reforço com questões",curto:"o edital já está concluído",
    sub:"Daqui até a prova, o que mais rende é responder questões e rever os tópicos de nota baixa.",botao:"Responder questões",ir:"exercicios"},
  prova:{selo:"Dia da prova",frase:"Chegou o dia.",titulo:"Dia da prova",curto:"boa prova",
    sub:"Leve o documento e chegue com antecedência. Boa prova.",botao:"",ir:""}
};
/* ── O PLANO SE AJUSTOU ──
   Uma linha calma quando o plano absorveu uma falta ou um adiantamento. Só vira
   pergunta quando a conta não fecha, e aí com as saídas já calculadas. */
function _avisoPlanoHtml(){
  if(!_vivo()) return "";
  const h=fmt(new Date()), r=resumoDoPlano(), a=STATE.avisoPlano&&STATE.avisoPlano.k===h?STATE.avisoPlano:null;
  if(!r) return "";
  if(r.faltam&&!(STATE.prazoAceito>=r.faltam)&&STATE.avisoAdiado!==h){
    const s=simularPlano({prova:STATE.prova}); if(!s||!s.faltam) return "";
    const n=s.faltam, forte=materiasMaisFortes().length>0;
    const b=(tipo,txt,sub)=>`<button type="button" class="hj-saida" data-action="planoSaida" data-tipo="${tipo}"><b>${txt}</b><span>${sub}</span></button>`;
    return `<section class="hj-plano pergunta" aria-label="Seu prazo">
      <h2>${n===1?"1 tópico não cabe":n+" tópicos não cabem"} até a prova</h2>
      <p>O plano foi refeito com o que falta. Escolha como quer seguir:</p>
      <div class="hj-saidas">
        ${s.horasQueCobrem?b("horas",`Estudar ${_rotuloHoras(s.horasQueCobrem)} por dia`,"Cabe tudo, com a mesma data."):""}
        ${b("prova",`Mudar a prova para ${_dm(s.previsao)}`,"Cabe tudo, no ritmo de hoje.")}
        ${b("manter",`Manter e deixar ${n} por último`,forte?"Ficam para o fim os das matérias em que você mais acerta.":"Os últimos da ordem de estudo.")}
      </div>
      <button type="button" class="hj-link" data-action="planoSaida" data-tipo="depois">Decidir depois</button>
    </section>`;
  }
  if(!a) return "";
  const fim=!r.fim?"":r.auto||r.antes==null?`O conteúdo termina em <strong>${_dm(r.fim)}</strong>.`
    :`termina o conteúdo <strong>${r.antes} ${r.antes===1?"dia":"dias"} antes da prova</strong>.`;
  const soData=r.auto||r.antes==null;
  const txt=a.tipo==="novo"?`Seu cronograma agora se ajusta sozinho. O que ficou para trás voltou para a fila, e suas notas continuam aqui. ${fim?(soData?fim:"Você "+fim):""}`
    :a.tipo==="adiantou"?`Você adiantou ${a.n===1?"1 tópico":a.n+" tópicos"}. ${fim?(soData?fim:"Agora "+fim):""}`
    :`Plano ajustado. ${fim?(soData?fim:"Você segue no caminho: "+fim):""}`;
  return `<p class="hj-plano linha" role="status">${_HJ_VISTO}<span>${txt}</span></p>`;
}
function planoSaida(tipo){
  const s=simularPlano({prova:STATE.prova}); if(!s) return;
  if(tipo==="depois") STATE.avisoAdiado=fmt(new Date());
  if(tipo==="manter"){ _aceitarPrazo(s.faltam); replanejar(); }
  if(tipo==="horas"&&s.horasQueCobrem){ STATE.horasDia=s.horasQueCobrem; _aceitarPrazo(0); replanejar(); }
  if(tipo==="prova"){ STATE.prova=s.previsao; STATE.provaAuto=false; _aceitarPrazo(0); replanejar(); }
  save(); renderTudo(); renderHoje();
  if(tipo==="horas") showToast(`Plano refeito com ${_rotuloHoras(STATE.horasDia)} por dia.`);
  if(tipo==="prova") showToast(`Prova em ${_dm(STATE.prova)}. O plano já conta com essa data.`);
  if(tipo==="manter") showToast("Combinado. O plano segue com a data atual.");
}
/* ── PROVA VENCIDA ──
   Antes a tela continuava pedindo estudo de um plano que já tinha acabado. */
function _hojeCicloEncerradoHtml(dataExt,saud,primeiro,cob){
  const c=STATE.cicloEncerrado;
  const passo=!c?`<h2>Ciclo encerrado. Como foi a prova?</h2>
      <p>Seu plano ia até ${_dm(STATE.prova)}, com ${cob.cobertos} de ${cob.total} tópicos estudados.</p>
      <div class="hj-acoes">
        <button type="button" class="hj-btn" data-action="cicloResultado" data-r="passei">Passei</button>
        <button type="button" class="hj-btn hj-btn-sec" data-action="cicloResultado" data-r="nao">Ainda não foi desta vez</button>
        <button type="button" class="hj-btn hj-btn-sec" data-action="cicloResultado" data-r="adiada">Não fiz a prova</button>
      </div>`
    :`<h2>${c==="passei"?"Parabéns pela aprovação!":c==="nao"?"Tudo bem. Vamos montar o próximo ciclo?":"Vamos marcar uma nova data?"}</h2>
      <p>${c==="passei"?"Se quiser seguir para outra certificação, é só montar um plano novo.":`Os ${cob.cobertos} tópicos que você já estudou continuam contando. O plano novo parte daí.`}</p>
      <div class="hj-acoes">
        <button type="button" class="hj-btn" data-action="abrirConfiguracao">Montar o próximo ciclo</button>
        <button type="button" class="hj-btn hj-btn-sec" data-action="navTo" data-page="exercicios">Só treinar questões por enquanto</button>
      </div>`;
  return `<div class="hj-wrap"><header class="hj-topo"><div class="hj-saud">
      <div class="hj-data">${dataExt}</div><div class="hj-titulo">${saud}, ${esc(primeiro)}.</div></div></header>
    <section class="hj-plano pergunta">${passo}</section></div>`;
}
function cicloResultado(r){
  STATE.cicloEncerrado=r;
  (STATE.ciclos=STATE.ciclos||[]).push({prefeitura:STATE.prefeitura,prova:STATE.prova,resultado:r,em:fmt(new Date())});
  save(); renderHoje();
}
function renderHoje(){
  const hojeKey=fmt(new Date());
  const est=STATE.dias[hojeKey]||{};
  const dow=new Date().getDay();
  const el=document.getElementById("hojeConteudo");
  if(!STATE.inicio){ el.innerHTML=`<div class="hoje-empty">Configure sua certificação para ver a missão do dia.</div>`; return; }

  const tipo=tipoDoDia(hojeKey), livre=tipo==="descanso", outro=_HJ_TIPOS[tipo]||null;
  const dias=calcDiasRestantes();
  const pos=getCicloPos(hojeKey);
  const streak=calcStreak();
  const cob=calcCobertura();
  const confMedia=calcConfiancaMedia();
  const diasConcl=calcDiasConcluidos();

  // ── Layout estilo Bússola (saudação + Coach + foco + histórico) ──
  /* A frase motivacional entre aspas saiu em 30/11, com o resto do enxugamento
     visual desta tela. O rodapé virou uma linha neutra sobre o planejamento. */
  const hora=new Date().getHours();
  const saud=hora<12?"Bom dia":hora<18?"Boa tarde":"Boa noite";
  const primeiro=((STATE.nome||"").trim().split(/\s+/)[0])||"você";
  const dataExt=new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"numeric",month:"long"});
  { const _ht=document.getElementById("hojeTitulo"); if(_ht)_ht.style.display="none"; const _hs=document.getElementById("hojeSub"); if(_hs)_hs.style.display="none"; }

  /* O tom da saudação vem do dia, não de uma frase fixa: "Bora avançar?"
     em cima de "Dia de descanso" se contradiz. */
  let label="Hoje", titulo="", sub="", isContent=false, tipoChip="", fraseDia="Bora avançar?", resumoDia="", matDia="", recem=[], nTopicos=0, nFeitos=0;
  // Dia 1 (Orientações do Coach) vale enquanto não for concluído — mesmo que a data de início já tenha passado ou ainda esteja no futuro
  const isDia1=isHojeDia1();
  // Primeiro acesso: nada estudado ainda — estado de boas-vindas limpo, sem métricas zeradas
  const primeiroAcesso=isDia1&&diasConcl===0;
  if(isDia1){
    label="Dia 1"; tipoChip="🧭 Início da preparação";
    fraseDia="Hoje é dia de conhecer o terreno.";
    titulo="Orientações do Coach";
    sub=`Leia o edital na íntegra, estude a <strong>Análise do Edital &amp; Banca</strong> e defina sua rotina de <strong>${fmtHoras(STATE.horasDia)} por dia</strong>. Ao final, avalie sua clareza sobre o plano com as estrelas.`;
    if(hojeKey<STATE.inicio) sub+=`<br><em style="color:#8A8072">Seu cronograma de conteúdo começa em ${parseDate(STATE.inicio).toLocaleDateString("pt-BR")}.</em>`;
    isContent=true;
  } else if(livre){
    tipoChip="☕ Descanso / consolidação";
    fraseDia="Hoje é dia de consolidar.";
    titulo="Dia de descanso";
    sub="Seu cérebro consolida enquanto você repousa. Aproveite para recuperar energia e voltar forte amanhã."
      +(est&&est.bonusLivre
        ?`<br><em style="color:#1C6B45">Você estudou hoje mesmo sendo dia livre. Isso entrou como bônus na sua ofensiva.</em>`
        :`<br><em style="color:#8A8072">Se bater vontade de estudar, o que você fizer hoje adianta o plano.</em>`);
  } else if(pos===5){
    tipoChip="⚡ Retorno Técnico";
    fraseDia="Hoje é dia de reforçar os pontos fracos.";
    titulo="Reforço dos pontos fracos";
    sub="Revise os tópicos com menor confiança da semana.";
  } else if(pos===6){
    tipoChip="🔄 Exercícios de Revisão";
    fraseDia="Hoje é dia de praticar questões.";
    titulo="Pratique os ciclos encerrados";
    sub="Questões dos ciclos anteriores. Pratique, não releia.";
  } else if(outro){
    fraseDia=outro.frase; titulo=outro.titulo; sub=outro.sub;
  } else {
    const topicos=getTopicosDiaBase(hojeKey);
    const extras=getExtrasDoDia(hojeKey);
    const nAtiv=topicos.length+extras.length;
    tipoChip="📗 Conteúdo novo";
    /* A contagem parava de informar e passava a se repetir: "Hoje são 3
       tópicos" na saudacao, "3 tópicos para hoje" no titulo e "3 atividades"
       no resumo, tres vezes em quatro linhas. Quem conta agora e o cartao do
       passo, com "Agora · 1 de 3". (27/12/2026) */
    fraseDia="";
    recem=_hojeRecem(hojeKey,topicos);
    nTopicos=topicos.length;
    const _est=STATE.dias[hojeKey]||{};
    nFeitos=nTopicos>1?topicos.filter((t,i)=>(_est.estrelasList||{})[i]).length:(_est.percepcao?1:0);
    /* Um dia de uma materia so diz o nome dela uma vez, aqui. */
    if(nTopicos&&topicos.every(t=>t.mat===topicos[0].mat)) matDia=topicos[0].mat;
    sub=renderTopicosHoje(hojeKey,topicos,recem);
    if(extras.length) sub+=`<section class="hoje-topico"><strong>Recuperação</strong>${extras.map(t=>`<div><p>${esc(t.mat)}: ${esc(t.top)}</p>${_btnConteudo(t.mat,t.top,"Ler o conteúdo")}${_btnAula(t.mat,t.top)}</div>`).join("")}</section>`;
    isContent=true;
  }
  // No modo Dia 1, as estrelas/conclusão referem-se ao registro do dia de início
  const estEf=isDia1?(STATE.dias[STATE.inicio]||{}):est;
  const starKey=isDia1?STATE.inicio:hojeKey;
  const estrelas=estEf.estrelas||(estEf.percepcao?nivelToStars(estEf.percepcao):0);
  /* Cada tipo de dia se conclui de um jeito. Tópico adiantado num dia de
     revisão grava nota no dia, mas não faz a revisão. */
  const porTipo={rt:est.rtFeito,ex:est.revisaoFeita,mini:est.simuladoFeito,rg:est.revisaoGeralFeita,treino:est.treinoFeito,reforco:false,prova:false};
  const concl=!isDia1&&tipo in porTipo?!!porTipo[tipo]:!!estEf.percepcao;
  /* Dia de conteudo fechado: o Coach nao pode seguir pedindo para fechar. */
  const fechado=nTopicos>0&&concl;

  const ringPct=cob.pct; const _RC=2*Math.PI*32; const rdash=Math.round(_RC*ringPct/100);
  const ritmo=calcRitmo();
  /* Coach em uma linha: aqui ele é contexto, não relatório. O diagnóstico
     completo continua na página do Coach. */
  let coachCurto;
  if(primeiroAcesso){
    coachCurto=`Comece pelo edital e avalie sua clareza com as estrelas. É assim que eu calibro suas revisões.`;
  } else if(confMedia===null){
    coachCurto=`Conclua o foco de hoje e avalie sua confiança com as estrelas.`;
  } else if(ritmo.emoji==="🟢"){
    coachCurto=`Você está <strong>em dia</strong>, com ${confMedia}% de confiança média. ${fechado?"Por hoje é só.":(isContent||!livre)?"Aproveite o embalo e feche o dia.":"Aproveite o descanso de hoje sem perder o ritmo."}`;
  } else if(ritmo.emoji==="🟡"){
    coachCurto=`Ritmo <strong>moderado</strong>, ${cob.pct}% do edital coberto. ${fechado?"Por hoje é só.":"Feche o dia de hoje e marque sua confiança."}`;
  } else {
    coachCurto=`O prazo está curto para o edital inteiro. ${fechado?"Hoje você já fez a sua parte.":"Feche o dia de hoje e, com calma, escolha como seguir."}`;
  }

  /* Botão do dia: cada tipo de dia tem uma ação própria, e ela abre a
     atividade em vez de mandar o aluno procurar no cronograma. */
  let botoes, links="", extra=null;
  if(isDia1){
    botoes=`<button class="hj-btn" data-action="navTo" data-page="edital">Abrir Análise do Edital →</button>
      <button class="hj-btn hj-btn-sec" data-action="irParaHojeCronograma">Ver cronograma</button>`;
    /* Dia 1 feito e ainda com tempo: o conteúdo já pode começar. */
    const pri=concl?_proxConteudoDoPlano():null;
    if(pri) botoes=`<button class="hj-btn" data-action="abrirConteudo" data-mat="${esc(pri.mat)}" data-top="${esc(pri.top)}">Começar o primeiro tópico</button>
      <button class="hj-btn hj-btn-sec" data-action="navTo" data-page="edital">Rever a análise do edital</button>`;
  } else if(livre){
    /* Dia de descanso com saída para quem quiser estudar. Nenhum destes
       botões obriga nada: o que o aluno estudar e avaliar hoje sai da fila, e
       o plano encurta sozinho. */
    const pc=_proxConteudoDoPlano();
    extra=pc?{rot:"Estudo extra · opcional",tit:"Antecipe o próximo conteúdo",
      sub:pc.mat+" · "+pc.top,mat:pc.mat,top:pc.top}:null;
    botoes=pc?`<button class="hj-btn" data-action="abrirConteudo" data-mat="${esc(pc.mat)}" data-top="${esc(pc.top)}">Continuar estudando →</button>`:"";
    links=`<button type="button" class="hj-link" data-action="navTo" data-page="revisoes">Revisões pendentes</button>
      <button type="button" class="hj-link" data-action="navTo" data-page="exercicios">Treino de questões</button>
      <button type="button" class="hj-link" data-action="irParaHojeCronograma">Ver próximos dias</button>`;
  } else if(outro){
    botoes=outro.botao?`<button class="hj-btn" ${outro.ir==="simulado"?`data-action="irParaSimulados" data-key="${hojeKey}"`:`data-action="navTo" data-page="${outro.ir}"`}>${outro.botao}</button>`:"";
    if(tipo==="treino"&&!concl) botoes+=`<button class="hj-btn hj-btn-sec" data-action="marcarTreinoFeito" data-key="${hojeKey}">Registrar treino</button>`;
  } else if(pos===6){
    botoes=`<button class="hj-btn" data-action="navTo" data-page="revisoes">Praticar questões →</button>`;
  } else if(pos===5){
    botoes=`<button class="hj-btn" data-action="irParaHojeCronograma">Abrir o Retorno Técnico →</button>`;
  } else {
    /* O "Começar rotina" saiu: abria sempre o primeiro topico, mesmo ja
       concluido, e repetia o botao que cada linha ja tem. Com o dia fechado o
       proximo passo e praticar. */
    const comAula=(getTopicosDiaBase(hojeKey)||[]).some(t=>temConteudo(STATE.prefeitura,t.mat,t.top));
    const mais=fechado?_proxConteudoDoPlano():null;
    botoes=fechado?`<button class="hj-btn" data-action="hojePraticar">Responder questões de hoje</button>${mais?`<button class="hj-btn hj-btn-sec" data-action="abrirConteudo" data-mat="${esc(mais.mat)}" data-top="${esc(mais.top)}">Adiantar o próximo tópico</button>`:""}`
      :comAula?"":`<button class="hj-btn" data-action="irParaHojeCronograma">Abrir no cronograma</button>`;
  }

  const prox=_hojeProxAtividade();
  const proxRev=_hojeProxRevisao();
  const _ICO_CAL=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/></svg>`;
  const proxHtml=prox
    ? `<div class="hj-prox-quando">${esc(prox.quando)}</div>
       <div class="hj-prox-tit">${esc(prox.titulo)}</div>
       <div class="hj-prox-sub">${esc(prox.sub)}</div>
       <div class="hj-prox-meta">${fmtHoras(STATE.horasDia||1)} previstas</div>`
    : `<div class="hj-prox-sub">Sem atividade programada nos próximos dias.</div>`;

  const starsRow = isDia1 ? `
    <div class="hj-stars">
      <div class="hj-stars-lbl">${concl?"Tópico concluído, sua confiança:":"Plano claro? Avalie sua clareza:"}</div>
      <div class="hj-stars-row">${[1,2,3,4,5].map(n=>`<button type="button" data-action="setStarHoje" data-n="${n}" data-key="${starKey}" class="${n<=estrelas?"on":""}" aria-label="${n} de 5 estrelas" aria-pressed="${n===estrelas}">★</button>`).join("")}</div>
    </div>` : "";

  /* ── TELA HOJE, versão enxuta (30/11/2026) ───────────────────────────
     Decisão do dono, a partir de um mockup: menos decoração e uma
     informação por bloco. Saíram o bilhete amarelo inclinado, os selos do
     topo do cartão, os emojis dos números e a frase motivacional. Entraram
     o estado "Você está em dia", o cartão de preparação com barra e o
     cartão do próximo encontro. O cabeçalho verde e o menu lateral NÃO
     foram tocados: o dono limitou o escopo a esta tela. */
  const _card=(valor,rot,cls)=>`<div class="hj-card"><div class="hj-card-val ${cls||""}">${valor}</div><div class="hj-card-lbl">${rot}</div></div>`;
  const selo=isDia1?"Dia 1"
    :livre?"Dia de descanso"
    :pos===5?"Retorno técnico"
    :pos===6?"Exercícios"
    :outro?outro.selo
    :nTopicos>1?(nFeitos?`${nFeitos} de ${nTopicos} concluídos`:`${nTopicos} tópicos`):"";
  /* "Em dia" é o dia sem atividade obrigatória ou o dia já concluído. Nos
     dois casos o aluno não precisa fazer mais nada, e é isso que o bloco
     verde diz, em vez de um texto genérico sobre consolidar. */
  const emDia=livre||(!isDia1&&concl&&!fechado);
  const emDiaTxt=livre
    ?"Nenhuma atividade obrigatória para hoje."
    :"Você concluiu o que estava previsto para hoje.";
  const corpoRotina=emDia
    ?`<div class="hj-emdia"><span class="hj-emdia-ico">✓</span><div><div class="hj-emdia-tit">Você está em dia!</div><div class="hj-emdia-sub">${emDiaTxt}</div></div></div>`
    :`${titulo?`<div class="hj-rot-tit">${titulo}</div>`:""}${resumoDia?`<div class="hj-rot-resumo">${resumoDia}</div>`:""}<div class="hj-rot-sub">${sub}</div>`;
  /* Media das notas do dia, para o fecho dizer algo que o aluno reconhece. */
  let fechoHtml="";
  if(fechado){
    const _e=STATE.dias[hojeKey]||{};
    const ns=nTopicos>1?Object.values(_e.estrelasList||{}).filter(Boolean):[estrelas];
    const med=ns.length?(ns.reduce((a,x)=>a+x,0)/ns.length).toFixed(1).replace(".",",").replace(",0",""):"";
    fechoHtml=`<div class="hj-fecho${recem.length?" recem":""}" role="status"><span class="hj-fecho-ico">${_HJ_VISTO}</span><div>
        <div class="hj-fecho-tit">Dia concluído</div>
        <div class="hj-fecho-sub">${nTopicos===1?"1 tópico estudado":nTopicos+" tópicos estudados"}${med?`, confiança ${nTopicos>1?"média ":""}${med} de 5`:""}.</div>
      </div></div>`;
  }
  const blocoExtra=extra
    ?`<div class="hj-extra">
        <div class="hj-extra-rot">${esc(extra.rot)}</div>
        <div class="hj-extra-tit">${esc(extra.tit)}</div>
        <div class="hj-extra-sub">${esc(extra.sub)}</div>
        <div class="hj-acoes">${botoes}</div>
        ${links?`<div class="hj-links">${links}</div>`:""}
      </div>`
    :`${botoes?`<div class="hj-acoes">${botoes}</div>`:""}${links?`<div class="hj-links">${links}</div>`:""}`;
  const cardsHtml=(cls)=>`<div class="hj-cards${cls}">
      ${_card(diasConcl,"Dias estudados")}
      ${_card(streak+(streak===1?" dia":" dias"),"Sequência atual")}
      ${_card(cob.cobertos,"Tópicos concluídos")}
      ${_card(proxRev?esc(proxRev.rotulo):"sem data","Próxima revisão","hj-card-val-txt")}
    </div>`;
  const numerosNoLado=!primeiroAcesso&&nTopicos>=3;
  /* Sem progresso, nada de barra zerada (27/12/2026). Uma barra vazia com
     "Edital concluído 0%" ocupava o cartao inteiro para dizer que o aluno
     ainda nao fez nada. Um sistema de apoio nao abre mostrando um zero: ele
     diz o que vale o proximo passo. A barra volta sozinha no primeiro %. */
  const prepHtml=dias===null?""
    :`<div class="hj-bloco">
        <div class="hj-bloco-head">Preparação para a prova</div>
        <div class="hj-prep-num">${dias}<span>${STATE.provaAuto?"dias até a data prevista":"dias restantes"}</span></div>
        ${cob.pct>0
          ?`<div class="hj-barra"><i style="width:${Math.max(2,Math.min(100,cob.pct))}%"></i></div>
            <div class="hj-prep-pe">Edital concluído <strong>${cob.pct}%</strong></div>`
          :`<div class="hj-prep-vazio">Você ainda não concluiu nenhum tópico. O primeiro já conta.</div>`}
      </div>`;

  if(tipo==="fora"){ el.innerHTML=_hojeCicloEncerradoHtml(dataExt,saud,primeiro,cob); return; }
  el.innerHTML = `
  <div class="hj-wrap">
    <header class="hj-topo">
      <div class="hj-saud">
        <div class="hj-data">${dataExt}</div>
        <div class="hj-titulo">${saud}, ${esc(primeiro)}.</div>
        ${fraseDia?`<div class="hj-subtitulo">${fraseDia}</div>`:""}
      </div>
    </header>

    <!-- O Coach abre a tela (27/12/2026). Ele morava depois da secao da
         rotina e, num dia de tres topicos, caia mais de mil pixels abaixo da
         dobra: apoio que precisa de rolagem para aparecer nao e apoio. -->
    <div class="hj-coachtopo">
      <span class="tag">✦ Coach</span>
      <p class="txt">${coachCurto}</p>
      <button type="button" class="hj-link" data-action="abrirDe" data-page="coach">Ver análise completa</button>
    </div>
    ${isDia1?"":_avisoPlanoHtml()}
    <section class="hj-rotina">
      <div class="hj-rot-main">
        ${fechoHtml||`<div class="hj-rot-head">
          <span class="hj-kicker">Sua jornada de hoje</span>
          ${selo?`<span class="hj-selo">${selo}</span>`:""}
        </div>`}
        ${matDia?`<div class="hj-mat-dia${fechado?" fechado":""}">${esc(matDia)}</div>`:""}
        ${corpoRotina}
        ${starsRow}
        ${blocoExtra}
      </div>
      <aside class="hj-lado">
        ${prepHtml}
        <div class="hj-bloco">
          <div class="hj-bloco-head">Próximo dia de estudo</div>
          ${proxHtml}
          <button type="button" class="hj-link hj-link-forte" data-action="irParaHojeCronograma">Ver planejamento →</button>
        </div>
        ${numerosNoLado?cardsHtml(" no-lado"):""}
      </aside>
    </section>

    ${primeiroAcesso?`
    <div class="hj-passos">
      <div class="hj-passos-tit">Primeiros passos</div>
      <ol>${["Leia o edital e a Análise da Banca","Avalie sua clareza com as estrelas acima","Amanhã começa o conteúdo do ciclo"].map((t,i)=>`<li><b>${i+1}</b><span>${t}</span></li>`).join("")}</ol>
    </div>`:numerosNoLado?"":cardsHtml("")}
    <div class="hj-rodape">Seu planejamento se adapta ao seu ritmo de aprendizagem.</div>
  </div>`;
}

// Próximo dia de estudo após hoje (usado em telas futuras)
function getProximaMissao(){
  const d=new Date(); d.setHours(0,0,0,0);
  for(let i=1;i<=14;i++){
    d.setDate(d.getDate()+1);
    const k=fmt(d);
    if(STATE.prova&&k>STATE.prova) return null;
    const p=getCicloPos(k);
    if(p===5) return {label:"⚡ Retorno Técnico",sub:"reforço dos pontos fracos da semana"};
    if(p===6) return {label:"🔄 Exercícios de Revisão",sub:"questões dos ciclos encerrados"};
    if(p>=0&&p<=4){ const td=getTopicoDiaByKey(k); if(td) return {label:td.mat,sub:td.top}; }
  }
  return null;
}



function getTopicoDiaHoje(){
  return getTopicoDiaByKey(fmt(new Date()))||{mat:"Revisão Geral",top:"Conteúdo do Dia",peso:10};
}

function toggleCheckHoje(campo){
  const k=fmt(new Date());
  if(!STATE.dias[k]) STATE.dias[k]={};
  congelarTopicosDoDia(k);
  STATE.dias[k][campo]=!STATE.dias[k][campo];
  save();
  renderHoje(); // re-renderiza o fluxo guiado (passos 1-2-3)
}

function setStarHoje(n,key){
  const k=key===STATE.inicio?comecarHoje():key||fmt(new Date());
  if(!STATE.dias[k]) STATE.dias[k]={};
  congelarTopicosDoDia(k);
  _gravarNotaDia(k,n); _carimbarRegistro(k);
  save(); renderHoje(); renderTudo(); _hojeMostrarFecho();
}

// Regra global: o Dia 1 (Orientações do Coach) vale na tela Hoje enquanto não for concluído e nenhum outro dia tiver sido estudado
function isHojeDia1(){
  if(!STATE.inicio) return false;
  const hk=fmt(new Date());
  if(hk<=STATE.inicio) return true;
  return !((STATE.dias[STATE.inicio]||{}).percepcao)&&calcDiasConcluidos()===0;
}

// Rótulo do foco de hoje (usado no tooltip do botão Hoje)
function getFocoHojeLabel(){
  if(!STATE.inicio) return "Configure seu cronograma";
  if(isHojeDia1()) return "🧭 Orientações do Coach";
  const hk=fmt(new Date()), t=tipoDoDia(hk);
  if(t==="descanso") return "Dia de descanso";
  if(_HJ_TIPOS[t]) return _HJ_TIPOS[t].titulo;
  const pos=getCicloPos(hk);
  if(pos===5) return "⚡ Retorno Técnico — pontos fracos";
  if(pos===6) return "🔄 Exercícios de Revisão";
  const topicos=getTopicosDiaBase(hk);
  return topicos.length?topicos.map(t=>`${t.mat}: ${t.top}`).join(" · "):"Revisão Geral";
}
function hoverStarHoje(n){ paintStarsEl("hoje-stars",n); }
function unhoverStarHoje(){ paintStarsEl("hoje-stars",STATE.dias[fmt(new Date())]?.estrelas||0); }

/* ── PÁGINA REVISÕES ── */
let _revFiltroMat = null; // null = todas

function getJornada(){
  // Monta lista completa de tópicos estudados com status de cada etapa
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const itens=[];
  Object.entries(STATE.dias).forEach(([k,v])=>{
    if(!v.percepcao) return;
    const d=parseDate(k); d.setHours(0,0,0,0);
    if(STATE.inicio&&d<parseDate(STATE.inicio)) return;
    const diff=Math.round((hoje-d)/86400000);
    const td=getTopicoDiaByKey(k)||{mat:"—",top:"—"};
    // Status 7d
    let s7;
    if(v.rev7feito)            s7={st:"done",  label:"✅ "+fmtBR(v.rev7feito)};
    else if(diff<6)            s7={st:"future",label:"em "+(6-diff)+"d"};
    else if(diff<=8)           s7={st:"due",   label:"Revisar agora"};
    else                       s7={st:"overdue",label:"Atrasada "+(diff-8)+"d"};
    // Status 30d
    let s30;
    if(v.rev30feito)           s30={st:"done",  label:"✅ "+fmtBR(v.rev30feito)};
    else if(diff<29)           s30={st:"future",label:"em "+(29-diff)+"d"};
    else if(diff<=31)          s30={st:"due",   label:"Revisar agora"};
    else                       s30={st:"overdue",label:"Atrasada "+(diff-31)+"d"};
    // Urgência para ordenação
    let urgencia=0;
    if(s7.st==="due")          urgencia=100+(v.percepcao==="baixa"?20:0);
    else if(s30.st==="due")    urgencia=90;
    else if(s7.st==="overdue") urgencia=80+Math.min(20,diff-8);
    else if(s30.st==="overdue")urgencia=70+Math.min(20,diff-31);
    else if(s7.st==="future")  urgencia=10;
    else                       urgencia=0; // ambas done
    const completo=v.rev7feito&&v.rev30feito;
    itens.push({key:k,mat:td.mat,top:td.top,diff,percepcao:v.percepcao,estrelas:v.estrelas||nivelToStars(v.percepcao),s7,s30,urgencia,completo,dataStr:k});
  });
  itens.sort((a,b)=>b.urgencia-a.urgencia||parseDate(b.dataStr)-parseDate(a.dataStr));
  return itens;
}
function fmtBR(iso){ if(!iso) return ""; const p=iso.split("-"); return p[2]+"/"+p[1]; }
function etapaHtml(s,label){
  const cls=s==="done"?"etapa-done":s==="due"?"etapa-due":s==="overdue"?"etapa-overdue":s==="future"?"etapa-future":"etapa-wait";
  return `<span class="rev-etapa ${cls}">${label}</span>`;
}

let _revFiltroAtual="todas";
let _revTabAtual="ciclos";
let _revCicloAberto=new Set();

function buildBlocosRevisao(){
  if(!STATE.inicio) return [];
  const blocos=[];
  ciclosDoPlano().forEach(c=>{
      /* Liberação por CONTEÚDO, não por data (12/09/2026, decisão do dono).
         Antes bastava a data chegar para a revisão abrir, mesmo com o aluno
         sem ter estudado nada do ciclo. Revisar o que não foi estudado não
         é revisão. O critério é: todos os tópicos do ciclo estudados E
         avaliados, pela nota POR TÓPICO, e não pela do dia. */
      const allTopicos=c.topicos;
      const topicos=allTopicos.filter(t=>!!t.perc);
      const previstos=allTopicos.length;
      const todosEstudados=previstos>0&&topicos.length>=previstos;
      const isFutura=!todosEstudados;
      const total=topicos.length;
      const feitos=topicos.filter(t=>STATE.dias[t.key]?.exRevisao).length;
      const concluida=!isFutura&&total>0&&feitos===total;
      const estado=isFutura?"futura":concluida?"concluida":"disponivel";
      blocos.push({num:c.num,key:c.key,rid:c.rid,date:parseDate(c.key),topicos,total,feitos,concluida,estado,isFutura,
        previstos,faltam:Math.max(0,previstos-topicos.length)});
  });
  return blocos;
}

/* Revisões pendentes de verdade: ciclos LIBERADOS que ainda não foram
   concluídos. O contador antigo somava a fila de tópicos por 7 e 30 dias,
   que é outra medida e não tem onde ser resolvida desde que a página de
   Revisões passou a trabalhar por ciclos. O dashboard prometia cinco
   revisões e o menu não tinha nenhuma para fazer. */
function revisoesPendentes(){
  return buildBlocosRevisao().filter(function(b){ return b.estado==="disponivel"&&b.total>0; }).length;
}

function toggleRevCiclo(num){
  if(_revCicloAberto.has(num)) _revCicloAberto.delete(num);
  else _revCicloAberto.add(num);
  renderExerciciosSection();
}

function mudarRevTab(tab){
  _revTabAtual="ciclos";
  const ex=document.getElementById("exerciciosConteudo");
  const ru=document.getElementById("revResumo");
  const rf=document.getElementById("revFiltros");
  const rc=document.getElementById("revisoesConteudo");
  if(ex) ex.style.display="";
  if(ru) ru.style.display="none";
  if(rf) rf.style.display="none";
  if(rc) rc.style.display="none";
  renderExerciciosSection();
}


/* ════════════════════════════════════════════
   STATUS TOKENS — sistema de cores por estado.
   Padrão único reaproveitado em cards de simulado, revisão,
   cronograma etc. Facilita virar componente no app mobile:
   cada card lê seu estado e o token entrega cor/rótulo prontos.
   ════════════════════════════════════════════ */
const STATUS_TOKENS = {
  done:    { label:"Concluído", bg:"#fff",     border:"#A6E2BE", chipBg:"#E4F4EA", chipFg:"#1C7A4B", accent:"#1C7A4B" },
  today:   { label:"Hoje",      bg:"#F1F8F3",  border:"#2FB374", chipBg:"#173E2C", chipFg:"#FFFFFF", accent:"#1C7A4B" },
  pending: { label:"Pendente",  bg:"#fff",     border:"#F2D0C8", chipBg:"#FBE8E4", chipFg:"#B5483F", accent:"#B5483F" },
  future:  { label:"Agendado",  bg:"#fff",     border:"#EAE0D1", chipBg:"#F4EEE4", chipFg:"#8A8072", accent:"#8A8072" },
  /* Simulado que abriu antes da data por conteúdo concluído. Não é "hoje",
     não é "agendado": está disponível, e o cartão tem que dizer isso. */
  aberto:  { label:"Disponível", bg:"#F1F8F3", border:"#A6E2BE", chipBg:"#E4F4EA", chipFg:"#1C7A4B", accent:"#1C7A4B" },
};
function statusOf(feito, isHoje, isPast){ return feito?"done":isHoje?"today":isPast?"pending":"future"; }

/* Card de lista padrão (mobile-ready): cabeçalho + corpo + rodapé-ação.
   opts: { titulo, sub, estado, bullets[], scoreLabel, score, accentColor,
           btnLabel, btnAction, destaque(bool) } */
function buildStatusCard(o){
  const t=STATUS_TOKENS[o.estado]||STATUS_TOKENS.future;
  const chip=o.chipLabel||t.label;
  const dark=!!o.destaque;
  const cardBg=dark?"#1B4632":t.bg;
  const cardBorder=dark?"#1B4632":t.border;
  const titColor=dark?"#fff":"#241F18";
  const subColor=dark?"rgba(232,240,233,.6)":"#9A9082";
  const sepColor=dark?"rgba(255,255,255,.09)":"#F0EADF";
  const bulletColor=dark?"rgba(232,240,233,.8)":"#6B6155";
  const bullets=(o.bullets||[]).map(b=>`<div style="font-size:.78rem;color:${bulletColor};padding:3px 0;display:flex;gap:.5rem;align-items:flex-start;line-height:1.5"><span style="color:${dark?"#5FD79A":"#B9A98E"};flex-shrink:0">•</span><span>${b}</span></div>`).join("");
  const feito=o.estado==="done";
  // Pontuação (esquerda do rodapé) — discreta, tipo registro de caderno
  const scoreHtml=(o.score!=null)
    ? `<div style="display:flex;align-items:baseline;gap:.4rem"><span style="font-family:'Bricolage Grotesque',sans-serif;font-size:1.35rem;font-weight:800;color:${dark?"#5FD79A":"#1C7A4B"}">${o.score}%</span><span style="font-size:.72rem;color:${dark?"rgba(232,240,233,.5)":"#A89E8E"}">${o.scoreLabel||"acertos"}</span></div>`
    : `<span style="font-size:.76rem;color:${dark?"rgba(232,240,233,.55)":"#A89E8E"};font-style:italic">${o.emptyLabel||"Sem registro ainda"}</span>`;
  // Botão compacto, à direita, verde sóbrio (não slab, não neon)
  const btnStyle=feito
    ? (dark?"background:transparent;border:1.5px solid rgba(255,255,255,.35);color:#E8F0E9"
          :"background:transparent;border:1.5px solid #CBE3D4;color:#2E7D54")
    : (dark?"background:#2FB374;border:none;color:#0E2A1D"
          :"background:#2E7D54;border:none;color:#fff");
  const btn=o.btnLabel?`<button data-action="${o.btnAction}" data-key="${o.btnKey||''}" class="hv-dim" style="${btnStyle};border-radius:10px;padding:8px 16px;font-size:.78rem;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;transition:filter .15s">${o.btnLabel}</button>`:"";
  // Modo retrátil (accordion): cabeçalho sempre visível; corpo + rodapé abrem/contraem
  const collapsible=!!o.collapsible && !!o.id;
  const startOpen=!!o.startOpen;
  const chev=collapsible?`<span id="sc-chev-${o.id}" style="font-size:.85rem;color:${subColor};display:inline-block;transition:transform .25s;transform:${startOpen?"rotate(180deg)":"rotate(0deg)"}">▾</span>`:"";
  const headerExtra=collapsible?` data-action="toggleStatusCard" data-id="${o.id}" role="button" tabindex="0" style="cursor:pointer;"`:"";
  const bodyOpenStyle=collapsible?`display:${startOpen?"block":"none"}`:"display:block";
  const idAttr=o.id?` id="statuscard-${o.id}"`:"";
  return `<div${idAttr} style="background:${cardBg};border:1px solid ${cardBorder};border-radius:16px;margin-bottom:.8rem;overflow:hidden;box-shadow:0 1px 3px rgba(60,45,20,.04)">
    <div${headerExtra} style="padding:.95rem 1.15rem .8rem;display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:.5rem;${collapsible?"cursor:pointer":""}">
      <div style="min-width:0"><div style="font-family:'Bricolage Grotesque',sans-serif;font-size:.92rem;font-weight:700;color:${titColor};letter-spacing:-.01em;line-height:1.3">${o.titulo}</div>
      <div style="font-size:.74rem;color:${subColor};margin-top:3px;text-transform:capitalize">${o.sub||""}</div></div>
      <div style="display:flex;align-items:center;gap:.55rem;flex-shrink:0">
        <span style="background:${t.chipBg};color:${t.chipFg};font-size:.66rem;font-weight:700;padding:4px 11px;border-radius:99px">${chip}</span>
        ${chev}
      </div>
    </div>
    <div id="sc-body-${o.id||""}" style="${bodyOpenStyle}">
      <div style="padding:0 1.15rem .6rem">${bullets}${o.bodyHtml||""}</div>
      <div style="padding:.7rem 1.15rem;border-top:1px solid ${sepColor};display:flex;align-items:center;justify-content:space-between;gap:.6rem">
        ${scoreHtml}${btn}
      </div>
    </div>
  </div>`;
}
function toggleStatusCard(id){
  const body=document.getElementById("sc-body-"+id);
  const chev=document.getElementById("sc-chev-"+id);
  if(!body) return;
  const open=body.style.display!=="none";
  body.style.display=open?"none":"block";
  if(chev) chev.style.transform=open?"rotate(0deg)":"rotate(180deg)";
}

function renderSimuladoPage(){
  const el=document.getElementById("simuladoConteudo");
  if(!el) return;
  const completa=STATE.prefeitura==="cproRAnbima";
  if(completa){
    mixVerificarPrazo();
    if(_mixAberto&&mixSessao()) return renderMixCpror();
    if(!STATE.inicio||!STATE.prova){el.innerHTML=mixCartaoHtml();return;}
  }
  if(!STATE.inicio||!STATE.prova){ el.innerHTML=`<div style="text-align:center;padding:3rem 1rem;color:var(--gray-400)"><div style="font-size:2rem;margin-bottom:.5rem">📝</div><div style="font-weight:700;color:var(--gray-600);margin-bottom:.3rem">Configure o cronograma</div><div style="font-size:.83rem">Defina início e data da prova para gerar os simulados.</div></div>`; return; }
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const simulados=minisDoPlano().map(m=>{ const d=parseDate(m.key);
    return {key:m.key,date:d,info:{revNums:m.revNums},est:STATE.dias[m.key]||{},isPast:d<hoje,isHoje:d.getTime()===hoje.getTime()}; });
  if(simulados.length===0&&!completa){
    el.innerHTML=`<div style="text-align:center;padding:3rem 1rem;color:var(--gray-400)"><div style="font-size:2rem;margin-bottom:.5rem">⏳</div><div style="font-weight:700;color:var(--gray-600);margin-bottom:.3rem">Ainda não há simulados</div><div style="font-size:.83rem">Os simulados aparecem após cada 3 ciclos de revisão completados.</div></div>`;
    return;
  }
  const feitos=simulados.filter(s=>s.est.simuladoFeito).length;
  const mediaScore=feitos>0?Math.round(simulados.filter(s=>s.est.simuladoFeito).reduce((a,s)=>a+s.est.simuladoScore,0)/feitos):null;

  // ── Stats (on-brand: creme / verde / âmbar) ──
  const stat=(v,l,bg,bd,fg)=>`<div style="background:${bg};border:1px solid ${bd};border-radius:16px;padding:.95rem;text-align:center"><div style="font-family:'Bricolage Grotesque',sans-serif;font-size:1.5rem;font-weight:800;color:${fg}">${v}</div><div style="font-size:.72rem;color:#8A8072;margin-top:.2rem">${l}</div></div>`;
  let html=`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem;margin-bottom:1.4rem">
    ${stat(simulados.length,"Total","#fff","#EEE5D6","#241F18")}
    ${stat(feitos,"Realizados","#E4F4EA","#A6E2BE","#1C7A4B")}
    ${stat(mediaScore!=null?mediaScore+"%":"—","Média","#FBF1D7","#F2E2AE","#8A6212")}
  </div>`;

  // Instrução de uso — o app monta a pauta; as questões são resolvidas por fora
  if(completa) html+=`<p class="prova-ajuda">Os Mini Simulados acompanham seus estudos. A Revisão Geral da C-Pro R fica disponível abaixo, com 45 questões de todo o edital e tempo máximo de 2h30.</p>`;
  else html+=`<div style="display:flex;gap:.6rem;align-items:flex-start;background:#FBF6EA;border:1px solid #F2E2AE;border-radius:12px;padding:.75rem .9rem;margin-bottom:1.2rem;font-size:.8rem;color:#6B5512;line-height:1.55"><span style="flex-shrink:0">💡</span><span><strong>Como funciona:</strong> quem monta a prova é a Bússola. O Mini Simulado sorteia até <strong>30 questões</strong> entre os tópicos que você já estudou nas revisões que ele cobre, e a Revisão Geral sorteia até <strong>50</strong> entre todos os tópicos do edital que você já estudou. Matéria que você ainda não viu não entra na prova. Você não escolhe a quantidade de propósito: o que se treina aqui é o ritmo de prova, responder tudo de uma vez, sem pausa e sem consultar. A nota é salva ao concluir. Cada simulado abre na data prevista, ou antes disso se você já tiver concluído as revisões que ele cobre. Se preferir usar material externo, dá para registrar o resultado à mão.</span></div>`;

  // ── 1. Mini Simulados (lista principal) ──
  html+=`<div style="font-family:'Bricolage Grotesque',sans-serif;font-size:.82rem;font-weight:700;color:#6B6155;margin:0 0 .7rem;padding-left:.1rem">Mini Simulados</div>`;
  simulados.forEach(s=>{
    const {key,date,info,est,isPast,isHoje}=s;
    const feito=!!est.simuladoFeito;
    const score=feito&&est.simuladoScore!=null?est.simuladoScore:null;
    const bl=miniBloco(key);
    const liberado=!!bl&&!bl.isFutura&&(bl.topicos||[]).length>0;
    html+=buildStatusCard({
      titulo:`Mini Simulado: Rev. ${info.revNums.join(", ")}`,
      sub:date.toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit"}),
      estado:feito?"done":isHoje?"today":isPast?"pending":(liberado?"aberto":"future"),
      bullets:[], bodyHtml:miniConfiguracaoHtml(key),
      scoreLabel:"acertos", score, emptyLabel:(isHoje||liberado)?"Simulado disponível":(isPast?"Aguardando registro":"Agendado"),
      btnLabel:feito?"Editar registro manual":"Registrar resultado externo",
      btnAction:"abrirSimulado", btnKey:key,
      collapsible:true, id:key, startOpen:isHoje
    });
  });

  // ── 2. Revisão Geral (abaixo dos minis, em destaque verde) ──
  const rvKey=_diaRG(), rvD=rvKey?parseDate(rvKey):null;
  if(completa){html+=mixCartaoHtml();}
  if(!completa&&rvKey&&rvKey>=STATE.inicio){
    const rvEst=STATE.dias[rvKey]||{};
    const rvFeita=!!rvEst.revisaoGeralFeita;
    const rvScore=rvEst.revisaoGeralScore!=null?rvEst.revisaoGeralScore:null;
    const rvIsHoje=fmt(hoje)===rvKey;
    const rgBl=rgBloco(rvKey);
    const rgLiberada=!!rgBl&&!rgBl.isFutura&&(rgBl.topicos||[]).length>0;
    html+=`<div style="font-family:'Bricolage Grotesque',sans-serif;font-size:.82rem;font-weight:700;color:#6B6155;margin:1.5rem 0 .7rem;padding-left:.1rem">Avaliação Final</div>`;
    html+=buildStatusCard({
      titulo:"📋 Revisão Geral — Simulado Completo",
      sub:`${rvD.toLocaleDateString("pt-BR",{weekday:"short",day:"2-digit",month:"2-digit"})} · ${_faltaParaProva(rvKey)} dias antes da prova`,
      estado:rvFeita?"done":rvIsHoje?"today":rvD<hoje?"pending":(rgLiberada?"aberto":"future"),
      chipLabel:rvFeita?"Concluída":rvIsHoje?"Hoje":rvD<hoje?"Pendente":(rgLiberada?"Disponível":"Agendada"),
      bullets:["Simule a prova no formato real: responda tudo de uma vez, sem pausa e sem consultar.","É sua última grande avaliação antes do dia decisivo."],
      bodyHtml:rgConfiguracaoHtml(rvKey),
      scoreLabel:"acertos", score:rvFeita?rvScore:null, emptyLabel:(rvIsHoje||rgLiberada)?"Simulado disponível":(rvD<hoje?"Aguardando registro":"Na semana da prova"),
      btnLabel:rvFeita?"Editar":"Registrar Revisão Geral",
      btnAction:"abrirRevisaoGeral", btnKey:rvKey,
      destaque:true,
      collapsible:true, id:rvKey, startOpen:rvIsHoje
    });
  }
  el.innerHTML=html;
}

function renderRevisoesPage(){
  // Banner
  const blocos=buildBlocosRevisao();
  const bannerEl=document.getElementById("revBanner");
  const tabsEl=document.getElementById("revTabsEl");
  if(bannerEl){
    const total=blocos.length;
    const conc=blocos.filter(b=>b.concluida).length;
    const disp=blocos.filter(b=>b.estado==="disponivel").length;
    const fut=blocos.filter(b=>b.isFutura).length;
    if(total===0&&bannerEl){ bannerEl.innerHTML=""; }
    else if(bannerEl){
      const items=[
        {v:total, l:"Total"},
        {v:conc,  l:"Concluídas",  c:conc>0?"#16A34A":"var(--navy)"},
        {v:disp,  l:"Disponíveis", c:disp>0?"#1D4ED8":"var(--navy)"},
        {v:fut,   l:"Futuras",     c:"var(--navy)"},
      ];
      bannerEl.innerHTML=`<div class="rev-banner">${items.map(i=>`<div class="rvb-item"><div class="rvb-val" style="color:${i.c||"var(--navy)"}">${i.v}</div><div class="rvb-lbl">${i.l}</div></div>`).join("")}</div>`;
    }
  }
  if(tabsEl){
    tabsEl.innerHTML=`<div class="rev-tabs">
      <button class="rev-tab-btn active" id="revTabBtn-ciclos">📋 Ciclos de Exercícios</button>
    </div>`;
  }
  mudarRevTab(_revTabAtual);
}

function renderRevisoesPageJornada(){
  const jornada=getJornada();
  const el=document.getElementById("revisoesConteudo");
  const resumoEl=document.getElementById("revResumo");
  const filtrosEl=document.getElementById("revFiltros");
  if(!el) return;
  const total=jornada.length;
  const pendentes=jornada.filter(i=>i.s7.st==="due"||i.s7.st==="overdue"||i.s30.st==="due"||i.s30.st==="overdue").length;
  const concluidos=jornada.filter(i=>i.completo).length;
  if(resumoEl) resumoEl.innerHTML=[
    {v:total,l:"Tópicos estudados",c:"var(--navy)"},
    {v:pendentes,l:"Revisões pendentes",c:pendentes>0?"#DC2626":"var(--green)"},
    {v:concluidos,l:"Jornada completa",c:"var(--green)"},
  ].map(({v,l,c})=>`<div class="rev-resumo-card"><div class="rev-resumo-val" style="color:${c}">${v}</div><div class="rev-resumo-lbl">${l}</div></div>`).join("");
  const materias=[...new Set(jornada.map(i=>i.mat))];
  const filtros=[{id:"todas",lbl:"Todos"},{id:"pendentes",lbl:"⏰ Pendentes"+(pendentes>0?` (${pendentes})`:"")},{id:"concluidas",lbl:"✅ Concluídos"},...materias.map(m=>({id:m,lbl:m}))];
  if(filtrosEl) filtrosEl.innerHTML=filtros.map(f=>`<button class="rev-filtro-btn${_revFiltroAtual===f.id?" active":""}" data-action="filtrarRevMat" data-mat="${esc(f.id)}">${f.lbl}</button>`).join("");
  let itens=jornada;
  if(_revFiltroAtual==="pendentes") itens=jornada.filter(i=>i.s7.st==="due"||i.s7.st==="overdue"||i.s30.st==="due"||i.s30.st==="overdue");
  else if(_revFiltroAtual==="concluidas") itens=jornada.filter(i=>i.completo);
  else if(_revFiltroAtual!=="todas") itens=jornada.filter(i=>i.mat===_revFiltroAtual);
  if(itens.length===0){
    el.innerHTML=`<div style="text-align:center;padding:3rem 1rem;color:var(--gray-400)"><div style="font-size:2rem;margin-bottom:.6rem">${total===0?"📖":"✅"}</div><div style="font-weight:700;color:var(--gray-600);margin-bottom:.4rem">${total===0?"Nenhum tópico estudado ainda":"Nada aqui"}</div><div style="font-size:.85rem">${total===0?"Estude e avalie tópicos no Cronograma para acompanhar a jornada.":"Nenhum tópico corresponde a este filtro."}</div></div>`;
    return;
  }
  const secoes=[
    {id:"due",    label:"🔔 Revisar agora",   items:itens.filter(i=>i.s7.st==="due"||i.s30.st==="due")},
    {id:"overdue",label:"⚠️ Atrasadas",       items:itens.filter(i=>(i.s7.st==="overdue"||i.s30.st==="overdue")&&i.s7.st!=="due"&&i.s30.st!=="due")},
    {id:"future", label:"⏳ Aguardando",      items:itens.filter(i=>!i.completo&&i.s7.st==="future"&&i.s30.st!=="due"&&i.s30.st!=="overdue")},
    {id:"done",   label:"✅ Jornada completa",items:itens.filter(i=>i.completo)},
  ].filter(s=>s.items.length>0);
  let html=`<div style="display:flex;gap:.6rem;align-items:flex-start;background:#EFF6FF;border:1px solid #DBEAFE;border-radius:12px;padding:.7rem .9rem;margin-bottom:1rem;font-size:.8rem;color:#1E40AF;line-height:1.55"><span style="flex-shrink:0">💡</span><span><strong>Como usar:</strong> nos tópicos marcados <strong>"Revisar agora"</strong>, resolva ~10 questões de cada um, clique em <strong>✓ Marcar revisão</strong> e atualize seu nível de confiança nas estrelas — as ★ mostram sua última avaliação.</span></div>`;
  secoes.forEach(sec=>{
    html+=`<div class="rev-section-hd">${sec.label} <span style="font-size:.7rem;font-weight:600;color:var(--gray-400)">(${sec.items.length})</span></div>`;
    sec.items.forEach(item=>{
      const isDue=item.s7.st==="due"||item.s30.st==="due";
      const isOverdue=item.s7.st==="overdue"||item.s30.st==="overdue";
      const cardCls=item.completo?"is-complete":isDue?"is-due":isOverdue?"is-overdue":"";
      const nEst=item.estrelas||nivelToStars(item.percepcao||"");
      const starsHtml=nEst?`<span style="color:#F59E0B;font-size:.8rem">${"★".repeat(nEst)}${"☆".repeat(5-nEst)}</span>`:"";
      const dataEstudo=parseDate(item.key).toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"});
      let acoes="";
      if(item.s7.st==="due") acoes+=`<button class="btn-marcar-revisada" data-action="marcarRevisada" data-key="${item.key}" data-tipo="7">✓ Marcar revisão 7d</button>`;
      if(item.s30.st==="due") acoes+=`<button class="btn-marcar-revisada" style="margin-top:4px" data-action="marcarRevisada" data-key="${item.key}" data-tipo="30">✓ Marcar revisão 30d</button>`;
      const showReav=isDue;
      const curN=STATE.dias[item.key]?.estrelas||nivelToStars(STATE.dias[item.key]?.percepcao||"");
      const reavHtml=showReav?`<div style="margin-top:4px">${sabStarHTML(item.key,curN,"rev")}</div>`:"";
      html+=`<div class="rev-card-new ${cardCls}">
        <div>
          <div style="font-size:.84rem;font-weight:700;color:var(--navy)">${item.top}</div>
          <div style="font-size:.75rem;color:var(--gray-500);margin-top:1px">${item.mat} &nbsp;·&nbsp; Estudado em ${dataEstudo} ${starsHtml}</div>
          <div class="rev-jornada">
            ${etapaHtml("done","Estudado")}
            <span class="rev-arrow">→</span>
            ${etapaHtml(item.s7.st,"7d: "+item.s7.label)}
            <span class="rev-arrow">→</span>
            ${etapaHtml(item.s30.st,"30d: "+item.s30.label)}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;min-width:140px">
          ${acoes}${reavHtml}
        </div>
      </div>`;
    });
  });
  el.innerHTML=html;
  setTimeout(()=>repaintAllStars(),0);
}
function filtrarRevMat(mat){
  _revFiltroAtual=mat;
  renderRevisoesPage();
}

function marcarRevisada(origKey, tipo){
  if(typeof registrarEstudoEmDiaLivre==="function") registrarEstudoEmDiaLivre();
  if(!STATE.dias[origKey]) STATE.dias[origKey]={};
  const hoje=fmt(new Date());
  if(tipo==="7") STATE.dias[origKey].rev7feito=hoje;
  else           STATE.dias[origKey].rev30feito=hoje;
  save();
  renderTudo();
  renderRevisoesPage();
}

function toggleReavPicker(key,tipo){
  const picker=document.getElementById(`reavpicker-${key}-${tipo}`);
  if(!picker) return;
  const wasOpen=picker.classList.contains("open");
  document.querySelectorAll(".reav-picker.open").forEach(p=>p.classList.remove("open"));
  if(!wasOpen) picker.classList.add("open");
}

function aplicarReavaliacao(origKey, novaConf, safeKey, tipo){
  if(!STATE.dias[origKey]) STATE.dias[origKey]={};
  STATE.dias[origKey].percepcao=novaConf;
  STATE.dias[origKey].reavaliado=true;
  save();
  // Fecha picker e re-renderiza o card
  const picker=document.getElementById(`reavpicker-${safeKey}-${tipo}`);
  if(picker) picker.classList.remove("open");
  renderRevisoesPage();
  renderTudo(); // atualiza mapa de calor e stats
}

/* ── MAPA DE CALOR ── */
function renderMapaCalorPage(targetId){
  const grid=document.getElementById(targetId);
  if(!grid) return;
  if(targetId!=="mapaGrid"){ renderMaterias(); return; }

  const materias=calcMateriasStats();
  const cob=calcCobertura();
  const overallProg=cob.pct;
  const expectedProg=calcExpectedPerSubject(); // progresso esperado por matéria
  const topicos=getTopicos();

  // Ordena por RISCO: quanto do edital falta dominar, pesado pela prova.
  // (100 - domínio) x peso coloca no topo a matéria cara e mal dominada.
  const ordenadas=[...materias].sort((a,b)=>{
    if(a.prog===0&&b.prog>0) return 1;
    if(b.prog===0&&a.prog>0) return -1;
    const riscoA=(100-a.dominio)*a.peso;
    const riscoB=(100-b.dominio)*b.peso;
    if(riscoB!==riscoA) return riscoB-riscoA;
    return b.peso-a.peso;
  });

  const _LIM_MAT=6, novo=_dashSemRegistro();
  const _lista=_mapaTudo?ordenadas:ordenadas.slice(0,_LIM_MAT);
  const cab=document.getElementById("mapaNota");
  if(cab) cab.innerHTML=novo
    ?"O plano distribui os tópicos pelo peso de cada matéria na prova."
    :"Domínio junta quanto você estudou e quanto acertou nas questões. Sem questões, vale a sua nota.";
  const leg=document.getElementById("mapaLeg");
  if(leg) leg.innerHTML=novo?"":"<i></i>onde o plano espera você hoje";
  let html=_lista.map(m=>{
    const total=m.totalTop||(topicos[m.nome]||[]).length;
    const nome=`<div class="ds-peso${usaPrioridadeEditorial()?" pri":""}"><b>${m.peso}%</b><span>${usaPrioridadeEditorial()?"prioridade":"peso"}</span></div><div class="ds-mat-n"><h3>${esc(m.nome)}</h3></div>`;
    if(novo) return `<div class="ds-mat novo">${nome}<div class="ds-dom"><div class="r">${total} tópicos</div></div></div>`;
    const exp=Math.max(0,Math.min(100,Math.round(expectedProg[m.nome]??cob.pct))), gap=m.prog-exp;
    const st=m.prog===0?(exp>12?["abaixo",`Ainda não começou, e o plano já espera ${exp}%`]:["","Ainda não começou"]):gap>=5?["",`${gap}% à frente do plano`]:gap>=-12?["","No ritmo do plano"]:["abaixo",`${-gap}% abaixo do plano`];
    return `<div class="ds-mat">${nome}
      <div class="ds-mat-l"><div class="ds-barra" role="img" aria-label="${m.prog}% estudado, o plano espera ${exp}%">${m.prog?`<i style="width:${m.prog}%"></i>`:""}${exp?`<span class="alvo" style="left:${exp}%"></span>`:""}</div><span class="pc">${m.prog}%</span>
        <div class="st ${st[0]}">${st[1]}</div></div>
      <div class="ds-dom"${m.conf?` title="${m.conf}% de confiança em ${m.avaliados} de ${total} tópicos"`:""}><div class="v${!m.conf?"":m.dominio>=70?" alto":m.dominio<40?" baixo":""}">${m.conf?m.dominio+"%":"0%"}</div><div class="r">domínio</div></div>
    </div>`;
  }).join("");

  if(ordenadas.length>_LIM_MAT){
    html+=`<button type="button" class="ds-link" data-action="toggleMapaTudo">${_mapaTudo?"Mostrar menos":"Ver as "+ordenadas.length+" matérias"}</button>`;
  }
  grid.innerHTML=html;
}
/* Lista de matérias compacta por padrão: mostra as prioritárias e expande
   sob demanda (preferência só da sessão, não vai para o STATE). */
let _mapaTudo=false;
function toggleMapaTudo(){ _mapaTudo=!_mapaTudo; renderMapaCalorPage("mapaGrid"); }

function usaPrioridadeEditorial(){
  return typeof EDITAIS!=="undefined" && EDITAIS[STATE.prefeitura]?.pesoTipo==="planejamento";
}
function rotuloPeso(){ return usaPrioridadeEditorial()?"Prioridade de estudo":"Peso"; }
function renderMaterias(){
  const grid=document.getElementById("mapaGridMaterias");
  if(!grid) return;
  const materias=calcMateriasStats();
  const topicos=getTopicos();
  const totalQuestoes=EDITAIS[STATE.prefeitura]?.prova?.questoes||100;
  /* Dia multi-tópico guarda a confiança em d.percepcoes[i], e não em
     d.percepcao. Sem olhar os dois, o banner de "ainda não há dados"
     aparecia para quem já tinha avaliado a semana inteira. */
  const temDados=Object.values(STATE.dias).some(d=>d.percepcao||(d.percepcoes&&Object.keys(d.percepcoes).length));
  const contextoBanner=!STATE.inicio
    ?`<div style="background:#F0F7F3;border:1.5px solid #C8E6D5;border-radius:14px;padding:1.1rem 1.4rem;margin-bottom:1.25rem;text-align:center;color:#4A6155;font-size:.87rem">Configure seu concurso para ver as matérias.</div>`
    :!temDados
      ?`<div style="background:#F0F7F3;border:1.5px solid #C8E6D5;border-radius:14px;padding:1.1rem 1.4rem;margin-bottom:1.25rem">
          <div style="font-weight:700;color:#1C5E3D;font-size:.88rem;margin-bottom:.3rem">📊 Seu mapa de domínio vai aparecer aqui</div>
          <div style="font-size:.83rem;color:#4A6155;line-height:1.6">Conforme você avalia os tópicos no Cronograma com ⭐ estrelas, este painel se preenche automaticamente com sua cobertura e confiança por matéria. Comece pelo <button data-action="navTo" data-page="hoje" style="background:none;border:none;color:#2FB374;font-weight:700;cursor:pointer;font-size:.83rem;padding:0;text-decoration:underline">Foco de Hoje →</button></div>
        </div>`
      :"";
  /* Agenda por tópico: em que dia cai e com que confiança foi avaliado.
     Uma varredura só, reaproveitada por todos os tópicos da tela. */
  const agenda=(typeof indexarAgendaTopicos==="function")?indexarAgendaTopicos():{};
  const comTexto=(mat,top)=>temConteudo(STATE.prefeitura,mat,top);
  let totalTop=0, totalComTexto=0;

  const chip=(mat,top)=>{
    totalTop++;
    const tem=comTexto(mat,top);
    if(tem) totalComTexto++;
    const info=agenda[_normTexto(mat)+"|"+_normTexto(top)]||null;
    /* Data e confiança usam o mesmo vocabulário do resto do app:
       🏆 alta, 📚 média, ⚠️ baixa. Sem avaliação, nada aparece. */
    const perc=info&&info.percepcao;
    const stIcon=perc==="alta"?"🏆":perc==="media"?"📚":perc==="baixa"?"⚠️":"";
    const stTitle=perc==="alta"?"Estudado, confiança alta":perc==="media"?"Estudado, confiança média":perc==="baixa"?"Estudado, confiança baixa":"";
    const stHtml=stIcon?`<span class="mt-status" title="${stTitle}">${stIcon}</span>`:"";
    const dtHtml=info?`<span class="mt-data" title="Cai no cronograma em ${esc(info.key)}">${_dm(info.key)}</span>`:"";
    const meta=stHtml+dtHtml;
    const busca=esc((mat+" "+top).toLowerCase());
    /* Tópico sem texto publicado NÃO vira botão: o aluno nunca clica em
       algo que abre tela vazia (mesma regra do _btnConteudo). */
    if(!tem) return `<li class="mat-top sem-texto" data-busca="${busca}" title="Texto ainda não publicado"><span class="mt-nome">${esc(top)}</span>${meta}</li>`;
    return `<li class="mat-top" data-busca="${busca}">
      <button type="button" class="mt-nome mt-link" data-action="abrirConteudo" data-mat="${esc(mat)}" data-top="${esc(top)}" title="Ler: ${esc(top)}">📖 ${esc(top)}</button>${meta}</li>`;
  };

  const itensHtml=materias.map((m,i)=>{
    const questoes=usaPrioridadeEditorial()?"Não informado":Math.round(totalQuestoes*(m.peso/100));
    const confColor=m.conf>=70?"var(--green)":m.conf>=50?"var(--yellow)":"var(--red)";
    const semConf=!m.conf;
    const confLabel=m.conf>=70?"Alta":m.conf>=50?"Média":m.conf>0?"Baixa":"Sem dados";
    const tops=(topicos[m.nome]||[]);
    const topsHtml=tops.map(t=>chip(m.nome,t)).join("");
    const nTexto=tops.filter(t=>comTexto(m.nome,t)).length;
    const selo=nTexto?`<span class="mat-selo" title="Tópicos desta matéria com texto publicado">📖 ${nTexto} de ${tops.length}</span>`:"";
    /* Resumo que substitui a lista quando a matéria está fechada: o aluno
       precisa saber o tamanho da matéria antes de decidir abrir. */
    const nAval=tops.filter(x=>{
      const inf=agenda[_normTexto(m.nome)+"|"+_normTexto(x)];
      return inf&&inf.percepcao;
    }).length;
    const resumo=`${tops.length} tópico${tops.length===1?"":"s"}`+(nAval?` · ${nAval} já avaliado${nAval===1?"":"s"}`:"");
    return`<div class="mat-item" data-busca="${esc(m.nome.toLowerCase())}" data-i="${i}">
      <button type="button" class="mat-item-header" data-action="toggleMateria" data-i="${i}" aria-expanded="false" aria-controls="matSubs${i}">
        <span class="mat-item-left">
          <span class="mat-num">${String(i+1).padStart(2,"0")}</span>
          <span class="mat-item-txt"><span class="mat-nome">${esc(m.nome)}${selo}<span class="mat-pill">Expandida</span></span>
            <span class="mat-resumo">${resumo}<span class="mat-cta mat-cta-abrir"> · toque para ver os tópicos</span><span class="mat-cta mat-cta-fechar"> · toque novamente para recolher</span></span></span>
        </span>
        <span class="mat-item-right">
          <span class="mat-stat"><span class="mat-stat-label">${rotuloPeso()}</span><span class="mat-stat-val">${m.peso}%</span></span>
          <span class="mat-stat"><span class="mat-stat-label">${EDITAIS[STATE.prefeitura]?.prova?"Questões estimadas":"Questões"}</span><span class="mat-stat-val">${questoes}</span></span>
          <span class="mat-stat"><span class="mat-stat-label">Segurança</span><span class="mat-stat-val" style="color:${semConf?"var(--gray-400)":confColor}${semConf?";font-size:.7rem;font-weight:600":""}">${confLabel}</span></span>
          <span class="mat-chevron" aria-hidden="true"><svg class="mat-chevron-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span>
        </span>
      </button>
      <div class="mat-subs" id="matSubs${i}" hidden>
        <div class="mat-subs-head">Tópicos da matéria (${tops.length})</div>
        <ul>${topsHtml}</ul></div>
    </div>`;
  }).join("");

  const buscaHtml=`
    <div class="mat-busca">
      <span class="mat-busca-ico">🔎</span>
      <input type="text" id="matBusca" data-input="filtrarConteudo" placeholder="Buscar matéria ou tópico" value="${esc(_buscaConteudo)}" autocomplete="off" spellcheck="false">
      <button type="button" class="mat-busca-x" data-action="limparBuscaConteudo" title="Limpar busca">✕</button>
    </div>
    <div class="mat-busca-ajuda">
      <span>${totalComTexto} de ${totalTop} tópicos já têm texto publicado. Toque na matéria para abrir a lista e no tópico com 📖 para ler.</span>
      <button type="button" class="mat-todas" data-action="toggleTodasMaterias" id="matTodasBtn">Abrir todas</button>
    </div>
    <div class="mat-busca-vazio" id="matBuscaVazio" hidden>Nenhum tópico encontrado para essa busca.</div>`;

  const avisoEditorial=usaPrioridadeEditorial()?`<p role="note">${esc(EDITAIS[STATE.prefeitura]._info)}</p>`:"";
  /* O acordeao fechado nao se anuncia sozinho: quem chega aqui pela
     primeira vez ve uma lista de barras e nao adivinha que cada uma abre.
     O aviso ensina uma vez e some quando o aluno fecha, guardado no STATE
     para nao voltar em outro aparelho. */
  const dica=STATE.dicaConteudoFechada?"":`<div class="mat-dica">
    <span class="mat-dica-ico" aria-hidden="true">👆</span>
    <span class="mat-dica-txt"><strong>Toque na matéria para ver os tópicos</strong>
      <span>Cada matéria abre a lista completa dela, com o peso e o número de questões da prova.</span></span>
    <button type="button" class="mat-dica-x" data-action="fecharDicaConteudo" aria-label="Fechar este aviso">✕</button>
  </div>`;
  grid.innerHTML=avisoEditorial+contextoBanner+buscaHtml+dica+`<div class="mat-lista">${itensHtml}</div>`;
  aplicarBuscaConteudo();
}

/* ── BUSCA DO CONTEÚDO PROGRAMÁTICO ────────────────────────────────
   Filtra escondendo elementos já renderizados, em vez de re-renderizar
   a lista a cada tecla. É o que mantém o foco (e o cursor) dentro do
   campo enquanto o aluno digita.
   Regra: se o termo casa com o NOME DA MATÉRIA, a matéria inteira
   aparece; senão, só os tópicos que casam, e a matéria some quando
   nenhum tópico dela sobrar. */
let _buscaConteudo="";
/* Matérias abertas no acordeão. Fechadas por padrão: a tela abre limpa e o
   aluno escolhe onde entrar. Preferência só da sessão, não vai para o STATE. */
let _matAbertas=new Set();
function toggleMateria(i){
  const k=String(i);
  if(_matAbertas.has(k)) _matAbertas.delete(k); else _matAbertas.add(k);
  aplicarBuscaConteudo();
}
function fecharDicaConteudo(){
  STATE.dicaConteudoFechada=true; save(); renderMaterias();
}
function toggleTodasMaterias(){
  const grid=document.getElementById("mapaGridMaterias");
  if(!grid) return;
  const itens=[...grid.querySelectorAll(".mat-item")];
  const todasAbertas=itens.length>0&&itens.every(it=>_matAbertas.has(String(it.dataset.i)));
  _matAbertas=todasAbertas?new Set():new Set(itens.map(it=>String(it.dataset.i)));
  aplicarBuscaConteudo();
}
function _normBusca(s){
  return String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
}
function aplicarBuscaConteudo(){
  const grid=document.getElementById("mapaGridMaterias");
  if(!grid) return;
  const termo=_normBusca(_buscaConteudo);
  const itens=grid.querySelectorAll(".mat-item");
  let visiveis=0;
  let abertas=0;
  itens.forEach(it=>{
    const nomeMat=_normBusca(it.dataset.busca||"");
    const matCasa=!termo||nomeMat.includes(termo);
    let algum=false;
    it.querySelectorAll(".mat-top").forEach(li=>{
      const casa=matCasa||_normBusca(li.dataset.busca||"").includes(termo);
      li.hidden=!casa;
      if(casa) algum=true;
    });
    const mostra=!termo||matCasa||algum;
    it.hidden=!mostra;
    if(mostra) visiveis++;
    /* Buscando, a matéria com resultado abre sozinha: senão o aluno digita
       e não vê nada. Sem busca, vale o que ele abriu com o clique. */
    const aberta=termo?(matCasa||algum):_matAbertas.has(String(it.dataset.i));
    if(aberta) abertas++;
    it.classList.toggle("aberta",aberta);
    const subs=it.querySelector(".mat-subs");
    if(subs) subs.hidden=!aberta;
    const cab=it.querySelector(".mat-item-header");
    if(cab) cab.setAttribute("aria-expanded",aberta?"true":"false");
  });
  const btnTodas=document.getElementById("matTodasBtn");
  if(btnTodas){
    btnTodas.hidden=!!termo;
    btnTodas.textContent=(itens.length&&abertas>=itens.length)?"Fechar todas":"Abrir todas";
  }
  const vazio=document.getElementById("matBuscaVazio");
  if(vazio) vazio.hidden=visiveis>0;
  const x=grid.querySelector(".mat-busca-x");
  if(x) x.hidden=!_buscaConteudo;
}
function filtrarConteudo(v){
  _buscaConteudo=v||"";
  aplicarBuscaConteudo();
}
function limparBuscaConteudo(){
  _buscaConteudo="";
  const inp=document.getElementById("matBusca");
  if(inp){ inp.value=""; inp.focus(); }
  aplicarBuscaConteudo();
}

/* ── PAINEL ── */

/* ── SEMANA ── */
/* Cartao unico do cronograma. Os nove tipos de dia tinham cada um a sua
   moldura, cor e etiqueta; agora mudam so o conteudo e o estado. */
const _CR_NOMES=["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"];
const _CR_ICO={
  rt:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
  ex:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.17 6.81a2.82 2.82 0 0 0-3.98-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/></svg>'};
const _CR_VISTO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
function _cronCartao(o){
  const est={hoje:"Hoje",feito:_CR_VISTO+"Concluído",falta:"Sem registro"}[o.estado]||o.rotulo||"";
  const cls=[o.estado||"",o.hoje?"e-hoje":"",o.classe||""].filter(Boolean).join(" ");
  const cab=`<span class="cr-dia-nome">${_CR_NOMES[o.dia.getDay()]} <b>${o.dia.getDate()}</b></span>${est?`<span class="cr-est">${o.hoje&&o.estado==="feito"?"Hoje, concluído":est}</span>`:""}`;
  return `<section class="cr-dia ${cls}" id="card-${o.key}">
    ${o.abre?`<button type="button" class="cr-dia-cab" data-action="toggleDia" data-key="${o.key}" aria-expanded="${!!o.aberto}">${cab}</button>`:`<div class="cr-dia-cab">${cab}</div>`}
    <div class="cr-dia-corpo" id="body-${o.key}">${o.corpo||""}</div>
  </section>`;
}
/* O dia ja passou e ninguem registrou nada. Antes o cartao dizia "Aguardando". */
function _cronEstado(feito,isHoje,isPast){ return feito?"feito":isHoje?"hoje":isPast?"falta":""; }
/* Conta como cumprido o mesmo que o Dashboard conta, mais o dia de exercicios
   fechado e o treino da reta final. So a nota de confianca deixava a semana
   parada em 5 de 6: Retorno Tecnico e exercicios nao gravam nota. */
function _cronDiaFeito(key,fracos){
  const e=STATE.dias[key]||{};
  if(_diaFeito(key)||e.treinoFeito) return true;
  if(getCicloPos(key)!==6||!fracos) return false;
  const ts=fracos.filter(f=>(STATE.dias[f.key]||{}).percepcao);
  return ts.length>0&&ts.every(f=>(STATE.dias[f.key]||{}).exRevisao);
}

function renderBarraSemanal(seg){
  const hojeKey=fmt(new Date());
  let feitos=0,total=0,html="",segs="";
  for(let i=0;i<7;i++){
    const d=new Date(seg); d.setDate(d.getDate()+i);
    const key=fmt(d), ok=_cronDiaFeito(key,getCicloPos(key)===6?getTopicosFracos(seg,key):null), prev=_diaPrevisto(key);
    if(prev){ total++; if(ok) feitos++; }
    const st=ok?"feito":prev&&key<hojeKey?"falta":"";
    if(prev) segs+=`<i class="${st}"></i>`;
    const nome=_CR_NOMES[d.getDay()];
    html+=`<button type="button" class="cr-faixa-dia ${st}${key===hojeKey?" e-hoje":""}" data-action="irParaDia" data-key="${key}" aria-label="${nome}, dia ${d.getDate()}${ok?", concluído":st?", sem registro":""}"><span>${nome.slice(0,3)}</span><b>${d.getDate()}</b></button>`;
  }
  document.getElementById("spbDays").innerHTML=html;
  const elSegs=document.getElementById("spbSegs"); if(elSegs) elSegs.innerHTML=segs;
  const completa=total>0&&feitos===total;
  document.getElementById("semanaProgressBar").classList.toggle("completa",completa);
  document.getElementById("spbStat").innerHTML=completa?_CR_VISTO+"Semana concluída":total?`${feitos} de ${total} <span class="so-pc">${total===1?"dia":"dias"} </span>${total===1?"concluído":"concluídos"}`:"";
}

function getSemanaInicio(){
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const dow=(hoje.getDay()+6)%7;
  const seg=semanaStart(); // Monday of current week + offset
  return seg;
}
function navegarSemana(d){ STATE.semanaOffset+=d; save(); renderSemana(); }

/* ── Anotações da semana ── */
function renderNotasSemana(seg,vao){
  const nota=esc((STATE.notasSemana||{})[fmt(seg)]||"");
  return `<section class="cr-dia cr-notas"${vao?` style="--vao:${vao}"`:""}><div class="cr-dia-cab"><label class="cr-dia-nome" for="crNotas">Anotações da semana</label></div>
    <textarea id="crNotas" placeholder="Escreva aqui seus lembretes" data-input="salvarNotaSemana">${nota}</textarea></section>`;
}
let _notaSemTimer=null;
function salvarNotaSemana(v){
  if(!STATE.notasSemana) STATE.notasSemana={};
  STATE.notasSemana[fmt(getSemanaInicio())]=v;
  clearTimeout(_notaSemTimer); _notaSemTimer=setTimeout(save,350);
}

/* ── VISÃO MENSAL ── */
function setCronView(v){
  STATE.cronView=v; save();
  const sem=v==="semana";
  document.getElementById("viewSemana").style.display=sem?"":"none";
  document.getElementById("viewMes").style.display=sem?"none":"";
  [["btn-semana",sem],["btn-mes",!sem]].forEach(([id,on])=>{
    const b=document.getElementById(id); b.classList.toggle("active",on); b.setAttribute("aria-pressed",String(on));
  });
  if(sem) renderSemana(); else renderMes();
}


/* isProvaDay / isRevisaoGeralDay / isRetaFinalDay → movidas para js/engine.js */
// Percepção efetiva do dia (cobre dias multi-tópico: o pior nível prevalece)
function getDayPercepcao(dateKey){
  const est=STATE.dias[dateKey]||{};
  if(est.percepcao) return est.percepcao;
  const ps=Object.values(est.percepcoes||{});
  if(!ps.length) return null;
  if(ps.includes("baixa")) return "baixa";
  if(ps.includes("media")) return "media";
  return "alta";
}

function _faltaParaProva(key){ return Math.round((parseDate(STATE.prova)-parseDate(key))/86400000); }
function renderDiaRevisaoGeral(dia, key, isHoje){
  const est=STATE.dias[key]||{}, feito=!!est.revisaoGeralFeita;
  return _cronCartao({dia,key,hoje:isHoje,estado:_cronEstado(feito,isHoje,key<fmt(new Date())),classe:"marco",corpo:`
    <h3>Revisão Geral</h3>
    <p>Simule a prova completa, com o tempo real. Faltam ${_faltaParaProva(key)} dias para a prova.</p>
    ${feito&&est.revisaoGeralScore!=null?`<p class="cr-res"><b>${est.revisaoGeralScore}%</b> de acerto</p>`:""}
    <button type="button" class="cr-btn${isHoje&&!feito?" forte":""}" data-action="abrirRevisaoGeral" data-key="${key}">${feito?"Editar resultado":"Registrar resultado"}</button>`});
}

let _rgKey=null;
function abrirRevisaoGeral(key){
  _rgKey=key;
  const est=STATE.dias[key]||{};
  const cur=est.revisaoGeralScore!=null?String(est.revisaoGeralScore):"";
  const inp=document.getElementById("rgScoreInput");
  if(inp){ inp.value=cur; }
  document.getElementById("rgModal").classList.remove("hidden");
  setTimeout(()=>{ if(inp) inp.focus(); },80);
}
function fecharRgModal(){
  document.getElementById("rgModal").classList.add("hidden");
  _rgKey=null;
}
function confirmarRevisaoGeral(){
  if(!_rgKey) return;
  const inp=document.getElementById("rgScoreInput");
  const score=parseInt(inp?.value||"");
  if(isNaN(score)||score<0||score>100){ showToast("⚠️ Informe um número de 0 a 100."); return; }
  if(!STATE.dias[_rgKey]) STATE.dias[_rgKey]={};
  STATE.dias[_rgKey].revisaoGeralFeita=true; _carimbarRegistro(_rgKey);
  STATE.dias[_rgKey].revisaoGeralScore=score;
  fecharRgModal();
  save(); renderSemana(); renderSimuladoPage(); updateNavBadges();
  showToast("✅ Revisão Geral registrada — "+score+"%");
}




function getSimuladoInfo(simuladoKey){
  const m=minisDoPlano().find(x=>x.key===simuladoKey);
  if(!m) return {revNums:[],topicos:[],lastRev:0};
  const blocos=buildBlocosRevisao();
  const topicos=[];
  m.revNums.forEach(r=>{
    const b=blocos.find(x=>x.num===r);
    if(b) b.topicos.forEach(t=>topicos.push({...t,revNum:r}));
  });
  return {revNums:m.revNums,topicos,lastRev:m.revNums[m.revNums.length-1]};
}

function renderDiaProva(dia, key, isHoje){
  return _cronCartao({dia,key,hoje:isHoje,estado:isHoje?"hoje":"",classe:"prova",corpo:`
    <h3>Dia da prova</h3>
    <p>Leve o documento e chegue com antecedência. Boa prova.</p>`});
}

function renderDiaSimulado(dia, key, isHoje){
  const {revNums}=getSimuladoInfo(key), est=STATE.dias[key]||{}, feito=!!est.simuladoFeito;
  const n=revNums.length, revs=n>1?`Revisões ${revNums.slice(0,-1).join(", ")} e ${revNums[n-1]}`:n?`Revisão ${revNums[0]}`:"";
  return _cronCartao({dia,key,hoje:isHoje,estado:_cronEstado(feito,isHoje,key<fmt(new Date())),classe:"marco",corpo:`
    <h3>Mini Simulado</h3>
    <p>${revs?revs+". ":""}Responda sem consultar o material.</p>
    ${feito&&est.simuladoScore!=null?`<p class="cr-res"><b>${est.simuladoScore}%</b> de acerto</p>`:""}
    <button type="button" class="cr-btn${isHoje&&!feito?" forte":""}" data-action="irParaSimulados" data-key="${key}">${feito?"Ver o simulado":"Abrir o simulado"}</button>`});
}

function abrirSimulado(key){
  const {revNums,topicos}=getSimuladoInfo(key);
  const est=STATE.dias[key]||{};
  const curScore=est.simuladoScore!=null?est.simuladoScore:"";
  const scoreStr=prompt(`Mini Simulado — Revisões ${revNums.join(", ")}\n\nResolveu as questões no seu banco de questões?\nInforme seu percentual de acertos (0-100):`,curScore);
  if(scoreStr===null) return;
  const score=parseInt(scoreStr);
  if(isNaN(score)||score<0||score>100){ alert("Informe um número de 0 a 100."); return; }
  const k=_registrarSimulado(key,score,"");
  delete STATE.dias[k].simuladoResultadoId;
  save(); renderSemana(); renderSimuladoPage(); updateNavBadges();
}

function irParaSimulados(key){
  navTo("simulado");
  if(!key) return;
  setTimeout(()=>{
    requestAnimationFrame(()=>{
      const card=document.getElementById("statuscard-"+key);
      if(!card) return;
      const body=document.getElementById("sc-body-"+key);
      if(body){ body.style.display="block"; const chev=document.getElementById("sc-chev-"+key); if(chev) chev.style.transform="rotate(180deg)"; }
      card.scrollIntoView({behavior:"smooth",block:"center"});
      card.classList.remove("card-pulse");
      void card.offsetWidth;
      card.classList.add("card-pulse");
      card.addEventListener("animationend",()=>card.classList.remove("card-pulse"),{once:true});
    });
  },350);
}

/* Leva ao cartao de um dia. Insiste por ate 1,2s porque a grade pode ainda
   nao ter montado; sem cartao, leva a grade para o topo. */
function scrollAteCard(key,tentativa){
  const t=tentativa||0;
  setTimeout(()=>{
    requestAnimationFrame(()=>{
      const card=document.getElementById("card-"+key);
      if(!card){
        if(t<5){ scrollAteCard(key,t+1); return; }
        const grade=document.getElementById("semanaGrid");
        if(grade) grade.scrollIntoView({behavior:"smooth",block:"start"});
        return;
      }
      /* Cartao mais alto que a tela centralizado esconde o proprio titulo. */
      card.scrollIntoView({behavior:"smooth",block:card.offsetHeight>window.innerHeight*.7?"start":"center"});
      card.classList.remove("card-pulse");
      void card.offsetWidth;
      card.classList.add("card-pulse");
      card.addEventListener("animationend",()=>card.classList.remove("card-pulse"),{once:true});
    });
  },t?180:320);
}
function scrollAteCardHoje(){ scrollAteCard(fmt(new Date())); }
function irParaHojeCronograma(){
  STATE.semanaOffset=0; STATE.cronView="semana"; save();
  navTo("cronograma");
  // navTo ja pinta a semana; a espera cobre o caso de a pagina trocar de aba
  scrollAteCardHoje();
}

function navegarMes(d){ STATE.mesOffset=(STATE.mesOffset||0)+d; save(); renderMes(); }

function renderMes(){
  const hojeKey=fmt(new Date()), h=parseDate(hojeKey);
  const ref=new Date(h.getFullYear(),h.getMonth()+(STATE.mesOffset||0),1), ano=ref.getFullYear(), mes=ref.getMonth();
  document.getElementById("mesNome").textContent=_MES_LONGO[mes].charAt(0).toUpperCase()+_MES_LONGO[mes].slice(1)+" de "+ano;
  const ndias=new Date(ano,mes+1,0).getDate(), antes=(ref.getDay()+6)%7;
  let feitos=0,total=0;
  let html=["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"].map(n=>`<div class="cr-mes-dow">${n}</div>`).join("")+"<div></div>".repeat(antes);
  for(let n=1;n<=ndias;n++){
    const d=new Date(ano,mes,n), key=fmt(d), est=STATE.dias[key]||{}, pos=getCicloPos(key), hoje=key===hojeKey;
    if((STATE.inicio&&key<STATE.inicio)||(STATE.prova&&key>STATE.prova)){ html+=`<div class="cr-cel fora"><b>${n}</b></div>`; continue; }
    const seg=new Date(d); seg.setDate(n-(d.getDay()+6)%7);
    const ok=_cronDiaFeito(key,pos===6?getTopicosFracos(seg,key):null), prev=_diaPrevisto(key);
    if(prev){ total++; if(ok) feitos++; }
    let txt="",extra="",acao=`data-action="calCellClick" data-key="${key}"`;
    if(isProvaDay(key)) txt="Prova";
    else if(isRevisaoGeralDay(key)) txt="Revisão Geral";
    else if(isSimuladoDay(key)) txt="Mini Simulado";
    else if(pos===-1){ txt="Descanso"; acao=""; }
    else if(key===STATE.inicio) txt="Orientações do Coach";
    else if(isRetaFinalDay(key)&&pos<=4) txt="Treino";
    else if(tipoDoDia(key)==="reforco") txt="Questões";
    else if(_vivo()&&key<hojeKey&&!getTopicosDiaBase(key).length) txt=ok?"Estudo":"Sem estudo";
    else if(pos===5) txt="Retorno Técnico";
    else if(pos===6) txt="Exercícios";
    else if(est.recuperado) txt="Em revisão";
    else if(est.transferido&&!ok) txt="Transferido";
    else {
      const td=getTopicoDiaByDateObj(d); txt=td?td.mat:"";
      const nota=ok?(est.estrelas||nivelToStars(est.percepcao||"")):0;
      if(nota) extra=`<span class="cr-cel-nota${nota<=2?" baixa":""}">nota ${nota}</span>`;
    }
    const st=ok?"feito":prev&&key<hojeKey&&!est.transferido&&!est.recuperado?"falta":"";
    const cls=["cr-cel",st,hoje?"e-hoje":"",txt==="Descanso"?"livre":"",txt==="Prova"?"prova":""].filter(Boolean).join(" ");
    const lbl=`${n}, ${txt}${ok?", concluído":st?", sem registro":""}${hoje?", hoje":""}`;
    html+=acao?`<button type="button" class="${cls}" ${acao} aria-label="${esc(lbl)}"><b>${n}</b><span>${esc(txt)}</span>${extra}</button>`:`<div class="${cls}"><b>${n}</b><span>${esc(txt)}</span></div>`;
  }
  document.getElementById("mesStat").innerHTML=total?`<span>${feitos} de ${total} <span class="so-pc">dias </span>concluídos</span>`:"";
  document.getElementById("calGrid").innerHTML=html;
}

function getTopicoDiaByDateObj(d){
  return getTopicoDiaByKey(fmt(new Date(d)));
}
function calCellClick(key,isWeekend){
  const cicloClick=getCicloPos(key); if(cicloClick===-1) return;
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const d=parseDate(key); d.setHours(0,0,0,0);
  const dowH=(hoje.getDay()+6)%7;
  const segHoje=new Date(hoje); segHoje.setDate(segHoje.getDate()-dowH);
  const dowD=(d.getDay()+6)%7;
  const segD=new Date(d); segD.setDate(segD.getDate()-dowD);
  const diffSemanas=Math.round((segD-segHoje)/(7*86400000));
  STATE.semanaOffset=diffSemanas; save();
  setCronView("semana");
  scrollAteCard(key);
}
function renderSemana(){
  const seg=getSemanaInicio(), hojeKey=fmt(new Date());
  const fim=new Date(seg); fim.setDate(fim.getDate()+6);
  const m1=_MES_LONGO[seg.getMonth()], m2=_MES_LONGO[fim.getMonth()];
  document.getElementById("semanaRange").textContent=`${seg.getDate()}${m1===m2?"":" de "+m1} a ${fim.getDate()} de ${m2}`;
  renderBarraSemanal(seg);
  let html="";
  for(let i=0;i<7;i++){
    const dia=new Date(seg); dia.setDate(dia.getDate()+i);
    const key=fmt(dia), est=STATE.dias[key]||{}, isHoje=key===hojeKey, isPast=key<hojeKey, pos=getCicloPos(key);
    // Prova > Revisao Geral > Simulado > tipos normais
    if(isProvaDay(key)) html+=renderDiaProva(dia,key,isHoje);
    else if(isRevisaoGeralDay(key)) html+=renderDiaRevisaoGeral(dia,key,isHoje);
    else if(STATE.prova&&key>STATE.prova) html+=_cronCartao({dia,key,classe:"fora",rotulo:"Depois da prova"});
    else if(isSimuladoDay(key)) html+=renderDiaSimulado(dia,key,isHoje);
    else if(STATE.inicio&&key===STATE.inicio) html+=renderDiaNormal(dia,i,key,est,isHoje,isPast);
    else if(STATE.inicio&&key<STATE.inicio) html+=_cronCartao({dia,key,classe:"fora",rotulo:"Antes do início"});
    else if(pos===-1) html+=renderDiaLivre(dia,key,isHoje);
    else if(pos===6) html+=renderDiaDomingo(dia,key,est,isHoje,isPast,getTopicosFracos(seg,key));
    else if(pos===5) html+=renderDiaRetornoTecnico(dia,key,est,isHoje,isPast,getTopicosFracos(seg,key));
    else html+=renderDiaNormal(dia,i,key,est,isHoje,isPast);
  }
  /* Dia aberto na primeira fileira ocupa duas. O caderno pega o que sobrar da
     ultima, e a grade fecha sem buraco. */
  const altos=(html.split('<section class="cr-dia').slice(1,5).filter(h=>/^[^"]*\baberto\b/.test(h))).length;
  html+=renderNotasSemana(seg,altos?4-(7+altos)%4:0);
  document.getElementById("semanaGrid").innerHTML=html;
  setTimeout(()=>repaintAllStars(),0);
}

function getTopicoDia(idx){
  const todos=getSequenciaTopicos();
  const i=((STATE.semanaOffset*5+idx)*3+7)%todos.length;
  return todos[i]||{mat:"Revisão Geral",top:"Conteúdo do Dia",peso:10};
}


/* ══ GRUPO "ACERTO ABAIXO DO ESPERADO", NO RETORNO TÉCNICO ═════════
   O Retorno Técnico lista quem o aluno declarou em média ou baixa
   confiança. Quem se deu 5 estrelas nunca aparecia ali, e é exatamente
   quem mais precisa quando o acerto desmente a nota.

   Decisão do dono em 28/11/2026: entra, mas SEPARADO e identificado.
   Misturar com os declarados apagaria a diferença de origem, e ela
   importa: um grupo é o que o aluno admitiu, o outro é o que a
   medição encontrou. As estrelas vêm junto porque este é o momento
   certo de ele corrigir a própria nota.

   Não repete quem já está na lista de cima: lá entra quem NÃO está em
   alta, e aqui só entra quem está. Os dois conjuntos não se cruzam. */
function _sabMedidosHtml(todosItens,sabKey){
  const linhas=[];
  (todosItens||[]).forEach(f=>{
    const est=STATE.dias[f.key]||{};
    const isTop=f.topIdx!=null;
    const conf=(isTop?(est.percepcoes||{})[f.topIdx]:est.percepcao)||"";
    if(conf!=="alta"||!f.mat||!f.top) return;
    const sin=sinalTopico(f.mat,f.top,conf);
    if(!sin.alerta) return;
    linhas.push(_rtLinha(f,sabKey,`<p><b>${sin.pct}% de acerto</b> nas questões</p>
      <button type="button" class="cr-link sab-refazer" data-action="treinarErradas" data-mat="${esc(f.mat)}" data-top="${esc(f.top)}">Refazer as erradas</button>`));
  });
  if(!linhas.length) return "";
  return `<div class="sab-medidos"><h3>Acerto abaixo do esperado</h3>
    <p>Você deu nota 5, mas as questões mostram outra coisa.</p>${linhas.join("")}</div>`;
}
/* Um topico no Retorno Tecnico: nome e a nota, que pode ser trocada ali. */
function _rtLinha(f,sabKey,extra){
  const est=STATE.dias[f.key]||{}, isTop=f.topIdx!=null, ti=isTop?f.topIdx:null;
  const conf=(isTop?(est.percepcoes||{})[ti]:est.percepcao)||"";
  const cur=(isTop?(est.estrelasList||{})[ti]:est.estrelas)||nivelToStars(conf);
  return `<div class="cr-rt"><div class="multi-topico-text" title="${esc(f.mat||"")}">${esc(f.top)}</div>
    <span class="cr-stars sab-stars" id="${_sabId(f.key,ti)}">${sabStarHTML(f.key,cur,"sab",ti,sabKey)}</span>${extra||""}</div>`;
}

/* Aulas do tópico: só aparecem quando o aluno declarou o cursinho E
   aquele tópico tem vínculo em cursos.js. Mostra o TÍTULO da aula,
   não um genérico "assistir": o aluno reconhece a aula na hora e sabe
   se já viu. Uma aula pode cobrir vários tópicos, então o mesmo botão
   se repete em tópicos diferentes de propósito.
   Abre em aba nova com rel=noopener (link externo, do curso do aluno). */

/* ══════════════════════════════════════════════════════════════════
   MENU DE EXERCÍCIOS
   Duas telas na mesma página: o FILTRO, que segue a regra do Conteúdo
   programático (matéria e depois tópico), e o RUNNER, uma questão por
   vez. O comentário nunca aparece antes da resposta: ele é o prêmio de
   ter respondido, e é onde o aluno aprende de verdade.
   O banco vem de window.QUESTOES_DATA (engine.listarQuestoes) e o
   histórico por questão fica em STATE.questoes.
   ══════════════════════════════════════════════════════════════════ */
/* topicos e uma LISTA de {mat,top}: o aluno estuda dois ou tres assuntos e
   resolve tudo numa sessao so. Lista vazia = banco inteiro (dentro da materia
   escolhida, se houver). */
let _exFiltro={materia:"",topicos:[],niveis:[],soErradas:false,soNaoRespondidas:false};
let _exQuantidade="";
let _exBuscaTop="";   /* texto do campo de busca de topico */
let _exLista=[];      /* [{mat,top,n}] na ordem em que foi desenhada; o data-i das linhas aponta aqui */
let _exSessao=null;   /* {itens, i, respostas:{id:opcao}, verComentario} */

/* Um recorte qualquer ja basta para listar. Antes era obrigatorio
   escolher materia, e por isso a pastilha dizia 'Ainda nao respondi
   (575)' enquanto o rodape dizia '0 disponiveis' e o botao ficava
   apagado: a tela prometia um atalho e recusava honra-lo. Sem materia
   escolhida, nivel e historico valem para o edital inteiro. */
function _exListar(){
  const f=_exFiltro;
  if(!f.materia&&!f.topicos.length&&!f.niveis.length&&!f.soErradas&&!f.soNaoRespondidas) return [];
  return listarQuestoes(STATE.prefeitura,{
    materia:(f.topicos.length||!f.materia||f.materia==="*")?null:f.materia,
    topicos:_exFiltro.topicos,
    niveis:_exFiltro.niveis,
    soErradas:_exFiltro.soErradas,
    soNaoRespondidas:_exFiltro.soNaoRespondidas
  });
}
function _exMarcado(mat,top){
  return _exFiltro.topicos.some(t=>t.mat===mat&&t.top===top);
}
function _exNivelLabel(n){ return n===1?"Fácil":n===2?"Médio":"Difícil"; }

function renderExercicios(){
  const el=document.getElementById("exercicioConteudo");
  if(!el) return;
  if(_exSessao) return renderExercicioRun();

  if(!STATE.prefeitura){
    el.innerHTML=`<div class="ex-vazio">Configure sua certificação para ver os exercícios.</div>`;
    return;
  }
  const cont=contarQuestoes(STATE.prefeitura);
  if(!cont.total){
    el.innerHTML=`<div class="ex-vazio">
      <div style="font-size:2rem;margin-bottom:.5rem">✏️</div>
      <div style="font-weight:700;color:var(--gray-600);margin-bottom:.3rem">O banco de questões ainda não saiu para esta certificação</div>
      <div style="font-size:.83rem">Assim que as questões forem publicadas, elas aparecem aqui organizadas por matéria e tópico.</div>
    </div>${exHistoricoHtml()}`;
    return;
  }

  const topicos=getTopicos();
  const materias=getMaterias();
  /* Só entram na lista matéria e tópico que TÊM questão. Filtro que
     devolve zero é pior do que filtro que não oferece a opção. */
  const matsComQ=materias.filter(m=>(cont.porMateria[m.nome]||0)>0);
  const topsComQ=(_exFiltro.materia?(topicos[_exFiltro.materia]||[]):[])
                   .filter(t=>temQuestoes(STATE.prefeitura,_exFiltro.materia,t));

  const sel=_exListar();
  const nErradas=listarQuestoes(STATE.prefeitura,{soErradas:true}).length;
  const nNovas=listarQuestoes(STATE.prefeitura,{soNaoRespondidas:true}).length;

  const optMat=[`<option value=""${!_exFiltro.materia?" selected":""}>Selecione matéria</option><option value="*"${_exFiltro.materia==="*"?" selected":""}>Todas as matérias</option>`].concat(
    matsComQ.map(m=>`<option value="${esc(m.nome)}"${_exFiltro.materia===m.nome?" selected":""}>${esc(m.nome)} (${cont.porMateria[m.nome]})</option>`)
  ).join("");
  const chipNivel=n=>`<button type="button" class="ex-chip${_exFiltro.niveis.indexOf(n)>-1?" on":""}" data-action="exToggleNivel" data-nivel="${n}">${_exNivelLabel(n)}</button>`;

  /* Lista de tópicos marcáveis. Com 43 tópicos só em Produtos, e 108 no edital
     inteiro, um <select> de escolha única não serve mais: o aluno não acha o
     assunto e não consegue juntar dois. Cada linha é um botão de liga/desliga,
     agrupado por matéria quando ele não escolheu uma. */
  _exLista=[];
  const grupos=(!_exFiltro.materia?[]:_exFiltro.materia==="*"?matsComQ:matsComQ.filter(m=>m.nome===_exFiltro.materia));
  const listaHtml=grupos.map(m=>{
    const tops=(topicos[m.nome]||[]).filter(t=>temQuestoes(STATE.prefeitura,m.nome,t));
    if(!tops.length) return "";
    const linhas=tops.map(t=>{
      const i=_exLista.length;
      const n=getQuestoes(STATE.prefeitura,m.nome,t).length;
      _exLista.push({mat:m.nome,top:t,n});
      const on=_exMarcado(m.nome,t);
      return `<button type="button" class="ex-top-item${on?" on":""}" data-action="exToggleTopico" data-i="${i}"
        data-mat="${esc(m.nome)}" data-busca="${esc(m.nome+" "+t)}" aria-pressed="${on?"true":"false"}">
        <span class="ex-top-check">${on?"✓":""}</span>
        <span class="ex-top-nome">${esc(t)}</span>
        <span class="ex-top-n">${n}</span>
      </button>`;
    }).join("");
    const cab=grupos.length>1
      ? `<div class="ex-top-grupo" data-grupo="${esc(m.nome)}">${esc(m.nome)}</div>` : "";
    return cab+linhas;
  }).join("");

  /* Resumo do banco por matéria. Fica no topo do menu, em pastilhas
     pequenas: no rodapé, depois do histórico, o aluno nunca chegava até
     ele. É informação de contexto, então entra discreta e não compete
     com o filtro, que é o que ele veio fazer. */
  const bancoHtml=materias.map(m=>{
    const n=cont.porMateria[m.nome]||0;
    const tops=(topicos[m.nome]||[]);
    const comQ=tops.filter(t=>temQuestoes(STATE.prefeitura,m.nome,t)).length;
    const dica=n?`${n} questões em ${comQ} de ${tops.length} tópicos`:"ainda sem questões";
    return `<span class="ex-banco-item${n?"":" off"}" title="${esc(m.nome)}: ${esc(dica)}"><b>${esc(m.nome)}</b><i>${n}</i></span>`;
  }).join("");

  /* A numeracao acompanha o que esta na tela. A linha de topicos so
     aparece depois que ele escolhe a materia, e a numeracao fixa deixava
     a tela contando 1, 3, 4: passo some, numero fica, e o aluno procura
     um passo 2 que nao existe. */
  const temTops=!!_exFiltro.materia;
  let _p=0; const passo=()=>++_p;

  el.innerHTML=`
    <div class="ex-banco">
      <div class="ex-banco-topo">
        <span class="ex-banco-tit">Banco disponível</span>
        <span class="ex-banco-tot">${cont.total} questões · ${cont.topicosComQuestao} tópicos</span>
      </div>
      <div class="ex-banco-lista">${bancoHtml}</div>
    </div>
    <div class="ex-filtro">
      <div class="ex-linha">
        <label class="ex-lab" for="exMateria">${passo()}. Matéria</label>
        <select class="form-input ex-sel-materia" id="exMateria" data-change="exMateria">${optMat}</select>
      </div>
      <div class="ex-linha ex-linha-tops"${temTops?"":" hidden"}>
        <label class="ex-lab">${temTops?passo()+". ":""}Tópicos</label>
        <div class="ex-tops">
          <div class="ex-tops-topo">
            <input type="text" class="form-input ex-tops-busca" id="exBuscaTop" data-input="exBuscarTopico"
                   placeholder="Buscar tópico pelo nome" value="${esc(_exBuscaTop)}" autocomplete="off" spellcheck="false">
            <button type="button" class="ex-btn-mini" data-action="exMarcarVisiveis">Marcar os visíveis</button>
            <button type="button" class="ex-btn-mini" data-action="exLimparTopicos">Limpar</button>
          </div>
          <div class="ex-tops-lista" id="exTopsLista">${listaHtml}</div>
          <div class="ex-tops-nada" id="exTopsNada" hidden>Nenhum tópico com esse nome.</div>
          <div class="ex-tops-sel" id="exTopsSel"></div>
        </div>
      </div>
      <div class="ex-linha" id="exLinhaNivel">
        <label class="ex-lab">${passo()}. Nível</label>
        <div class="ex-chips">${chipNivel(1)}${chipNivel(2)}${chipNivel(3)}
          <span class="ex-chips-sep" aria-hidden="true"></span>
          <button type="button" class="ex-chip ex-chip-hist${_exFiltro.soErradas?" on":""}" data-action="exToggleErradas" title="Só as questões que você errou da última vez">❌ Só as que errei${nErradas?" ("+nErradas+")":""}</button>
          <button type="button" class="ex-chip ex-chip-hist${_exFiltro.soNaoRespondidas?" on":""}" data-action="exToggleNovas" title="Só as questões que você ainda não respondeu nenhuma vez">📝 Ainda não respondi${nNovas?" ("+nNovas+")":""}</button>
        </div>
      </div>
      <div class="ex-rodape">
        <div class="ex-rodape-esq">
          <label class="ex-qtd-lab" for="exQuantidade">${passo()}. Quantidade</label>
          <input class="form-input ex-qtd-input" id="exQuantidade" type="number" min="1" step="1" value="${esc(_exQuantidade)}" placeholder="Ex.: 10" data-input="exQuantidade">
          <div class="ex-conta" id="exConta"><strong>${sel.length}</strong> ${sel.length===1?"questão selecionada":"questões selecionadas"}</div>
        </div>
        <div class="ex-rodape-acoes">
          <button type="button" class="ex-btn-sec" data-action="exLimparFiltro">Limpar filtro</button>
          <button type="button" class="ex-btn" id="exBtnComecar" data-action="exComecar"${sel.length?"":" disabled"}>▶ Começar</button>
        </div>
      </div>
    </div>
    ${sel.length?"":`<div class="ex-vazio">Escolha uma matéria, marque tópicos ou use um filtro de nível ou de histórico para montar a sessão.</div>`}
    ${exHistoricoHtml()}`;

  /* Depois de redesenhar, reaplica o texto da busca sobre as linhas novas e
     escreve os números do rodapé. Sem isto, mudar o nível apagaria o efeito
     visual da busca que o aluno tinha acabado de digitar. */
  exBuscarTopico(_exBuscaTop);
}

/* ══ CHEGADA POR ATALHO NA TELA DE EXERCÍCIOS ═════════════════════
   Quem chega aqui pelo "Responder questões" do conteúdo, ou pelo botão
   de refazer as erradas, já teve matéria e tópico escolhidos pelo
   próprio atalho. Duas correções para a tela não parecer que ignorou
   isso (pedido do dono em 28/11/2026):

   1. A busca de tópico nasce preenchida com o nome do tópico, então a
      lista mostra só ele em vez dos 25 da matéria. É o mesmo efeito de
      digitar o nome na caixa, e o aluno desfaz apagando o texto.
   2. A tela rola até o passo do Nível, que é o primeiro que ainda
      depende dele. Parar no topo obrigava a rolar duas telas para achar
      o que faltava decidir.

   O desconto de 80px é a barra fixa do topo, que cobriria o rótulo. */
function _exChegadaPorAtalho(top){
  _exBuscaTop=top||"";
  _exQuantidade="";
  navTo("exercicios");
  requestAnimationFrame(()=>{
    const el=document.getElementById("exLinhaNivel");
    if(!el){ window.scrollTo(0,0); return; }
    const y=el.getBoundingClientRect().top+window.scrollY-80;
    window.scrollTo({top:Math.max(0,y),behavior:"smooth"});
  });
}

/* ── Ações do filtro ── */
function exSetMateria(v){
  /* Mantém os tópicos para combinar matérias na mesma sessão. */
  _exFiltro.materia=v||""; if(!_exFiltro.materia) _exFiltro.topicos=[]; _exBuscaTop=""; renderExercicios();
}

/* Marca e desmarca SEM redesenhar o painel. Redesenhar apagaria o foco do
   campo de busca, e o aluno marca vários tópicos seguidos digitando. */
function exToggleTopico(i){
  const item=_exLista[+i]; if(!item) return;
  const k=_exFiltro.topicos.findIndex(t=>t.mat===item.mat&&t.top===item.top);
  const ligar=(k===-1);
  if(ligar) _exFiltro.topicos.push({mat:item.mat,top:item.top});
  else _exFiltro.topicos.splice(k,1);
  const el=document.querySelector('#exTopsLista .ex-top-item[data-i="'+i+'"]');
  if(el){
    el.classList.toggle("on",ligar);
    el.setAttribute("aria-pressed",ligar?"true":"false");
    const c=el.querySelector(".ex-top-check"); if(c) c.textContent=ligar?"✓":"";
  }
  _exAtualizarContagem();
}

/* Busca por nome. Esconde e mostra o que já está desenhado, em vez de
   redesenhar: é o que preserva o cursor. Mesma solução da busca do
   Conteúdo programático. */
function exBuscarTopico(v){
  _exBuscaTop=v||"";
  const alvo=_normBusca(_exBuscaTop);
  const linhas=document.querySelectorAll("#exTopsLista .ex-top-item");
  let visiveis=0;
  linhas.forEach(el=>{
    const bate=!alvo||_normBusca(el.dataset.busca||"").indexOf(alvo)>-1;
    el.hidden=!bate;
    if(bate) visiveis++;
  });
  document.querySelectorAll("#exTopsLista .ex-top-grupo").forEach(h=>{
    const m=h.dataset.grupo||"";
    const algum=[...document.querySelectorAll("#exTopsLista .ex-top-item")]
      .some(e=>!e.hidden&&(e.dataset.mat||"")===m);
    h.hidden=!algum;
  });
  const nada=document.getElementById("exTopsNada");
  if(nada) nada.hidden=(visiveis>0);
  _exAtualizarContagem();
}

function exMarcarVisiveis(){
  document.querySelectorAll("#exTopsLista .ex-top-item").forEach(el=>{
    if(el.hidden) return;
    const item=_exLista[+el.dataset.i]; if(!item) return;
    if(_exMarcado(item.mat,item.top)) return;
    _exFiltro.topicos.push({mat:item.mat,top:item.top});
    el.classList.add("on"); el.setAttribute("aria-pressed","true");
    const c=el.querySelector(".ex-top-check"); if(c) c.textContent="✓";
  });
  _exAtualizarContagem();
}

function exLimparTopicos(){
  _exFiltro.topicos=[];
  document.querySelectorAll("#exTopsLista .ex-top-item").forEach(el=>{
    el.classList.remove("on"); el.setAttribute("aria-pressed","false");
    const c=el.querySelector(".ex-top-check"); if(c) c.textContent="";
  });
  _exAtualizarContagem();
}

/* Atualiza só os números do rodapé. Chamado por toda marcação e por toda
   digitação na busca, então tem de ser barato e não redesenhar nada. */
function _exAtualizarContagem(){
  const sel=_exListar();
  const conta=document.getElementById("exConta");
  if(conta) conta.textContent=_exQuantidadeValida()?Math.min(Number(_exQuantidade),sel.length)+" questões na sessão · "+sel.length+" disponíveis":"Informe a quantidade · "+sel.length+" questões disponíveis";
  const btn=document.getElementById("exBtnComecar");
  if(btn) btn.disabled=!sel.length||!_exQuantidadeValida();
  const marc=document.getElementById("exTopsSel");
  if(marc){
    const n=_exFiltro.topicos.length;
    if(!n){
      marc.textContent="Sem marcações: usar todos os tópicos da matéria escolhida. Marque tópicos e troque de matéria para combinar assuntos.";
    } else {
      /* Os nomes na tela, e não só a contagem: o aluno marca por busca e os
         tópicos escolhidos costumam ficar fora da parte visível da lista. */
      const nomes=_exFiltro.topicos.slice(0,4).map(t=>esc(t.top)).join(" · ");
      const resto=n>4?` e mais ${n-4}`:"";
      marc.innerHTML=`<strong>${n} ${n===1?"tópico":"tópicos"}</strong>: ${nomes}${resto}`;
    }
    marc.classList.toggle("on",n>0);
  }
}
function exToggleNivel(n){
  n=parseInt(n,10);
  const i=_exFiltro.niveis.indexOf(n);
  if(i>-1) _exFiltro.niveis.splice(i,1); else _exFiltro.niveis.push(n);
  renderExercicios();
}
function exToggleErradas(){
  _exFiltro.soErradas=!_exFiltro.soErradas;
  if(_exFiltro.soErradas) _exFiltro.soNaoRespondidas=false;
  renderExercicios();
}
/* "Ainda não respondi" e "Só as que errei" se excluem por definição: para
   errar da última vez a questão precisou ser respondida. Ligar os dois
   juntos devolveria zero sempre, e filtro que devolve zero e pior do que
   filtro que nao existe. */
function exToggleNovas(){
  _exFiltro.soNaoRespondidas=!_exFiltro.soNaoRespondidas;
  if(_exFiltro.soNaoRespondidas) _exFiltro.soErradas=false;
  renderExercicios();
}
function exLimparFiltro(){ _exQuantidade=""; _exFiltro={materia:"",topicos:[],niveis:[],soErradas:false,soNaoRespondidas:false}; _exBuscaTop=""; renderExercicios(); }

/* Embaralhar é decisão da tela, e não do engine, para o motor continuar
   testável. Fisher-Yates sobre a lista já filtrada. */
function _embaralhar(a){
  const r=a.slice();
  for(let i=r.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=r[i]; r[i]=r[j]; r[j]=t; }
  return r;
}
function _exQuantidadeValida(){ return Number.isSafeInteger(Number(_exQuantidade))&&Number(_exQuantidade)>0; }
function exComecar(){
  if(!_exQuantidadeValida()) return;
  const itens=_exListar();
  if(!itens.length) return;
  _exSessao={itens:_embaralhar(itens).slice(0,_exQuantidade),i:0,respostas:{},verComentario:false};
  renderExercicios(); window.scrollTo(0,0);
}
function exSair(){
  const revisao=_exSessao&&_exSessao.revisao;
  if(revisao&&!_exSessao.resultadoSalvo&&!confirm("Sair desta sessão? As respostas já dadas ficam no histórico, mas a nota final só é salva ao responder todas as questões.")) return;
  _exSessao=null;
  if(revisao) navTo(revisao.tipo==="mini"?"simulado":"revisoes"); else renderExercicios();
  window.scrollTo(0,0);
}

/* ── Runner ── */
/* Clicar na alternativa passou a SELECIONAR, e a correcao so acontece no
   botao Responder. Pedido do dono em 19/09/2026: no celular o toque errado
   queimava a questao, porque a resposta e unica e nao volta atras. A selecao
   vive em _exSessao.selecao e morre a cada questao. */
function exSelecionar(op){
  if(!_exSessao) return;
  const item=_exSessao.itens[_exSessao.i];
  if(!item||_exSessao.respostas[item.q.id]!==undefined) return;
  _exSessao.selecao=(_exSessao.selecao===op)?null:op;
  renderExercicioRun();
}
function exResponder(id,opcao){
  if(!_exSessao||_exSessao.respostas[id]!==undefined) return;   // resposta é única
  if(!opcao) return;
  const item=_exSessao.itens[_exSessao.i];
  if(!item||item.q.id!==id) return;
  const acertou=(opcao===item.q.gabarito);
  _exSessao.respostas[id]=opcao;
  _exSessao.selecao=null;
  _exSessao.animar=true;   // so a renderizacao logo apos responder anima
  registrarResposta(id,opcao,acertou);
  /* Responder pode fechar a caixa "Exercícios Resolvidos" do dia daquele
     tópico, se todos os tópicos do dia já tiverem questão respondida. */
  if(typeof reavaliarDiasAutomaticos==="function") reavaliarDiasAutomaticos();
  if(typeof registrarEstudoEmDiaLivre==="function") registrarEstudoEmDiaLivre();
  revSalvarResultado(_exSessao);
  _carimbarRegistro&&_carimbarRegistro(fmt(new Date()));
  save();
  renderExercicioRun();
}
function exVerComentario(){ _exSessao.verComentario=true; renderExercicioRun(); }
function exProxima(){
  if(!_exSessao) return;
  _exSessao.i++; _exSessao.verComentario=false; _exSessao.selecao=null;
  renderExercicioRun(); window.scrollTo(0,0);
}
/* Refazer a revisão ou o simulado inteiro, do fim da sessão. Os três
   formatos são montados pelo sistema, então refazer é um novo sorteio
   com o mesmo bloco, sem nada para perguntar ao aluno. */
function exRefazerAtividade(){
  const r=_exSessao&&_exSessao.revisao;
  if(!r) return;
  _exSessao=null;
  if(r.tipo==="mini") return iniciarSimulado(miniBloco(r.rid?"mini:"+r.rid:r.key));
  if(r.tipo==="geral") return iniciarSimulado(rgBloco(r.key));
  const bloco=buildBlocosRevisao().find(b=>b.num===r.num);
  if(!bloco) return navTo("revisoes");
  iniciarBlocoQuestoes(bloco);
}
function exRefazerErradas(){
  const erradas=_exSessao.itens.filter(it=>{
    const op=_exSessao.respostas[it.q.id];
    return op!==undefined&&op!==it.q.gabarito;
  });
  if(!erradas.length) return exSair();
  _exSessao={itens:_embaralhar(erradas),i:0,respostas:{},verComentario:false};
  renderExercicioRun(); window.scrollTo(0,0);
}

function renderExercicioRun(){
  const el=document.getElementById("exercicioConteudo");
  if(!el||!_exSessao) return;
  const S=_exSessao;

  if(S.i>=S.itens.length) return renderExercicioFim();

  const item=S.itens[S.i], q=item.q;
  const dada=S.respostas[q.id];
  const respondida=dada!==undefined;
  /* A animacao vale uma renderizacao so. Sem isto, abrir o comentario
     redesenha a tela e o efeito toca de novo, o que cansa. */
  const anim=!!S.animar; S.animar=false;
  const acertou=respondida&&dada===q.gabarito;
  const letras=Object.keys(q.alternativas);
  const pct=Math.round((S.i/S.itens.length)*100);

  const alts=letras.map(k=>{
    let cls="ex-alt";
    if(respondida){
      if(k===q.gabarito) cls+=" certa"+(anim?(dada===q.gabarito?" anim-certa":" anim-revela"):"");
      else if(k===dada)  cls+=" errada"+(anim?" anim-errada":"");
      else               cls+=" apagada";
    } else if(S.selecao===k) cls+=" escolhida";
    const fb=(respondida&&k===dada&&!acertou&&q.feedback&&q.feedback[k])
      ?`<div class="ex-alt-fb">${q.feedback[k]}</div>`:"";
    return `<button type="button" class="${cls}" data-action="exSelecionar" data-op="${esc(k)}" aria-pressed="${S.selecao===k}"${respondida?" disabled":""}>
      <span class="ex-alt-letra">${k.toUpperCase()}</span>
      <span class="ex-alt-txt">${q.alternativas[k]}${fb}</span>
    </button>`;
  }).join("");

  const veredito=!respondida?"":
    `<div class="ex-veredito ${acertou?"ok":"nao"}${anim?" anim-veredito":""}">${acertou?"✅ Você acertou":"❌ Resposta certa: "+q.gabarito.toUpperCase()}</div>`;

  /* Antes de responder, a unica acao e confirmar. O botao nasce desabilitado
     e so acende quando existe alternativa escolhida. */
  const confirmar=respondida?"":
    `<div class="ex-confirmar">
       <button type="button" class="ex-btn ex-btn-responder" data-action="exResponder" data-id="${esc(q.id)}" data-op="${esc(S.selecao||"")}"${S.selecao?"":" disabled"}>Responder</button>
       <span class="ex-dica-sel">${S.selecao?"Alternativa "+S.selecao.toUpperCase()+" escolhida":"Escolha uma alternativa"}</span>
     </div>`;

  const acoes=!respondida?"":
    `<div class="ex-acoes">
       ${S.verComentario?"":`<button type="button" class="ex-btn-sec" data-action="exVerComentario">📖 Ver comentário</button>`}
       <button type="button" class="ex-btn" data-action="exProxima">${S.i+1<S.itens.length?"Próxima →":"Ver resultado →"}</button>
     </div>`;

  const comentario=(respondida&&S.verComentario)
    ?`<div class="ex-coment"><div class="ex-coment-tit">📖 Comentário</div>${q.comentario}</div>`:"";

  el.innerHTML=`
    <div class="ex-run">
      ${S.revisao?`<h3 class="rev-sessao-titulo">${S.revisao.tipo==="mini"?"Mini Simulado":"Revisão"} ${esc(S.revisao.num)}</h3>`:""}
      <div class="ex-run-topo">
        <button type="button" class="ex-voltar" data-action="exSair">← Sair</button>
        <div class="ex-prog"><div class="ex-prog-fill" style="width:${pct}%"></div></div>
        <div class="ex-passo">${S.i+1} de ${S.itens.length}</div>
      </div>
      <div class="ex-migalha">${esc(item.mat)} · ${esc(item.top)} <span class="ex-nivel n${q.nivel}">${_exNivelLabel(q.nivel)}</span></div>
      <div class="ex-enunciado">${q.enunciado}</div>
      <div class="ex-alts">${alts}</div>
      ${confirmar}${veredito}${comentario}${acoes}
    </div>`;
}

/* Aproveitamento por tópico, do pior para o melhor. O percentual é o que
   importa aqui: 3 de 5 e 30 de 50 são o mesmo desempenho, e é essa medida que
   um dia vai alimentar o nível de confiança. A fração fica ao lado porque
   3 de 5 e 30 de 50 têm confiança estatística muito diferente. */
function _exResumoPorTopico(porTopico){
  const chaves=Object.keys(porTopico);
  /* Se tudo veio da mesma matéria, o nome dela repetido em toda linha só rouba
     espaço do que importa, que é o nome do tópico. */
  const umaMateria=new Set(chaves.map(k=>porTopico[k].mat)).size===1;
  const linhas=chaves.map(k=>{
    const r=porTopico[k];
    return {nome:umaMateria?r.top:k,ok:r.ok,n:r.n,pct:Math.round((r.ok/r.n)*100)};
  }).sort((a,b)=>a.pct-b.pct||b.n-a.n);
  if(!linhas.length) return "";
  const abaixo=linhas.filter(l=>l.pct<70).length;
  const recado=abaixo
    ? `${abaixo} ${abaixo===1?"tópico ficou":"tópicos ficaram"} abaixo dos 70%. ${abaixo===1?"Ele aparece":"Eles aparecem"} primeiro na lista.`
    : "Todos os tópicos acima dos 70%.";
  return `<div class="ex-fim-titulo">Aproveitamento por tópico</div>
    <div class="ex-fim-lista">${linhas.map(l=>{
      const c=l.pct>=70?"cb-green":l.pct>=50?"cb-yellow":"cb-red";
      const cor=l.pct>=70?"var(--green)":l.pct>=50?"var(--yellow-viv)":"var(--red-viv)";
      return `<div class="ex-fim-item">
        <span class="ex-fim-nome">${esc(l.nome)}</span>
        <span class="ex-fim-frac">${l.ok} de ${l.n}</span>
        <span class="ex-fim-badge ${c}">${l.pct}%</span>
        <span class="ex-fim-bar"><i style="width:${l.pct}%;background:${cor}"></i></span>
      </div>`;
    }).join("")}</div>
    <div class="ex-fim-recado">${recado}</div>`;
}

function renderExercicioFim(){
  const el=document.getElementById("exercicioConteudo");
  const S=_exSessao;
  const total=S.itens.length;
  let acertos=0;
  const porTopico={};
  S.itens.forEach(it=>{
    const ok=S.respostas[it.q.id]===it.q.gabarito;
    if(ok) acertos++;
    const k=it.mat+" · "+it.top;
    if(!porTopico[k]) porTopico[k]={ok:0,n:0,mat:it.mat,top:it.top};
    porTopico[k].n++; if(ok) porTopico[k].ok++;
  });
  const pct=total?Math.round((acertos/total)*100):0;
  /* 70% é a nota de corte da CPA. A régua da tela é a régua da prova. */
  const cor=pct>=70?"var(--green)":pct>=50?"var(--yellow)":"var(--red)";
  const recado=pct>=70?"Acima da nota de corte de 70%. Siga assim."
    :pct>=50?"Ainda abaixo dos 70% que a prova exige. Volte ao conteúdo dos tópicos em vermelho."
    :"Bem abaixo do corte. Vale reler o conteúdo antes de resolver mais questões.";
  const erradas=total-acertos;

  el.innerHTML=`
    <div class="ex-fim">
      ${S.revisao?`<h3>Resultado da ${S.revisao.tipo==="mini"?"Mini Simulado":"Revisão"} ${esc(S.revisao.num)}</h3><p>Nota final: ${esc((10*acertos/total).toFixed(1))} / 10</p>`:""}
      <div class="ex-fim-nota" style="color:${cor}">${pct}%</div>
      <div class="ex-fim-sub">${acertos} de ${total} ${total===1?"questão":"questões"}</div>
      <div class="ex-fim-recado">${S.revisao?(S.revisao.tipo==="geral"?"Resultado salvo e registrado no cronograma.":"Resultado salvo. Os tópicos desta atividade já foram marcados como revisados e o dia entrou no histórico do cronograma."):recado}</div>
      ${S.revisao?revResultadoHtml((STATE.revisoesResultados||{})[S.revisao.id]):""}
      ${_exResumoPorTopico(porTopico)}
      <div class="ex-acoes" style="justify-content:center">
        ${erradas&&!S.revisao?`<button type="button" class="ex-btn-sec" data-action="exRefazerErradas">↻ Refazer as ${erradas} que errei</button>`:""}
        ${S.revisao?`<button type="button" class="ex-btn-sec" data-action="exRefazerAtividade">↻ Refazer ${S.revisao.tipo==="mini"?"o Mini Simulado":S.revisao.tipo==="geral"?"a Revisão Geral":"a revisão"}</button>`:""}
        <button type="button" class="ex-btn" data-action="exSair">${S.revisao?(S.revisao.tipo==="mini"?"Voltar aos Mini Simulados":"Voltar às revisões"):"Voltar aos exercícios"}</button>
      </div>
    </div>`;
}

/* ── CONTEÚDO DE ESTUDO DO TÓPICO ──────────────────────────────────
   O botão só existe quando aquele tópico tem texto publicado
   (engine.temConteudo). Tópico sem conteúdo não mostra botão morto:
   o aluno nunca clica em algo que abre uma tela vazia.
   Ocupa o mesmo lugar do antigo _btnAula, no card de dia único, em
   cada linha do dia multi-tópico e na tela Hoje. */
let _conteudoAtual=null;        // {mat, top} do tópico aberto
let _conteudoVoltarPara=null;   // de onde o aluno veio, para o botão voltar

function _btnConteudo(mat,top,rotulo){
  if(!temConteudo(STATE.prefeitura,mat,top)) return "";
  return `<div class="cont-acao"><button class="cont-btn" type="button" data-action="abrirConteudo" data-mat="${esc(mat)}" data-top="${esc(top)}">${rotulo?esc(rotulo):"📖 Ler o conteúdo"}</button></div>`;
}

function abrirConteudo(mat,top){
  if(!getConteudo(STATE.prefeitura,mat,top)) return;
  /* Abrir a aula marca "Conteúdo Lido" no dia em que o tópico está. Decisão
     do dono de 29/11: abrir conta, sem medir rolagem. Ver o bloco MARCAÇÃO
     AUTOMÁTICA em engine.js para o porquê de cada regra. */
  let _mudou=(typeof registrarLeituraTopico==="function")&&registrarLeituraTopico(mat,top);
  if(typeof registrarEstudoEmDiaLivre==="function"&&registrarEstudoEmDiaLivre()) _mudou=true;
  if(_mudou) save();
  _conteudoAtual={mat,top};
  _conteudoVoltarPara=STATE.pagina==="conteudo"?_conteudoVoltarPara:STATE.pagina;
  navTo("conteudo");
  /* O html tem rolagem suave. Sem o "instant", o Próximo conteúdo saía do
     fim de uma aula e atravessava a outra inteira de baixo para cima. */
  window.scrollTo({top:0,behavior:"instant"});
}

/* As seções chegam como HTML já montado pelo conversor, a partir de um
   subconjunto fechado de Markdown validado contra lista branca de tags.
   É dado de build, como editais.js, então entra sem esc(). Título de
   matéria e tópico vêm do editais.js e passam por esc() assim mesmo,
   porque é barato e mantém a regra visível para quem ler depois. */
function renderConteudo(){
  const el=document.getElementById("conteudoBody");
  if(!el) return;
  const c=_conteudoAtual&&getConteudo(STATE.prefeitura,_conteudoAtual.mat,_conteudoAtual.top);
  if(!c){
    el.innerHTML=`<div class="cont-vazio">Nenhum conteúdo aberto. Volte ao cronograma e toque em "Ler o conteúdo" no tópico do dia.</div>`;
    return;
  }
  const {mat,top}=_conteudoAtual;
  const a=_contMontar(c);
  const bloco=s=>`<section class="cont-sec cont-${s.cls}"><h2 id="${s.id}" tabindex="-1">${s.tit}</h2>${s.html}</section>`;
  el.innerHTML=
    `<div class="cont-topo">
       <button class="cont-voltar" type="button" data-action="voltarDoConteudo">← Voltar</button>
       <div class="cont-mat">${esc(mat)}</div>
     </div>
     <h1 class="cont-titulo">${esc(top)}</h1>
     <p class="cont-frase">${esc(c.frase)}</p>`
    + _contIndiceHTML(a)
    + a.map(bloco).join("")
    + _contRodapeHTML(mat,top);
  /* Tabela que não coube rola dentro da própria caixa. Só essa entra na
     ordem do teclado: parada de Tab em tabela que já cabe é ruído. */
  el.querySelectorAll(".cont-tab").forEach(t=>{
    if(t.scrollWidth>t.clientWidth+1){ t.tabIndex=0; t.setAttribute("role","region"); t.setAttribute("aria-label","Tabela, role para o lado"); }
  });
  _contMarcarIndice();
}

/* Monta as seções da aula na ordem da leitura. É pura de propósito, para o
   teste rodar sem DOM. Os subtítulos do Conteúdo ganham id porque o índice
   aponta para eles. */
function _contMontar(c){
  const subs=[];
  const corpo=_contTexto(c.corpo).replace(/<h3>([\s\S]*?)<\/h3>/g,(_,t)=>{
    const id="cont-t"+(subs.length+1);
    subs.push({id,tit:t.replace(/<[^>]+>/g,"")});
    return `<h3 id="${id}" tabindex="-1">${t}</h3>`;
  });
  return [
    {cls:"prova",  tit:_contRotulo("prova"),        html:_contTexto(c.prova)},
    {cls:"corpo",  tit:"Conteúdo",                  html:corpo, subs},
    {cls:"cliente",tit:"Na conversa com o cliente", html:_contTexto(c.cliente)},
    {cls:"peg",    tit:_contRotulo("pegadinhas"),   html:_contTexto(c.pegadinhas)},
    {cls:"cartao", tit:"Cartão de revisão",         html:_contTexto(c.cartao)},
  ].filter(s=>s.html).map(s=>({...s,id:"cont-s-"+s.cls}));
}
/* Dois acertos no HTML que vem do conversor: valor em reais não quebra entre
   o cifrão e o número, e toda tabela ganha caixa própria. Sem a caixa, no
   celular a última coluna saía da tela e o overflow-x:hidden do body
   impedia o aluno de chegar nela. */
function _contTexto(h){
  return (h||"")
    .replace(/R\$ (?=\d)/g,"R$\u00a0")
    .replace(/(R\$\u00a0[\d.,]+) (?=mil|bi|tri)/g,"$1\u00a0")
    .replace(/<table>/g,'<div class="cont-tab"><table>').replace(/<\/table>/g,"</table></div>");
}
/* Um índice só, duas formas: coluna ao lado do texto no computador e uma
   linha de atalhos no celular. Lá os subtítulos somem e a primeira seção
   também, porque ela já vem logo abaixo. */
function _contIndiceHTML(a){
  const link=(id,tit,cls)=>`<button type="button" class="cont-ind-l ${cls}" data-action="contIr" data-alvo="${id}">${tit}</button>`;
  return `<nav class="cont-indice" aria-label="Partes da aula"><div class="cont-ind-caixa"><div class="cont-ind-tit">Nesta aula</div>${
    a.map(s=>link(s.id,s.tit,"cont-ind-s cont-ind-"+s.cls)+(s.subs||[]).map(x=>link(x.id,x.tit,"cont-ind-t")).join("")).join("")
  }</div></nav>`;
}
function contIr(id){
  const h=document.getElementById(id);
  if(!h) return;
  const calmo=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  h.scrollIntoView({behavior:calmo?"auto":"smooth",block:"start"});
  h.focus({preventScroll:true});
}
/* Marca no índice onde o aluno está: o último título que já passou do
   primeiro terço da tela. No fim da página vale o último, que pode não ter
   altura para subir até lá. */
function _contMarcarIndice(){
  if(STATE.pagina!=="conteudo") return;
  const links=[...document.querySelectorAll("#conteudoBody .cont-ind-l")];
  if(!links.length) return;
  const fim=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4;
  let atual=links[0];
  links.forEach(l=>{
    const h=document.getElementById(l.dataset.alvo);
    if(h&&(fim||h.getBoundingClientRect().top<window.innerHeight/3)) atual=l;
  });
  links.forEach(l=>l===atual?l.setAttribute("aria-current","true"):l.removeAttribute("aria-current"));
  /* Aula com muitos subtítulos: o índice rola sozinho para o item marcado
     não ficar fora da caixa. Mexe só no scrollTop dela, nunca na página. */
  const cx=atual.closest(".cont-ind-caixa");
  if(cx&&cx.scrollHeight>cx.clientHeight){
    const c=cx.getBoundingClientRect(),r=atual.getBoundingClientRect();
    if(r.top<c.top) cx.scrollTop-=c.top-r.top+8;
    else if(r.bottom>c.bottom) cx.scrollTop+=r.bottom-c.bottom+8;
  }
}
let _contQuadro=0;
window.addEventListener("scroll",()=>{
  if(_contQuadro) return;
  _contQuadro=requestAnimationFrame(()=>{ _contQuadro=0; _contMarcarIndice(); });
},{passive:true});

/* ── RODAPÉ DA AULA ──────────────────────────────────────────────────────
   Fecha o ciclo de leitura sem obrigar o aluno a voltar ao cronograma:
   ele avalia a confiança (a mesma nota das estrelas, que alimenta as
   revisões), vai para os exercícios já filtrados no tópico que acabou de
   ler, ou segue para o próximo conteúdo publicado. */

/* Onde este tópico cai na agenda. Devolve {key, ti, percepcao} ou null
   quando não há plano ou o tópico está além do limite de conteúdo. */
function _contAgenda(mat,top){
  if(typeof indexarAgendaTopicos!=="function") return null;
  const idx=indexarAgendaTopicos();
  return idx[_normTexto(mat)+"|"+_normTexto(top)]||null;
}
/* Estrelas já registradas para o tópico. Dia multi guarda em estrelasList[ti]. */
function _contEstrelas(ag){
  if(!ag) return 0;
  const est=STATE.dias[ag.key]||{};
  if(ag.ti!=null) return (est.estrelasList||{})[ag.ti]||nivelToStars((est.percepcoes||{})[ag.ti]||"")||0;
  return est.estrelas||nivelToStars(est.percepcao||"")||0;
}
/* Próximo tópico do edital que tenha texto publicado. Percorre matérias e
   tópicos na ordem do edital e pula o que ainda não foi escrito, para o
   botão nunca abrir uma tela vazia. */
function _contProxTopico(mat,top){
  const tops=getTopicos(), mats=getMaterias(), seq=[];
  mats.forEach(m=>(tops[m.nome]||[]).forEach(t=>seq.push({mat:m.nome,top:t})));
  const i=seq.findIndex(x=>x.mat===mat&&x.top===top);
  if(i<0) return null;
  for(let j=i+1;j<seq.length;j++)
    if(temConteudo(STATE.prefeitura,seq[j].mat,seq[j].top)) return seq[j];
  return null;
}
/* Primeiro tópico do cronograma ainda não avaliado que já tenha texto
   publicado. Alimenta o botão do dia de descanso e devolve {mat,top} ou null.

   Não filtra por data de propósito: quem está atrasado precisa do tópico
   que ficou para trás, e quem está em dia recebe o próximo. A ordem é a do
   cronograma, então nos dois casos vem o primeiro que falta.

   Atenção ao usar `_hoje` aqui: aquela é variável local da tela de setup, e
   referenciá-la neste escopo derrubava a tela Hoje inteira no dia livre. */
function _proxConteudoDoPlano(){
  if(typeof indexarAgendaTopicos!=="function"||!STATE.inicio) return null;
  const idx=indexarAgendaTopicos();
  const itens=[];
  Object.keys(idx).forEach(function(k){
    const ag=idx[k];
    if(ag.percepcao) return;
    /* O índice guarda o dia e a POSIÇÃO do tópico, não o nome. Pegar
       tops[0] devolveria sempre o primeiro tópico do dia, mesmo quando o
       que falta é o quarto. */
    const tops=getTopicosDoDia(ag.key);
    const t=(ag.ti==null)?tops[0]:tops[ag.ti];
    if(!t) return;
    itens.push({key:ag.key,ti:(ag.ti==null?0:ag.ti),mat:t.mat,top:t.top});
  });
  itens.sort(function(a,b){ return a.key<b.key?-1:a.key>b.key?1:(a.ti-b.ti); });
  for(let i=0;i<itens.length;i++){
    if(temConteudo(STATE.prefeitura,itens[i].mat,itens[i].top))
      return {mat:itens[i].mat,top:itens[i].top};
  }
  return null;
}
/* Duas seções da aula mudam de nome quando o edital é uma formação:
   "o que cai na prova" e "pegadinhas" só fazem sentido onde existe banca.
   O conversor valida os mesmos nomes (SECOES_FORMACAO) e grava nas mesmas
   chaves do bundle, `prova` e `pegadinhas`, que ficaram por herança e o
   aluno nunca vê. */
function _contRotulo(chave){
  const ed=(typeof EDITAIS!=="undefined"&&EDITAIS[STATE.prefeitura])||{};
  const form=ed.tipo==="formacao";
  if(chave==="prova") return form?"O que esperamos que você aprenda":"O que cai na prova";
  return form?"Erros comuns":"Pegadinhas";
}

function _contRodapeHTML(mat,top){
  const ag=_contAgenda(mat,top);
  const n=_contEstrelas(ag);
  const prox=_contProxTopico(mat,top);
  const temQ=temQuestoes(STATE.prefeitura,mat,top);
  const nota=ag
    ? `<div class="cont-rod-tit">Qual sua confiança neste tópico?</div>
       <div class="cont-rod-stars" role="group" aria-label="Avaliar confiança de 1 a 5">${
         [1,2,3,4,5].map(s=>`<button type="button" class="cont-star${s<=n?" on":""}" data-action="contSetStar" data-n="${s}" aria-label="${s} de 5 estrelas" aria-pressed="${s<=n}">★</button>`).join("")
       }</div>
       <div class="cont-rod-hint">${n?`Sua nota atual é ${n} de 5. Toque para mudar.`:"A nota alimenta as estrelas do cronograma e a fila de revisões."}</div>`
    : `<div class="cont-rod-tit">Avaliação indisponível</div>
       <div class="cont-rod-hint">Este tópico ainda não está posicionado no seu cronograma. Configure o plano para registrar a confiança.</div>`;
  return `<section class="cont-rodape">
    <div class="cont-rod-nota">${nota}</div>
    <div class="cont-rod-acoes">
      <button type="button" class="cont-rod-btn cont-rod-praticar" data-action="contPraticar">Responder questões</button>
      <div class="cont-rod-seg">
        <button type="button" class="cont-rod-btn cont-rod-prox" data-action="contProximo"${prox?` aria-describedby="contProxNome"`:" disabled"}>${prox?"Próximo conteúdo →":"Último conteúdo publicado"}</button>
        ${prox?`<p class="cont-rod-prox-nome" id="contProxNome">${esc(prox.top)}</p>`:""}
      </div>
    </div>
  </section>`;
}
function contSetStar(n){
  if(!_conteudoAtual) return;
  const ag=prepararRegistro(_conteudoAtual.mat,_conteudoAtual.top);   // tópico do futuro conta hoje
  if(!ag){ showToast("Configure seu cronograma para registrar a confiança."); return; }
  if(ag.ti!=null) gravarNotaTopico(ag.key,ag.ti,n);
  else{
    if(!STATE.dias[ag.key]) STATE.dias[ag.key]={};
    STATE.dias[ag.key].estrelas=n;
    STATE.dias[ag.key].percepcao=starToNivel(n);
    _carimbarRegistro(ag.key);
  }
  save(); renderConteudo(); renderTudo();
  showToast("Confiança registrada: "+n+" de 5.");
}
/* Leva ao menu de exercícios já filtrado. Sem questões no tópico, abre a
   matéria inteira e avisa, em vez de entregar uma tela vazia. */
function contPraticar(){
  if(!_conteudoAtual) return;
  const mat=_conteudoAtual.mat, top=_conteudoAtual.top;
  const temQ=temQuestoes(STATE.prefeitura,mat,top);
  _exFiltro={materia:mat,topicos:temQ?[{mat:mat,top:top}]:[],niveis:[],soErradas:false,soNaoRespondidas:false};
  /* Sem questão no tópico a tela abre a matéria inteira, e aí a busca
     precisa ficar vazia: filtrar por um tópico que não tem questão
     deixaria a lista vazia e pareceria defeito. */
  _exChegadaPorAtalho(temQ?top:"");
  if(!temQ) showToast("Ainda não há questões deste tópico. Abri a matéria inteira.");
}
function contProximo(){
  if(!_conteudoAtual) return;
  const p=_contProxTopico(_conteudoAtual.mat,_conteudoAtual.top);
  if(!p){ showToast("Este é o último conteúdo publicado."); return; }
  abrirConteudo(p.mat,p.top);
}

function _btnAula(mat,top){
  if(!CURSOS_ATIVO) return "";   // recurso desligado — ver bloco MEU CURSINHO
  const aulas=getAulas(STATE.prefeitura,STATE.cursinho,mat,top);
  if(!aulas.length) return "";
  const p=getProvedor(STATE.cursinho);
  const nome=p?p.nome:"seu cursinho";
  const links=aulas.map(function(a){
    return `<a class="aula-link" href="${esc(a.u)}" target="_blank" rel="noopener noreferrer" title="Abrir no curso do ${esc(nome)}">▶ ${esc(a.t)}</a>`;
  }).join("");
  const rotulo=aulas.length>1?`${aulas.length} aulas · ${esc(nome)}`:esc(nome);
  return `<div class="aula-bloco"><span class="aula-fonte">${rotulo}</span>${links}</div>`;
}
/* Dia da reta final: entre a Revisao Geral e a prova nao ha conteudo novo.
   O card existe para o aluno saber o que fazer, em vez de ver um dia vazio. */
function renderDiaRetaFinal(dia,key,est,isHoje){
  /* So `treinoFeito` marca este dia. Antes tambem aceitava `percepcao`, que e a
     nota de confianca de um dia de CONTEUDO: se o dia ja tinha sido dia de
     materia num plano anterior, o card nascia marcado como concluido. */
  const feito=!!(est&&est.treinoFeito);
  return _cronCartao({dia,key,hoje:isHoje,estado:_cronEstado(feito,isHoje,key<fmt(new Date())),corpo:`
    <h3>Treino</h3>
    <p>Sem conteúdo novo. Refaça questões e revise os tópicos de nota baixa.</p>
    ${feito?"":`<button type="button" class="cr-btn${isHoje?" forte":""}" data-action="marcarTreinoFeito" data-key="${key}">Registrar treino</button>`}`});
}

function marcarTreinoFeito(key){
  if(!STATE.dias[key]) STATE.dias[key]={};
  STATE.dias[key].treinoFeito=true;
  _carimbarRegistro(key); save(); renderTudo();
}

function renderDiaNormal(dia,idx,key,est,isHoje,isPast){
  // Dia 1 fixo (regra de todos os cronogramas): Orientações do Coach (sempre em STATE.inicio)
  if(STATE.inicio&&key===STATE.inicio){
    const ok=!!est.percepcao;
    return _cronCartao({dia,key,hoje:isHoje,estado:_cronEstado(ok,isHoje,isPast),corpo:`
      <h3>Orientações do Coach</h3>
      <p>Primeiro dia: conheça a prova antes de estudar. Veja o que o edital cobra, o peso de cada matéria e a ordem do seu plano.</p>
      <button type="button" class="cr-btn${isHoje&&!ok?" forte":""}" data-action="marcarDia1Concluido" data-key="${key}">Ver a análise do edital</button>`});
  }
  if(tipoDoDia(key)==="reforco") return _cronCartao({dia,key,hoje:isHoje,estado:_cronEstado(_diaFeito(key),isHoje,false),corpo:`
    <h3>Reforço com questões</h3><p>Você já estudou o edital inteiro. Responda questões e reveja os tópicos de nota baixa.</p>
    <button type="button" class="cr-btn${isHoje?" forte":""}" data-action="navTo" data-page="exercicios">Responder questões</button>`});
  /* Dia que passou sem estudo. O conteúdo dele já voltou para a fila, então o
     cartão conta isso em vez de cobrar. */
  if(_vivo()&&isPast&&!getTopicosDiaBase(key).length) return _cronCartao({dia,key,rotulo:_diaFeito(key)?"":"Sem estudo",estado:_diaFeito(key)?"feito":"",classe:"fora",corpo:
    `<p>${_diaFeito(key)?"Você estudou neste dia.":"O conteúdo seguiu para os próximos dias."}</p>`});
  const lista=tops=>`<ul class="cr-lista">${tops.map(t=>`<li>${esc(t.top)}</li>`).join("")}</ul>`;
  /* LEGADO, mas VIVO. A opção "Mandar para o Retorno Técnico" saiu do modal em
     05/09/2026, então nenhum dia novo nasce com `recuperado`. Quem usou a opção
     antes disso tem dias assim salvos no navegador e na nuvem, e eles precisam
     continuar desenhando certo. Não apague este ramo, nem o tratamento de
     `recuperado` em engine.calcRevisoes e getMissedDays.

     Dia recuperado: o conteúdo NÃO recebeu nota. O dia só foi marcado para que
     o motor mande o tópico para a fila de revisão e ele reapareça no Retorno
     Técnico, onde o aluno dá a nota de verdade. */
  if(est.recuperado) return _cronCartao({dia,key,hoje:isHoje,rotulo:"Em revisão",corpo:`${lista(getTopicosDiaBase(key))}
    <p>Você não estudou neste dia. O conteúdo volta no próximo Retorno Técnico.</p>`});
  // Dia com conteúdo transferido pela recuperação: sem interação
  if(est.transferido&&!est.percepcao) return _cronCartao({dia,key,hoje:isHoje,rotulo:"Transferido",classe:"transferido",corpo:`${lista(getTopicosDiaBase(key))}
    <p>O conteúdo foi redistribuído nos próximos dias.</p>`});
  const tops=(STATE.inicio&&key>=STATE.inicio)?getTopicosDiaBase(key):[getTopicoDia(idx)];
  /* Sem topico base e dentro da reta final: o dia e de TREINO, nao de conteudo.
     Antes caia no fallback getTopicoDia(idx), que escolhe por indice e ignora
     as datas, fazendo aparecer materia nova depois da Revisao Geral. */
  if(!tops.length&&typeof isRetaFinalDay==="function"&&isRetaFinalDay(key)) return renderDiaRetaFinal(dia,key,est,isHoje);
  if(!tops.length) tops.push(getTopicoDia(idx));
  const varios=tops.length>1, perc=est.percepcao||"", feito=!!perc;
  /* O cartao nasce fechado: nomes dos topicos e um botao. Aberto, traz aulas,
     marcacoes e notas. Decisao do dono em 12 e 13/09, para a segunda fileira
     da semana caber na tela. Dia concluido usa "collapsed", por estudar "aberto". */
  const aberto=feito?est.collapsed===false:est.aberto===true;
  const futuro=_vivo()&&!isHoje&&!isPast;
  const notas=!futuro&&((est.lido&&est.exercicios)||feito);
  const estrela=(alvo)=>[1,2,3,4,5].map(n=>`<button type="button" class="star-btn" aria-label="${n} de 5 estrelas" ${alvo} data-key="${key}" data-n="${n}">★</button>`).join("");
  let matAtual=null;
  const itens=tops.map((t,i)=>{
    const cab=t.mat!==matAtual?`<h3>${esc(t.mat)}</h3>`:""; matAtual=t.mat;
    const nome=varios?linhaTopico("multi-topico-text",t.mat,t.top,(est.percepcoes||{})[i]):linhaTopico("dia-subtopico",t.mat,t.top,perc);
    return `${cab}<div class="cr-top">${varios?`<span class="cr-num">${i+1}</span>`:""}<div>${nome}${aberto?`${_btnConteudo(t.mat,t.top,"Ler o conteúdo")}${_btnAula(t.mat,t.top)}
      ${notas?`<div class="cr-nota"><span>Confiança</span><span class="cr-stars" id="stars-${key}${varios?"-"+i:""}">${estrela(varios?`data-action="setStarTopico" data-hover="starTopico" data-ti="${i}"`:`data-action="setStar" data-hover="star"`)}</span></div>`:""}`:""}</div></div>`;
  }).join("");
  const extras=getExtrasDoDia(key);
  const marca=(campo,txt)=>`<button type="button" class="cr-check${est[campo]?" on":""}" data-action="toggleCheck" data-key="${key}" data-campo="${campo}" aria-pressed="${!!est[campo]}"><i>${_CR_VISTO}</i>${txt}</button>`;
  const dica=notas?"":!est.lido?"As marcas entram sozinhas quando você lê a aula e responde as questões. Com as duas, você dá a nota."
    :"Falta responder questões do dia para dar a nota.";
  const nEst=est.estrelas||nivelToStars(perc), seg=((STATE.agenda||{})[key]||{}).seg||0;
  const pe=aberto
    /* Dia futuro só mostra e abre a aula: o que o aluno estudar agora conta hoje. */
    ?futuro?`<p class="cr-dica">Se estudar antes, a nota que você der no fim da aula conta para hoje e o plano se ajusta.</p>
      <div class="cr-pe"><button type="button" class="cr-link" data-action="toggleDia" data-key="${key}">Fechar</button></div>`
    :`<div class="cr-checks">${marca("lido","Conteúdo lido")}${marca("exercicios","Questões respondidas")}</div>${dica?`<p class="cr-dica">${dica}</p>`:""}
      <div class="cr-pe">${feito?`<button type="button" class="cr-link risco" data-action="limparDia" data-key="${key}">Apagar registro</button>`:""}<button type="button" class="cr-link" data-action="toggleDia" data-key="${key}">Fechar</button></div>`
    :feito
      ?`<div class="cr-pe fixo"><span class="cr-conf" role="img" aria-label="Confiança ${nEst} de 5">${"★".repeat(nEst)}<i>${"★".repeat(5-nEst)}</i></span><button type="button" class="cr-link" data-action="toggleDia" data-key="${key}">Ver o dia</button></div>`
      :`<button type="button" class="cr-btn${isHoje?" forte":""}" data-action="toggleDia" data-key="${key}">${isHoje?"Estudar hoje":futuro?"Ver os tópicos":"Estudar"}</button>`;
  return _cronCartao({dia,key,hoje:isHoje,abre:true,aberto,estado:_cronEstado(feito,isHoje,isPast),classe:aberto?"aberto":"",corpo:`
    <div class="cr-tops">${itens}${seg&&isPast?`<p class="cr-dica">${seg===1?"1 tópico seguiu":seg+" tópicos seguiram"} para os próximos dias.</p>`:""}${extras.length?`<h3>Recuperação de dia perdido</h3>${extras.map(e=>`<div class="cr-top"><div><div class="multi-topico-text">${esc(e.top)}</div><p>${esc(e.mat)}</p></div></div>`).join("")}`:""}</div>
    ${pe}`});
}

function toggleSabMais(key){
  const el=document.getElementById("sabmais-"+key); if(!el) return;
  const aberto=el.style.display!=="none";
  el.style.display=aberto?"none":"block";
  const btn=document.querySelector(`.sab-vermais[data-key="${key}"]`);
  if(btn) btn.textContent=aberto?`Ver os ${btn.dataset.n} tópicos`:"Mostrar menos";
  setTimeout(()=>repaintAllStars(),0);
}
/* Prefixo "sab" nos ids de DOM e nas classes de CSS é herança do nome antigo
   deste dia, que era chamado de Sábado Técnico. O dia é o RETORNO TÉCNICO, a
   posição 5 do ciclo, e não cai necessariamente no sábado. Os identificadores
   ficaram para não arrastar o CSS junto; o que o aluno lê já foi corrigido. */
function _sabId(key,ti){ return "sab-stars-"+key+(ti!=null&&ti!==""?"-"+ti:""); }
function sabStarHTML(key,n,source,ti,sabKey){
  const nivel=starToNivel(n);
  const tiAttr=(ti!=null&&ti!==""?` data-ti="${ti}"`:"")+(sabKey?` data-sab="${sabKey}"`:"");
  return [1,2,3,4,5].map(s=>{
    const lit=s<=n?(nivel==="alta"?"lit-high":nivel==="media"?"lit-mid":"lit-low"):"";
    return`<button class="sab-star ${lit}" data-n="${s}" aria-label="${s} de 5 estrelas" data-action="setSabStar" data-hover="sabstar" data-key="${key}" data-n="${s}" data-cur="${n}" data-source="${source}"${tiAttr}>★</button>`;
  }).join("");
}
/* Tira da fila de recuperação o item que acabou de ser avaliado. Sem isto a
   fila só crescia: nada, em lugar nenhum, jamais removia um item dela. */
/* Saída de emergência. Se a lista ficar presa por qualquer motivo, o aluno
   limpa daqui em vez de ficar olhando para ela todo Retorno Técnico. Não
   perde conteúdo: os dias de origem continuam marcados e o motor segue
   puxando esses tópicos pelas revisões de 7 e 30 dias. */
function limparFilaRecuperacao(){
  STATE.recuperacao=[];
  delete STATE.recuperacaoData;
  save(); renderTudo();
  showToast("Lista de recuperação limpa.");
}

function _tirarDaFilaRecuperacao(key,ti){
  if(!Array.isArray(STATE.recuperacao)||!STATE.recuperacao.length) return;
  const temTi=(ti!=null&&ti!=="");
  STATE.recuperacao=STATE.recuperacao.filter(it=>{
    if(!it||typeof it!=="object"||it.key!==key) return true;
    if(!temTi) return false;                       // dia de tópico único: sai tudo daquele dia
    return String(it.topIdx)!==String(ti);
  });
  if(!STATE.recuperacao.length) delete STATE.recuperacaoData;
}

function setSabStar(key,n,source,ti,sabKey){
  /* Reavaliar no Retorno Técnico marca o PRÓPRIO dia do RT como cumprido —
     as notas vão para os dias dos tópicos, então sem isso o Retorno Técnico ficava
     eternamente "sem registro" no calendário de consistência. */
  if(sabKey){
    if(!STATE.dias[sabKey]) STATE.dias[sabKey]={};
    STATE.dias[sabKey].rtFeito=true; _carimbarRegistro(sabKey);
  }
  if(ti!=null&&ti!==""){ gravarNotaTopico(key,+ti,n); }
  else{
    if(!STATE.dias[key]) STATE.dias[key]={};
    _gravarNotaDia(key,n);
  }
  _carimbarRegistro(key);
  _tirarDaFilaRecuperacao(key,ti);
  save();
  renderTudo();
  if(source==="rev"){ renderRevisoesPage(); }
  else { renderSemana(); }
}
function hoverSabStar(key,n,ti){
  const container=document.getElementById(_sabId(key,ti)); if(!container) return;
  const nivel=starToNivel(n);
  container.querySelectorAll(".sab-star").forEach(btn=>{ const bn=parseInt(btn.dataset.n); const lit=bn<=n?(nivel==="alta"?"lit-high":nivel==="media"?"lit-mid":"lit-low"):""; btn.className="sab-star "+(lit||""); });
}
function unhoverSabStar(key,currentN,source,ti){
  const container=document.getElementById(_sabId(key,ti)); if(!container) return;
  const est=STATE.dias[key]||{};
  const n=(ti!=null&&ti!==""?(est.estrelasList||{})[ti]:est.estrelas)||currentN||0;
  const nivel=n?starToNivel(n):"";
  container.querySelectorAll(".sab-star").forEach(btn=>{ const bn=parseInt(btn.dataset.n); btn.className="sab-star "+(bn<=n&&nivel?(nivel==="alta"?"lit-high":nivel==="media"?"lit-mid":"lit-low"):""); });
}

function renderDiaRetornoTecnico(dia,key,est,isHoje,isPast,fraquezas){
  const sabKey=fmt(dia);
  const rec=STATE.recuperacaoData===sabKey&&STATE.recuperacao?.length>0?STATE.recuperacao:[];
  const todos=Array.isArray(fraquezas)&&fraquezas.length&&typeof fraquezas[0]==="object"?fraquezas:[];
  const conf=f=>{ const e=STATE.dias[f.key]||{}; return (f.topIdx!=null?(e.percepcoes||{})[f.topIdx]:e.percepcao)||""; };
  // Só o que o aluno estudou e não deu nota 5
  const pend=todos.filter(f=>{ const c=conf(f); return c&&c!=="alta"; });
  const medidos=_sabMedidosHtml(todos,sabKey), feito=!!est.rtFeito||!!est.percepcao;
  const aberto=est.percepcao?est.collapsed===false:est.aberto===true;
  const tem=rec.length||pend.length||medidos;
  const LIM=6;
  let corpo="";
  if(!tem){
    corpo=`<p>${todos.some(f=>f.perc)?"Todos os tópicos da semana estão com nota 5. Aproveite para responder questões."
      :"Aqui aparecem os tópicos da semana que ficarem com nota abaixo de 5."}</p>`;
  } else if(!aberto){
    const partes=[];
    if(pend.length) partes.push(`${pend.length} ${pend.length===1?"tópico ficou":"tópicos ficaram"} com nota abaixo de 5 nesta semana.`);
    if(rec.length) partes.push(`${rec.length} ${rec.length===1?"tópico veio":"tópicos vieram"} de dias perdidos.`);
    if(medidos) partes.push("Há nota 5 com acerto baixo nas questões.");
    corpo=`<p>${partes.join(" ")}</p><button type="button" class="cr-btn${isHoje&&!feito?" forte":""}" data-action="toggleDia" data-key="${key}">Reavaliar</button>`;
  } else {
    if(rec.length){
      corpo+=`<h3>De dias perdidos</h3>`+rec.map(f=>{
        // Compatibilidade: versoes antigas gravavam string "Materia: Topico".
        const o=typeof f==="string"?{mat:"",top:f,key:null,topIdx:null}:f;
        return o.key?_rtLinha(o,sabKey):`<div class="cr-rt"><div class="multi-topico-text">${esc(o.mat?o.mat+": "+o.top:o.top)}</div></div>`;
      }).join("")+`<button type="button" class="cr-link" data-action="limparFilaRecuperacao" title="O conteúdo continua voltando pelas revisões.">Limpar esta lista</button>`;
    }
    if(pend.length){
      const linhas=pend.map(f=>_rtLinha(f,sabKey));
      corpo+=`<h3>Desta semana</h3><p>Releia e atualize a nota de cada um.</p>${linhas.slice(0,LIM).join("")}`;
      if(linhas.length>LIM) corpo+=`<div class="sab-mais" id="sabmais-${sabKey}" style="display:none">${linhas.slice(LIM).join("")}</div>
        <button type="button" class="cr-link sab-vermais" data-action="toggleSabMais" data-key="${sabKey}" data-n="${linhas.length}">Ver os ${linhas.length} tópicos</button>`;
    }
    corpo+=medidos+`<div class="cr-pe"><button type="button" class="cr-link" data-action="toggleDia" data-key="${key}">Fechar</button></div>`;
  }
  return _cronCartao({dia,key,hoje:isHoje,abre:!!tem,aberto,estado:_cronEstado(feito,isHoje,isPast),classe:(aberto?"aberto ":"")+"rev",corpo:`<h3 class="cr-tipo">${_CR_ICO.rt}Retorno Técnico</h3>${corpo}`});
}

function renderDiaLivre(d,key,isHoje){
  const estudou=!!(STATE.dias[key]||{}).bonusLivre;
  /* So o rotulo no canto deixava o cartao parecendo um buraco na semana. */
  const txt=isHoje?_acoesDiaLivre(estudou):estudou?"<p>Você estudou neste dia. Contou como bônus.</p>"
    :key<fmt(new Date())?"<p>Sem conteúdo no plano.</p>":"<p>Sem conteúdo no plano. Se quiser estudar, conta como bônus.</p>";
  return _cronCartao({dia:d,key,hoje:isHoje,estado:isHoje?"hoje":"",classe:"livre",corpo:`<div class="cr-folga">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>
    <div><h3>Descanso</h3>${txt}</div></div>`});
}
/* Saídas para quem decide estudar no dia de descanso. Aparecem só no cartão
   de HOJE: em dia livre futuro elas não teriam o que abrir. Nenhuma delas
   mexe no cronograma. */
function _acoesDiaLivre(jaEstudou){
  const pc=(typeof _proxConteudoDoPlano==="function")?_proxConteudoDoPlano():null;
  return `<p>${jaEstudou?"Você estudou hoje. Entrou como bônus.":"Quer estudar assim mesmo?"}</p>
    ${pc?`<button type="button" class="cr-link" data-action="abrirConteudo" data-mat="${esc(pc.mat)}" data-top="${esc(pc.top)}">Ler o próximo conteúdo</button>`:""}
    <button type="button" class="cr-link" data-action="navTo" data-page="revisoes">Fazer revisões pendentes</button>
    <button type="button" class="cr-link" data-action="navTo" data-page="exercicios">Responder questões</button>`;
}

function renderDiaDomingo(dia,key,est,isHoje,isPast,topicos){
  const ts=Array.isArray(topicos)?topicos.filter(t=>t.est&&t.est.percepcao):[];
  const total=ts.length, feitos=ts.filter(t=>STATE.dias[t.key]?.exRevisao).length;
  const tudo=(total>0&&feitos===total)||!!est.revisaoFeita, n=getNumRevisao(key);
  return _cronCartao({dia,key,hoje:isHoje,estado:_cronEstado(tudo||_diaFeito(key),isHoje,isPast),classe:"rev",corpo:`
    <h3 class="cr-tipo">${_CR_ICO.ex}Exercícios da revisão ${n}</h3>
    ${total?`<div class="cr-prog"><div><i style="width:${Math.round(100*feitos/total)}%"></i></div><span>${feitos} de ${total} tópicos</span></div>
    <button type="button" class="cr-btn${isHoje&&!tudo?" forte":""}" data-action="irParaExercicios" data-num="${n}">${tudo?"Ver os exercícios":"Fazer os exercícios"}</button>`
    :`<p>Questões dos tópicos que você estudar nesta semana.</p>`}`});
}
function toggleExRevisao(key){
  if(!STATE.dias[key]) STATE.dias[key]={};
  STATE.dias[key].exRevisao=!STATE.dias[key].exRevisao;
  save();
  // Check if this bloco is now fully complete → animate card
  const blocos=buildBlocosRevisao();
  const bloco=blocos.find(b=>b.topicos.some(t=>t.key===key));
  const justCompleted=bloco&&!bloco.isFutura&&bloco.topicos.length>0&&bloco.topicos.every(t=>STATE.dias[t.key]?.exRevisao);
  renderSemana();
  renderExerciciosSection();
  updateNavBadges();
  if(justCompleted){
    const card=document.getElementById("rc-card-"+bloco.num);
    if(card){ card.classList.add("rc-anim"); card.addEventListener("animationend",()=>card.classList.remove("rc-anim"),{once:true}); }
    // Update banner
    renderRevisoesPage();
  }
}


function scrollToExercicio(n){
  setTimeout(()=>{
    const el=document.getElementById("ex-rev-"+n);
    if(el) el.scrollIntoView({behavior:"smooth",block:"start"});
  },150);
}

function renderExerciciosSection(){
  const el=document.getElementById("exerciciosConteudo");
  if(!el||!STATE.inicio){ if(el) el.innerHTML=""; return; }
  const blocos=buildBlocosRevisao();
  if(blocos.length===0){
    el.innerHTML=`<div style="text-align:center;padding:3rem 1rem;color:var(--gray-400)"><div style="font-size:2rem;margin-bottom:.5rem">📋</div><div style="font-weight:700;color:var(--gray-600);margin-bottom:.3rem">Nenhuma revisão ainda</div><div style="font-size:.83rem">Complete dias de estudo no Cronograma para gerar revisões.</div></div>`;
    return;
  }
  /* Todos os cartões começam FECHADOS e só o clique abre. Antes havia um
     auto-open que readicionava as revisões disponíveis ao conjunto a cada
     render; como fechar um cartão dispara render, ele reabria sozinho e o
     aluno não conseguia fechá-lo. */
  let html=`<div style="display:flex;gap:.6rem;align-items:flex-start;background:#EFF6FF;border:1px solid #DBEAFE;border-radius:12px;padding:.7rem .9rem;margin-bottom:1rem;font-size:.8rem;color:#1E40AF;line-height:1.55"><span style="flex-shrink:0">💡</span><span><strong>Como usar:</strong> cada ciclo lista os tópicos que você estudou. As ★ mostram a confiança que você registrou na época. Gerar a revisão sorteia questões destes tópicos e devolve sua nota. Você também pode praticar no seu material e marcar ✅ ao concluir. Se sua segurança mudou, reavalie o tópico no <strong>Retorno Técnico</strong> do cronograma.</span></div>`;
  if(!blocos.some(b=>b.estado!=="futura")){
    html+=`<div class="rev-bloqueio-topo">🔒 <strong>Nenhuma revisão liberada ainda.</strong> Cada revisão abre quando você conclui e avalia, no Cronograma, todos os conteúdos do ciclo dela. Enquanto isso ela fica aqui, mostrando o que falta.</div>`;
  }
  // Mantém ordem cronológica (Revisão 1, 2, 3…)
  blocos.forEach(bloco=>{
    const isOpen=_revCicloAberto.has(bloco.num);
    const {num,estado,total,feitos,concluida,isFutura,topicos}=bloco;
    const dataStr=bloco.date.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit",year:"2-digit"});
    const badge=estado==="concluida"?`<span class="rcc-badge b-concluida">✅ Concluída</span>`:
                estado==="disponivel"?`<span class="rcc-badge b-disponivel">📋 Disponível</span>`:
                `<span class="rcc-badge b-futura">🔒 Aguardando conteúdo</span>`;
    const counter=total>0?`<span class="rcc-counter">${feitos}/${total}</span>`:"";
    /* A nota da revisão só existia dentro do cartão aberto. Agora aparece na
       tarja, que é onde o aluno bate o olho ao percorrer a lista. */
    const notaRev=(STATE.revisoesResultados||{})[revResultadoId(bloco)];
    const notaBadge=notaRev?`<span class="rcc-nota" title="Nota da última tentativa, em ${esc(notaRev.dia)}">${esc(notaRev.nota)} / 10</span>`:"";
    const chevron=`<span class="rcc-chevron${isOpen?" open":""}">▼</span>`;
    html+=`<div class="rev-ciclo-card rc-${estado}" id="rc-card-${num}">
      <div class="rcc-header" data-action="toggleRevCiclo" data-num="${num}">
        <div class="rcc-left">
          <span class="rcc-num">📝 Revisão ${num}</span>
          <span class="rcc-date">${dataStr}</span>
        </div>
        <div class="rcc-right">${notaBadge}${badge}${counter}${chevron}</div>
      </div>`;
    if(isOpen){
      html+=`<div class="rcc-body">`;
      if(isFutura){
        const prev=bloco.previstos||0;
        html+=`<div class="rcc-bloqueio">🔒 <strong>Revisão bloqueada.</strong> Ela abre quando você concluir e avaliar no Cronograma os conteúdos deste ciclo.${prev?` Faltam <strong>${bloco.faltam}</strong> de ${prev} tópico${prev!==1?"s":""}.`:""}</div>`;
      }
      html+=revConfiguracaoHtml(bloco);
      if(total===0){
        if(!isFutura) html+=`<div class="rcc-empty">Nenhum tópico estudado antes desta revisão.</div>`;
      } else {
        const pct=Math.round((feitos/total)*100);
        html+=`<div class="rcc-prog-row">
          <div class="rcc-prog-bar"><div class="rcc-prog-fill${concluida?" pf-done":""}" style="width:${pct}%"></div></div>
          <span class="rcc-prog-label">${feitos} de ${total} tópico${total!==1?"s":""}</span>
        </div>`;
        topicos.forEach(t=>{
          const done=!!STATE.dias[t.key]?.exRevisao;
          const stars=nivelToStars(STATE.dias[t.key]?.percepcao||t.perc||"");
          const starsHtml=stars?`<span class="rcc-topic-stars" title="Confiança que você registrou ao estudar este tópico">${"★".repeat(stars)}${"☆".repeat(5-stars)}</span>`:"";
          const cls=`rcc-topic${done?" rct-done":""}${isFutura?" rct-locked":""}`;
          const act=isFutura?"":`data-action="toggleExRevisao" data-key="${t.key}"`;
          html+=`<div class="${cls}" ${act}>
            <span class="rcc-topic-check">${done?"✅":"⬜"}</span>
            <div class="rcc-topic-info">
              <div class="rcc-topic-text" style="font-weight:${done?"600":"500"};color:${done?"#15803d":"var(--gray-700)"}">${esc(t.top)}</div>
              <div class="rcc-topic-mat">${esc(t.mat)}</div>
            </div>
            ${starsHtml}
          </div>`;
        });
        if(concluida){
          const isPreSimulado=num%3===0;
          html+=`<div style="margin-top:.7rem;padding:.55rem .75rem;background:#D1FAE5;border-radius:var(--radius-sm);font-size:.77rem;font-weight:600;color:#065F46">
            <div>✅ Todos os exercícios desta revisão foram concluídos!</div>
            ${isPreSimulado?`<div style="margin-top:.4rem;font-size:.74rem;font-weight:600;color:#5B21B6;background:#EDE9FE;border-radius:6px;padding:.35rem .6rem;display:flex;align-items:center;gap:.4rem">📝 Mini Simulado desbloqueado para a próxima atividade</div>`:""}
          </div>`;
        }
      }
      html+=`</div>`;
    }
    html+=`</div>`;
  });
  el.innerHTML=html;
}
/* Grava, no primeiro registro do dia, quais tópicos aquele dia tinha. Daí
   em diante o dia não troca de assunto, mesmo que a lista do edital mude ou
   que a ordem do plano mude. Ver o comentário do CONGELAMENTO em engine.js. */
function congelarTopicosDoDia(key){
  congelarTopicosDia(key);   // fonte única em engine.js
}
function toggleCheck(key,campo){
  if(!STATE.dias[key]) STATE.dias[key]={};
  congelarTopicosDoDia(key);
  STATE.dias[key][campo]=!STATE.dias[key][campo]; save();
  /* Redesenha a semana: a dica e a linha de nota de cada topico dependem das
     duas marcas, e montar os dois lugares na mao os deixava diferentes. */
  renderSemana();
}

function limparDia(key){
  if(!confirm("Marcar este dia como não iniciado? A avaliação de confiança será removida.")) return;
  delete STATE.dias[key]; planoDiaLimpo(key);
  save(); renderSemana(); renderTudo();
}

// Dia 1 do cronograma: o clique em "Análise do Edital" conclui a tarefa e abre o edital
function marcarDia1Concluido(key){
  key=comecarHoje();
  if(!STATE.dias[key]) STATE.dias[key]={};
  STATE.dias[key].percepcao="alta"; _carimbarRegistro(key);
  STATE.dias[key].estrelas=5;
  STATE.dias[key].lido=true;
  STATE.dias[key].exercicios=true;
  STATE.dias[key].collapsed=true;
  save();
  navTo('edital');
}

function starToNivel(n){ return n<=2?"baixa":n<=4?"media":"alta"; }
function nivelToStars(nivel){ return nivel==="alta"?5:nivel==="media"?3:nivel==="baixa"?2:0; }
function starClass(starN,filledUpTo){ if(starN>filledUpTo) return ""; const nivel=starToNivel(filledUpTo); return nivel==="alta"?"lit-high":nivel==="media"?"lit-mid":"lit-low"; }

function paintStarsEl(starsId,n){
  const container=document.getElementById(starsId); if(!container) return;
  container.querySelectorAll(".star-btn").forEach(btn=>{ const bn=parseInt(btn.dataset.n); btn.className="star-btn"+(bn<=n?" "+starClass(bn,n):""); });
}
function paintStars(key,n){ paintStarsEl("stars-"+key,n); }
function hoverStar(key,n){ paintStars(key,n); }
function unhoverStar(key){ paintStars(key,STATE.dias[key]?.estrelas||0); }
/* Nota de um dia de um tópico só. Passa pelo mesmo caminho do dia de vários,
   para o dia continuar certo se um tópico adiantado entrar nele depois. */
function _gravarNotaDia(key,n){
  if(key!==STATE.inicio&&_vivo()&&getTopicosDiaBase(key).length===1){ gravarNotaTopico(key,0,n); return; }
  STATE.dias[key].estrelas=n; STATE.dias[key].percepcao=starToNivel(n);
}
function setStar(key,n){
  if(!STATE.dias[key]) STATE.dias[key]={};
  congelarTopicosDoDia(key);
  _gravarNotaDia(key,n); STATE.dias[key].collapsed=true; _carimbarRegistro(key);
  save(); renderSemana(); renderTudo();
}
function unhoverStarTopico(key,ti){
  paintStars(key+"-"+ti,(STATE.dias[key]?.estrelasList||{})[ti]||0);
}
/* Grava a nota de UM tópico e recalcula o agregado do dia (engine.aggregateEstrelas):
   dia completo = todos os tópicos avaliados; agregado = PIOR nota.
   Enquanto incompleto, percepcao/estrelas do dia ficam ausentes — getDayPercepcao
   prioriza est.percepcao e mascararia edições por tópico se ele persistisse. */
function gravarNotaTopico(key,ti,n){
  if(!STATE.dias[key]) STATE.dias[key]={};
  congelarTopicosDoDia(key);
  const est=STATE.dias[key];
  est.estrelasList=Object.assign({},est.estrelasList,{[ti]:n});
  est.percepcoes=Object.assign({},est.percepcoes,{[ti]:starToNivel(n)});
  const agg=aggregateEstrelas(est.estrelasList,getTopicosDiaBase(key).length);
  if(agg!=null){ est.estrelas=agg; est.percepcao=starToNivel(agg); _carimbarRegistro(key); }
  else{ delete est.estrelas; delete est.percepcao; }
  return agg;
}
function setStarTopico(key,ti,n){
  const agg=gravarNotaTopico(key,ti,n);
  if(agg!=null) STATE.dias[key].collapsed=true;
  save(); renderSemana(); renderTudo();
}
function repaintAllStars(){
  Object.keys(STATE.dias).forEach(key=>{
    const est=STATE.dias[key]||{};
    const n=est.estrelas||nivelToStars(est.percepcao||"");
    if(n) paintStars(key,n);
    const eList=est.estrelasList||{};
    Object.entries(eList).forEach(([ti,tn])=>{ if(tn) paintStars(key+"-"+ti,tn); });
  });
}

function toggleDia(key){
  const d=STATE.dias[key]||(STATE.dias[key]={});
  // dia concluido usa "collapsed"; dia ainda por estudar usa "aberto"
  if(d.percepcao) d.collapsed=(d.collapsed===false);
  else d.aberto=!d.aberto;
  const abriu=d.percepcao?d.collapsed===false:!!d.aberto;
  save(); renderSemana();
  // cartao aberto cresce; sem isto ele pode nascer fora da tela
  if(abriu) requestAnimationFrame(()=>{ const c=document.getElementById("card-"+key); if(c) c.scrollIntoView({behavior:"smooth",block:"nearest"}); });
}

function semanaStart(){
  const hoje=new Date(); hoje.setHours(0,0,0,0);
  const dow=hoje.getDay(); // 0=Dom,6=Sab
  const offsetToMon=dow===0?-6:(1-dow);
  const seg=new Date(hoje); seg.setDate(seg.getDate()+offsetToMon+STATE.semanaOffset*7);
  return seg;
}
/* getTopicosFracos movida para js/engine.js (correção do limite de dias) */

function nomeDiaSemana(d){ return["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"][d.getDay()]; }
function setTopbarDate(){ const d=new Date(); document.getElementById("topbarDate").textContent=d.toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"}); }
setInterval(setTopbarDate,60000);
/* Descarta sessão transitória de exercícios ao trocar a identidade. */
function resetAccountUI(){
  _provaAberta=false;
  if(typeof _mixAberto!=="undefined") _mixAberto=null;
  _exSessao=null; _exLista=[]; _exBuscaTop="";
  _exFiltro={materia:"",topicos:[],niveis:[],soErradas:false,soNaoRespondidas:false};
  _exPeriodo="7"; _exQuantidade=""; _revCicloAberto.clear();
}

function exApagarHistorico(periodo){
  const rotulos={hoje:"de hoje",7:"dos últimos 7 dias",sempre:"de todo o período"};
  if(!rotulos[periodo]) return;
  if(!confirm("Apagar seu histórico de exercícios "+rotulos[periodo]+" em todas as certificações? Esta ação não pode ser desfeita e será sincronizada com sua conta.")) return;
  if(!apagarHistoricoExercicios(periodo)){
    alert("Há registros antigos sem detalhamento diário por questão. Não é possível separar esse período com segurança. Nenhum dado foi apagado. A exclusão de todo o histórico continua disponível."); return;
  }
  save(); renderExercicios(); renderPainelExercicios();
  showToast("Histórico de exercícios apagado.");
}

function exHistoricoHtml(){ return `    <details class="ex-historico"><summary>Gerenciar meu histórico de exercícios</summary>
      <p>Apaga respostas e indicadores de exercícios da sua conta, em todas as certificações. O progresso de conteúdo é preservado.</p>
      <div class="ex-chips">
      <button type="button" class="ex-btn-sec" data-action="exApagarHistorico" data-periodo="hoje">Apagar hoje</button>
      <button type="button" class="ex-btn-sec" data-action="exApagarHistorico" data-periodo="7">Apagar últimos 7 dias</button>
      <button type="button" class="ex-btn-sec" data-action="exApagarHistorico" data-periodo="sempre">Apagar todo o histórico</button></div>
      <small>Últimos 7 dias inclui hoje. A confirmação aparece antes de apagar.</small>
    </details>
`; }

/* Revisão guiada: usa exclusivamente os tópicos do bloco planejado. */
function revResultadoId(bloco){
  const pre=bloco.tipo==="mini"?"mini:":bloco.tipo==="geral"?"geral:":"";
  return JSON.stringify([STATE.prefeitura,STATE.inicio,pre+(bloco.rid||bloco.key)]);
}
function revTopicos(bloco){
  const pares=new Map();
  bloco.topicos.forEach(t=>pares.set(JSON.stringify([t.mat,t.top]),{mat:t.mat,top:t.top}));
  return [...pares.values()].map(t=>{
    const vistos=new Set();
    const itens=listarQuestoes(STATE.prefeitura,{materia:t.mat,topicos:[t]}).filter(it=>{
      if(vistos.has(it.q.id)) return false; vistos.add(it.q.id); return true;
    });
    return {mat:t.mat,top:t.top,itens};
  });
}
function revResultadoHtml(r){
  if(!r) return "";
  return `<div class="rev-resultado"><strong>Último resultado: ${esc(r.nota)} / 10 · ${esc(r.pct)}%</strong>
    <p>${esc(r.acertos)} de ${esc(r.total)} acertos · ${esc(r.dia)}</p>
    <ul>${(r.materias||[]).map(m=>`<li>${esc(m.mat)}: ${esc(m.acertos)} / ${esc(m.total)} acertos (${esc(m.pct)}%)</li>`).join("")}</ul></div>`;
}
/* ── REVISÃO: quem monta a sessão é o sistema ───────────────
   O campo "quantas questões por tópico" saiu em 20/09/2026. Ele pedia ao
   aluno uma decisão que ele não tinha como tomar: o número certo depende
   de quantos tópicos o ciclo tem e de quanto banco existe em cada um, e
   nenhuma das duas coisas aparece antes da escolha. O preço de errar era
   um toast recusando a sessão e a conta refeita à mão.
   Vale agora a mesma regra do simulado: rodízio entre os tópicos até o
   limite do formato, com a tela dizendo o tamanho antes de começar. */
/* UMA QUESTAO POR TOPICO, e o tamanho da sessao sai disso.

   Nao ha teto. Teto redondo sempre cortava alguem, e corte em revisao e
   promessa quebrada: o aluno estudou aquele topico no ciclo e espera ver
   questao dele. Com uma por topico, o tamanho da revisao e o tamanho do
   proprio ciclo, e toda materia entra por consequencia, sem regra extra.
   Topico sem banco publicado fica de fora e a lista abaixo do botao diz
   isso por escrito, em vez de sumir em silencio. */
function revPlano(bloco){
  const grupos=revTopicos(bloco);
  const comBanco=grupos.filter(g=>g.itens.length);
  const materias=new Set(comBanco.map(g=>g.mat||""));
  return {grupos:grupos,materias:materias.size,topicos:comBanco.length,total:comBanco.length};
}
/* A escolha dentro do topico prefere o que o aluno ainda nao respondeu.
   E isso que faz o refazer valer a pena: a segunda tentativa pega outra
   questao sem precisar guardar nada de novo, porque quem decide e o
   historico por questao que o app ja mantem. Banco do topico esgotado
   volta a repetir, comecando pela que ficou mais tempo sem cair, porque
   repetir e melhor do que deixar o topico de fora. */
function _escolherPorTopico(grupos){
  const status=(typeof statusQuestao==="function")?statusQuestao:()=>null;
  const out=[];
  grupos.forEach(g=>{
    if(!g.itens.length) return;
    const frescas=[],vistas=[];
    g.itens.forEach(it=>{
      const h=status(it.q.id);
      if(h&&h.n) vistas.push({it:it,h:h}); else frescas.push(it);
    });
    if(frescas.length){ out.push(_embaralhar(frescas)[0]); return; }
    const ord=_embaralhar(vistas).sort((a,b)=>
      ((a.h.n||0)-(b.h.n||0))||String(a.h.ultima||"").localeCompare(String(b.h.ultima||"")));
    out.push(ord[0].it);
  });
  return _embaralhar(out);
}
function revConfiguracaoHtml(bloco){
  const resultado=revResultadoHtml((STATE.revisoesResultados||{})[revResultadoId(bloco)]);
  if(bloco.isFutura||!bloco.topicos.length) return resultado;
  const plano=revPlano(bloco),materias=plano.grupos,tem=plano.total>0;
  return `${resultado}<section class="rev-questoes" aria-label="Questões da revisão">
    <h3>Praticar esta revisão</h3>
    ${tem?`<p class="rev-sorteio">Esta revisão tem <strong>${esc(plano.total)} ${plano.total===1?"questão":"questões"}</strong>, uma de cada ${plano.total===1?"tópico do ciclo com banco publicado":"um dos "+esc(plano.total)+" tópicos do ciclo com banco publicado"}${plano.materias>1?", nas "+esc(plano.materias)+" matérias que você estudou":""}.</p>
    <p class="rev-nota">Toda matéria que você estudou no ciclo entra aqui, com uma questão por tópico. Uma questão toca um ponto do assunto, e não o assunto inteiro, então a revisão mostra onde a memória está firme e onde ficou frouxa, sem substituir a leitura. Quando uma questão apontar um tópico inseguro, volte ao conteúdo dele antes de seguir, quantas vezes precisar. Reler faz parte da revisão. Ao refazer, você recebe questões diferentes das que já respondeu, enquanto houver banco no tópico.</p>`:""}
    <p>Tópicos desta revisão:</p><ul class="rev-disponibilidade">${materias.map(m=>`<li>${esc(m.top)} <small>(${esc(m.mat)})</small>: ${esc(m.itens.length)} questões disponíveis${m.itens.length?"":" (não entra na sessão)"}</li>`).join("")}</ul>
    <button class="ex-btn" type="button" data-action="revIniciarQuestoes" data-num="${esc(bloco.num)}"${tem?"":" disabled"}>${resultado?"↻ Refazer a revisão":"Gerar revisão"}</button>
    <p class="rev-ajuda">${tem?"Questões embaralhadas, sem repetição na sessão. Ao responder todas, a nota é salva, os tópicos abaixo são marcados como revisados e o dia entra no histórico do cronograma. Você pode marcar ou desmarcar um tópico à mão quando quiser. Refazer substitui a nota anterior.":"Ainda não há questões publicadas para os tópicos desta revisão. Você pode continuar usando seu material e marcar os tópicos à mão."}</p>
  </section>`;
}
function revIniciarQuestoes(num){
  const bloco=buildBlocosRevisao().find(b=>b.num===num);
  if(!bloco||bloco.isFutura) return;
  iniciarBlocoQuestoes(bloco);
}
function iniciarBlocoQuestoes(bloco){
  const plano=revPlano(bloco);
  if(!plano.total){showToast("Não há questões disponíveis para esta revisão.");return;}
  if(!_confirmarRefazer(bloco)) return;
  if(_exSessao&&!confirm("Iniciar esta atividade substituirá a sessão de exercícios em andamento. Continuar?")) return;
  /* Uma questão por tópico do ciclo, preferindo as que ele ainda não
     respondeu, para o refazer não devolver a mesma prova. */
  _exSessao={itens:_escolherPorTopico(plano.grupos),i:0,respostas:{},verComentario:false,
    revisao:{id:revResultadoId(bloco),num:bloco.num,tipo:bloco.tipo||"revisao",key:bloco.key,
             topKeys:_topKeysDoBloco(bloco)}};
  navTo("exercicios"); window.scrollTo(0,0);
}

/* Chaves de DIA dos tópicos que o bloco cobre. É o que permite marcar a
   revisão sozinha no fim da sessão, sem o aluno ter de clicar tópico a
   tópico. A Revisão Geral fica de fora de propósito: ela sorteia do edital
   inteiro, inclusive de assunto que o aluno ainda não estudou, e marcar ali
   diria que ele revisou o que nunca viu. */
function _topKeysDoBloco(bloco){
  return [...new Set(((bloco&&bloco.topicos)||[]).map(t=>t.key).filter(Boolean))];
}

/* Refazer substitui a nota. O aviso existe porque a troca é definitiva e o
   aluno costuma descobrir isso depois de já ter perdido o resultado bom. */
function _confirmarRefazer(bloco){
  const r=(STATE.revisoesResultados||{})[revResultadoId(bloco)];
  if(!r) return true;
  return confirm("Você já tem um resultado aqui: "+r.nota+" / 10 ("+r.pct+"%).\n\n"
    +"Ao concluir esta nova tentativa, a nota anterior é substituída pela nova. Continuar?");
}

/* O mini simulado abre assim que as revisões dele fecham, o que pode ser antes
   da data. Nesse caso o registro entra em HOJE com o número do simulado: a data
   planejada anda com o plano, e um registro preso nela se perderia. */
function _registrarSimulado(key,pct,resultadoId){
  const k=diaDoRegistro(key);
  if(!STATE.dias[k]) STATE.dias[k]={};
  if(k!==key){
    const doId=/mini:c(\d+)/.exec(resultadoId||""), m=minisDoPlano().find(x=>x.key===key);
    const num=doId?+doId[1]:m?m.num:0; if(num) STATE.dias[k].miniNum=num;
  }
  STATE.dias[k].simuladoFeito=true; STATE.dias[k].simuladoScore=pct;
  if(resultadoId) STATE.dias[k].simuladoResultadoId=resultadoId;
  _carimbarRegistro(k); planoMudou();
  return k;
}
function revSalvarResultado(sessao){
  if(!sessao||!sessao.revisao||sessao.resultadoSalvo||!sessao.itens.length) return false;
  if(sessao.itens.some(it=>sessao.respostas[it.q.id]===undefined)) return false;
  const materias=[];let acertos=0;
  sessao.itens.forEach(it=>{
    let m=materias.find(m=>m.mat===it.mat);if(!m){m={mat:it.mat,total:0,acertos:0};materias.push(m);}
    m.total++;if(sessao.respostas[it.q.id]===it.q.gabarito){m.acertos++;acertos++;}
  });
  materias.forEach(m=>m.pct=Math.round(100*m.acertos/m.total));
  const total=sessao.itens.length,pct=Math.round(100*acertos/total);
  if(!STATE.revisoesResultados) STATE.revisoesResultados={};
  STATE.revisoesResultados[sessao.revisao.id]={dia:fmt(new Date()),total,acertos,pct,nota:(10*acertos/total).toFixed(1),materias};
  const key=sessao.revisao.key;
  if(sessao.revisao.tipo==="revisao"){
    /* A revisão comum não gravava nada no dia: a nota ficava só em
       revisoesResultados e o cronograma nem sabia que ela aconteceu. */
    const k=diaDoRegistro(key);
    if(!STATE.dias[k]) STATE.dias[k]={};
    STATE.dias[k].revisaoFeita=true;
    if(k!==key) STATE.dias[k].revisaoNum=sessao.revisao.num;   // feita antes da data: vale o número
    STATE.dias[k].revisaoScore=pct;
    STATE.dias[k].revisaoResultadoId=sessao.revisao.id;
  }
  if(sessao.revisao.tipo==="mini"){
    _registrarSimulado(key,pct,sessao.revisao.id);
  }
  /* Marca os tópicos cobertos como revisados. Era trabalho manual, tópico a
     tópico, depois de já ter respondido as questões deles. */
  if(sessao.revisao.tipo!=="geral"){
    (sessao.revisao.topKeys||[]).forEach(k=>{
      if(!STATE.dias[k]) STATE.dias[k]={};
      STATE.dias[k].exRevisao=true;
    });
  }
  if(key&&typeof _carimbarRegistro==="function") _carimbarRegistro(sessao.revisao.tipo==="geral"?key:diaDoRegistro(key));
  if(sessao.revisao.tipo==="geral"){
    if(!STATE.dias[key]) STATE.dias[key]={};
    STATE.dias[key].revisaoGeralFeita=true;
    STATE.dias[key].revisaoGeralScore=pct;
    STATE.dias[key].revisaoGeralResultadoId=sessao.revisao.id;
  }
  sessao.resultadoSalvo=true;return true;
}

/* Liberação antecipada dos simulados (12/09/2026).
   A data sozinha travava quem estuda adiantado: o aluno terminava as três
   revisões que o Mini Simulado cobre e ainda esperava duas semanas para
   poder testar. As Revisões já resolvem isso em cascata; os simulados
   passam a usar o mesmo critério. Quem não estudou continua vendo a data,
   porque prova de matéria não vista não mede preparação, mede sorte. */
/* Só entra na prova o tópico que o aluno estudou E avaliou. A nota por
   tópico é a fonte: em dia com vários tópicos, percepcoes[ti] diz qual
   deles foi avaliado, um por um. O filtro das Revisões olha a nota do DIA,
   que fica preenchida pela agregação e deixa passar tópico não avaliado
   quando o dia tem extras de recuperação. Num simulado isso não pode
   acontecer: prova de matéria não vista não mede preparação. */
function _simTopicosEstudados(){
  const set=new Set();
  if(typeof getTopicosDoDia!=="function") return set;
  Object.entries(STATE.dias||{}).forEach(([k,v])=>{
    if(!v) return;
    const tops=getTopicosDoDia(k)||[];
    const porTopico=v.percepcoes&&Object.keys(v.percepcoes).length>0;
    tops.forEach((t,ti)=>{
      if(!t||!t.mat||!t.top) return;
      const avaliado=porTopico?!!v.percepcoes[ti]:!!v.percepcao;
      if(avaliado) set.add(t.mat+"|"+t.top);
    });
  });
  return set;
}
function _simFiltrarEstudados(topicos){
  const set=_simTopicosEstudados();
  return (topicos||[]).filter(t=>t&&set.has(t.mat+"|"+t.top));
}
function _simRevsLiberadas(revNums){
  if(!Array.isArray(revNums)||!revNums.length) return false;
  const blocos=buildBlocosRevisao();
  return revNums.every(n=>{ const b=blocos.find(x=>x.num===n); return !!b&&!b.isFutura; });
}
/* A Revisão Geral cobre o edital inteiro, então o gatilho dela é o plano
   inteiro: todas as revisões liberadas. */
function _simGeralLiberada(){
  const blocos=buildBlocosRevisao();
  return blocos.length>0&&blocos.every(b=>!b.isFutura);
}
function miniBloco(key){
  const m=STATE.inicio&&STATE.prova?minisDoPlano().find(x=>x.key===key||"mini:"+x.rid===key):null;
  if(!m) return null;
  key=m.key;
  const info=getSimuladoInfo(key);
  const futura=key>fmt(new Date())&&!_simRevsLiberadas(info.revNums);
  return {tipo:"mini",num:key,key,rid:m.rid,topicos:_simFiltrarEstudados(info.topicos),isFutura:futura};
}
/* ── SIMULADOS: quem monta a prova é o sistema ──────────────────────────
   A revisão e o simulado usam o mesmo sorteio, e o que muda é o limite e
   o recorte: a revisão cobre o ciclo, o mini cobre os ciclos liberados e a
   Revisão Geral cobre o edital. Em todos, o que se treina é o ritmo, e por
   isso quem monta é o sistema: rodízio entre os tópicos, até o limite
   do formato. Banco menor que o limite não trava nada, entra o que existe
   e a tela diz o número antes de começar, porque o aluno precisa saber o
   tamanho da prova para se organizar. */
const SIM_LIMITE={mini:30,geral:50};
const SIM_MIN_POR_QUESTAO=2;

/* A ORDEM DA FILA É QUEM GARANTE A MATÉRIA NA SESSÃO.

   Corrigido em 20/09/2026. O rodízio por tópico já impedia que um tópico
   de banco grande abocanhasse a sessão. Só que, passando do limite do
   formato, os tópicos do fim da fila eram cortados, e a fila vinha
   embaralhada: matéria com dois tópicos podia cair inteira por azar
   enquanto a de quinze ficava com a sessão toda. Quem estudou uma matéria
   espera ver questão dela, e o corte por acaso quebrava essa promessa.

   O conserto foi na ordem, não no rodízio: as filas são intercaladas por
   matéria antes de começar, então as primeiras vagas cobrem uma matéria
   de cada vez, e só depois vem o segundo tópico de qualquer uma. Toda
   matéria entra, e daí para frente a divisão volta a ser proporcional ao
   número de tópicos, que é como o aluno gastou o tempo dele. Rotacionar
   por matéria até o fim seria pior: daria metade da sessão à matéria de
   um dia só, num ciclo em que ele passou quatro dias na outra. */
function _intercalarPorMateria(grupos){
  const porMat=new Map();
  _embaralhar(grupos).forEach(g=>{
    const k=g.mat||"";
    if(!porMat.has(k)) porMat.set(k,[]);
    porMat.get(k).push(g);
  });
  const listas=[...porMat.values()],out=[];
  for(let i=0;listas.some(l=>l.length>i);i++)
    for(const l of listas) if(l[i]) out.push(l[i]);
  return out;
}
function _simSortear(grupos,limite){
  const filas=_intercalarPorMateria(grupos.filter(g=>g.itens.length))
                .map(g=>_embaralhar(g.itens.slice()));
  const vistos=new Set(),out=[];
  let rodouAlgo=true;
  while(rodouAlgo&&out.length<limite){
    rodouAlgo=false;
    for(const fila of filas){
      if(out.length>=limite) break;
      while(fila.length){
        const it=fila.shift();
        if(vistos.has(it.q.id)) continue;
        vistos.add(it.q.id); out.push(it); rodouAlgo=true; break;
      }
    }
  }
  return _embaralhar(out);
}
function _simPlanoBase(bloco){
  const grupos=revTopicos(bloco),vistos=new Set();
  grupos.forEach(g=>g.itens.forEach(it=>vistos.add(it.q.id)));
  const limite=SIM_LIMITE[bloco.tipo]||SIM_LIMITE.mini;
  const disponiveis=vistos.size;
  return {grupos,disponiveis,limite,total:Math.min(limite,disponiveis)};
}
function _simPlano(bloco){
  const p=_simPlanoBase(bloco);
  if(STATE.prefeitura!=="cproRAnbima"||bloco.tipo!=="mini"||typeof mixCasosElegiveis!=="function") return p;
  p.casos=mixCasosElegiveis(bloco.topicos);
  p.total=p.casos.length?Math.min(p.limite,p.disponiveis+3):0;
  return p;
}
function _simMinutos(n){ return Math.max(5,n*SIM_MIN_POR_QUESTAO); }
/* Lista por tópico enquanto couber na tela. Acima de 12 tópicos, que é o
   caso da Revisão Geral, vira resumo por matéria: 125 linhas de tópico não
   informam nada, só empurram o botão para fora da tela. */
const SIM_MAX_LISTA=12;
/* O aluno quer ver QUAIS conteúdos entram, não um resumo por matéria: é
   assim que ele confere se a prova bate com o que estudou. Lista longa não
   vira resumo, vira caixa com rolagem, para o botão não sair da tela. */
function _simListaTopicos(grupos){
  const cls=grupos.length>SIM_MAX_LISTA?" sim-lista-rolagem":"";
  const porMat=new Map();
  grupos.forEach(g=>{ if(!porMat.has(g.mat)) porMat.set(g.mat,[]); porMat.get(g.mat).push(g); });
  const itens=[...porMat].map(([mat,gs])=>
    `<li class="sim-lista-mat">${esc(mat)}</li>`+gs.map(g=>
      `<li>${esc(g.top)}: ${esc(g.itens.length)} ${g.itens.length===1?"questão":"questões"}${g.itens.length?"":" (não entra no sorteio)"}</li>`
    ).join("")).join("");
  return `<ul class="rev-disponibilidade sim-lista${cls}">${itens}</ul>`;
}
/* cfg: {titulo, escopo, acao, rotulo} */
function simConfiguracaoHtml(bloco,cfg){
  if(!bloco) return "";
  const resultado=revResultadoHtml((STATE.revisoesResultados||{})[revResultadoId(bloco)]);
  if(bloco.isFutura){
    const tops=bloco.topicos||[];
    const previstos=tops.length>SIM_MAX_LISTA
      ?[...new Set(tops.map(t=>t.mat))].map(m=>`<li>${esc(m)}</li>`).join("")
      :tops.map(t=>`<li>${esc(t.top)} <small>(${esc(t.mat)})</small></li>`).join("");
    return `${resultado}<section class="rev-questoes" aria-label="${esc(cfg.titulo)}">
      <h3>${esc(cfg.titulo)}</h3>
      <p>${esc(cfg.espera)} ${tops.length>SIM_MAX_LISTA?"Matérias previstas:":"Tópicos previstos:"}</p>
      <ul class="rev-disponibilidade">${previstos}</ul>
    </section>`;
  }
  if(!(bloco.topicos||[]).length){
    return `${resultado}<section class="rev-questoes" aria-label="${esc(cfg.titulo)}">
      <h3>${esc(cfg.titulo)}</h3>
      <p>${esc(cfg.vazio)}</p>
    </section>`;
  }
  const p=_simPlano(bloco);
  const tem=p.total>0;
  const interativo=STATE.prefeitura==="cproRAnbima"&&bloco.tipo==="mini";
  const formato=tem
    ?(p.total>=p.limite
      ?`<p class="sim-formato">Esta prova tem <strong>${esc(p.total)} questões</strong>, sorteadas pelo sistema ${esc(cfg.escopo)}. ${interativo?"Um bloco interativo conta como três questões: uma árvore completa e duas questões objetivas. ":""}A cada tentativa o sorteio é novo.</p>`
      :`<p class="sim-formato">Esta prova tem <strong>${esc(p.total)} ${p.total===1?"questão":"questões"}</strong>, que é tudo o que existe publicado ${esc(cfg.escopo)}. ${interativo?"Três pontos vêm de um bloco interativo vinculado aos conteúdos estudados. ":""}O formato comporta até ${esc(p.limite)}, e a prova cresce sozinha conforme o banco aumenta.</p>`)
    :"";
  const ritmo=tem
    ?`<p class="sim-ritmo">Simulado não serve só para medir o que você sabe. Ele treina o que o estudo de conteúdo não treina: ler o enunciado uma vez, decidir, marcar e seguir para a próxima sem voltar atrás. Quem nunca fez isso chega na prova sabendo a matéria e perdendo tempo. Resolva as ${esc(p.total)} questões de uma vez só, sem pausa e sem consultar o material. Como referência de ritmo, reserve cerca de <strong>${esc(_simMinutos(p.total))} minutos</strong>, na conta de dois minutos por questão.</p>`
    :"";
  return `${resultado}<section class="rev-questoes" aria-label="${esc(cfg.titulo)}">
    <h3>${esc(cfg.titulo)}</h3>
    ${formato}${ritmo}
    <p>${esc(cfg.lista)} (<strong>${esc(p.grupos.length)}</strong>):</p>${_simListaTopicos(p.grupos)}
    <button class="ex-btn" type="button" data-action="${esc(cfg.acao)}" data-key="${esc(bloco.key)}"${tem?"":" disabled"}>${resultado?"↻ "+esc(cfg.refazer||cfg.rotulo):esc(cfg.rotulo)}</button>
    <p class="rev-ajuda">${tem?"Questões embaralhadas, sem repetição na mesma prova. Ao responder todas, a nota é salva e o dia entra no histórico do cronograma. Refazer substitui a nota anterior.":(interativo&&p.disponiveis?"Ainda não há árvore publicada para os tópicos estudados neste bloco. O mini simulado será liberado quando o banco interativo cobrir um desses conteúdos.":"Ainda não há questões publicadas para estes tópicos. Você pode fazer o simulado no seu material e registrar o resultado pelo botão do cartão.")}</p>
  </section>`;
}
function iniciarSimulado(bloco){
  if(!bloco||bloco.isFutura) return;
  const p=_simPlano(bloco);
  const itens=p.total?_simSortear(p.grupos,p.limite):[];
  if(!itens.length){ showToast("Ainda não há questões publicadas para este simulado."); return; }
  if(_exSessao&&!confirm("Iniciar esta atividade substituirá a sessão de exercícios em andamento. Continuar?")) return;
  if(!_confirmarRefazer(bloco)) return;
  _exSessao={itens,i:0,respostas:{},verComentario:false,
    revisao:{id:revResultadoId(bloco),num:bloco.num,tipo:bloco.tipo,key:bloco.key,rid:bloco.rid,topKeys:_topKeysDoBloco(bloco)}};
  navTo("exercicios"); window.scrollTo(0,0);
}

function miniConfiguracaoHtml(key){
  return simConfiguracaoHtml(miniBloco(key),{
    titulo:"Mini Simulado",
    escopo:"entre os tópicos já estudados das revisões que ele cobre",
    espera:"Abre na data planejada, ou antes disso se você concluir as revisões que ele cobre.",
    vazio:"Nenhum tópico deste simulado foi estudado e avaliado até agora. A prova é montada aqui assim que você concluir e dar sua nota de confiança aos tópicos das revisões que ele cobre.",
    lista:"Conteúdos que você estudou nestas revisões e entram no sorteio",
    acao:"miniIniciarQuestoes",
    rotulo:"Começar o Mini Simulado",
    refazer:"Refazer o Mini Simulado"
  });
}
function miniIniciarQuestoes(key){
  const bloco=miniBloco(key);
  if(STATE.prefeitura==="cproRAnbima") return mixMiniIniciar(bloco);
  iniciarSimulado(bloco);
}

/* A Revisão Geral é o ensaio da prova, então sorteia de TODO o edital, não
   só do que já foi estudado. Faltar assunto no ensaio é informação: mostra
   onde a cobertura não fechou antes do dia que importa. */
function rgTopicosEdital(){
  const tops=getTopicos(),mats=getMaterias(),out=[];
  mats.forEach(m=>(tops[m.nome]||[]).forEach(t=>out.push({mat:m.nome,top:t})));
  return out;
}
function rgBloco(key){
  if(!STATE.inicio||!STATE.prova||!key) return null;
  const futura=key>fmt(new Date())&&!_simGeralLiberada();
  return {tipo:"geral",num:key,key,topicos:_simFiltrarEstudados(rgTopicosEdital()),isFutura:futura};
}
function rgConfiguracaoHtml(key){
  if(STATE.prefeitura==="cproRAnbima") return mixCartaoHtml();
  return simConfiguracaoHtml(rgBloco(key),{
    titulo:"Revisão Geral: simulado completo",
    escopo:"entre todos os tópicos do edital que você já estudou",
    espera:"Abre na data planejada, ou antes disso se você concluir todas as revisões do plano.",
    vazio:"Nenhum tópico do edital foi estudado e avaliado até agora. A prova completa é montada aqui conforme você avança no cronograma.",
    lista:"Conteúdos que você já estudou e entram no sorteio",
    acao:"rgIniciarQuestoes",
    rotulo:"Começar a Revisão Geral",
    refazer:"Refazer a Revisão Geral"
  });
}
function rgIniciarQuestoes(key){ if(STATE.prefeitura==="cproRAnbima") return mixGeralIniciar(); iniciarSimulado(rgBloco(key)); }

/* Prova completa C-Pro R: prazo absoluto, estado por aluno e entrega única.
   A sessão guarda IDs, não cópias do banco, para não inflar o Firestore. */
let _provaAberta=false;
const PROVA_CPROR_MS=150*60*1000;
const PROVA_CPROR_MATERIAS=[
  {mat:"Prospecção e relacionamento com a pessoa investidora",qtd:9},
  {mat:"Análise de informações do cliente",qtd:9},
  {mat:"Indicação de investimentos",qtd:18},
  {mat:"Análise de portfólio e monitoramento da carteira",qtd:9}
];
function provaBanco(){
  const ids=new Set();
  return listarQuestoes("cproRAnbima",{niveis:[2,3],usarEm:"simulado"}).filter(it=>{
    if(ids.has(it.q.id)) return false;
    ids.add(it.q.id);return true;
  });
}
function provaPlano(){
  const banco=provaBanco();
  return PROVA_CPROR_MATERIAS.map(m=>({...m,itens:banco.filter(it=>it.mat===m.mat)}));
}
function provaSortear(plano){
  const uso=STATE.provaCprorUso||{},out=[];
  plano.forEach(m=>{
    // Menor exposição primeiro; empate sorteado. Inclui questões em branco
    // da tentativa anterior, pois já foram apresentadas ao aluno.
    const candidatos=_embaralhar(m.itens).sort((a,b)=>(uso[a.q.id]||0)-(uso[b.q.id]||0));
    out.push(...candidatos.slice(0,m.qtd));
  });
  return _embaralhar(out);
}
function provaTempo(s){
  const n=Math.max(0,Math.ceil((s.fimEm-Date.now())/1000));
  return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(x=>String(x).padStart(2,"0")).join(":");
}
function provaCartaoHtml(){
  const s=STATE.provaCpror,plano=provaPlano(),faltas=plano.filter(m=>m.itens.length<m.qtd);
  return `<section class="prova-card" aria-label="Revisão Geral C-Pro R">
    <span class="prova-etiqueta">Disponível a qualquer momento</span>
    <h2>Revisão Geral · C-Pro R</h2>
    <p class="prova-destaque">45 questões <span>·</span> 2h30 de prova</p>
    <p>Treine com todo o edital, inclusive assuntos que ainda não estudou. Questões de nível médio e difícil, com um novo sorteio a cada tentativa.</p>
    <ul class="prova-distribuicao">${plano.map(m=>`<li><span>${esc(m.mat)}</span><strong>${esc(m.qtd)} questões</strong></li>`).join("")}</ul>
    <p>O relógio continua contando se você sair ou fechar a página. Ao terminar o prazo, a prova é corrigida automaticamente. Questões em branco contam como erro.</p>
    ${s&&!s.resultado?`<p class="prova-aviso">Você tem uma prova em andamento. Tempo restante: ${esc(provaTempo(s))}.</p><button class="ex-btn" data-action="provaRetomar">Continuar simulado</button>`:
      `${s&&s.resultado?revResultadoHtml(s.resultado)+`<button class="ex-btn-sec" data-action="provaRetomar">Ver correção</button> `:""}<button class="ex-btn" data-action="provaIniciar"${faltas.length?" disabled":""}>${s?"Fazer novo simulado":"Iniciar simulado"}</button>`}
    ${faltas.length?`<p class="prova-aviso">Banco insuficiente para a distribuição completa: ${faltas.map(m=>esc(m.mat)+" ("+esc(m.itens.length)+" de "+esc(m.qtd)+")").join("; ")}. Aguarde a publicação de mais questões.</p>`:""}
  </section>`;
}
function provaIniciar(){
  if(STATE.prefeitura!=="cproRAnbima") return;
  if(STATE.provaCpror&&!STATE.provaCpror.resultado) return provaRetomar();
  const plano=provaPlano();
  if(plano.some(m=>m.itens.length<m.qtd)){showToast("O banco ainda não comporta a distribuição completa.");return;}
  if(!confirm("Você terá 2h30 para responder 45 questões de nível médio e difícil. O tempo começa agora e não pausa ao sair. A correção aparece somente ao entregar ou quando o prazo terminar. Iniciar?")) return;
  const itens=provaSortear(plano),agora=Date.now();
  STATE.provaCpror={ids:itens.map(it=>it.q.id),respostas:{},i:0,inicioEm:agora,fimEm:agora+PROVA_CPROR_MS};
  if(!STATE.provaCprorUso) STATE.provaCprorUso={};
  itens.forEach(it=>STATE.provaCprorUso[it.q.id]=(STATE.provaCprorUso[it.q.id]||0)+1);
  save();provaRetomar();
}
function provaRetomar(){
  if(STATE.prefeitura!=="cproRAnbima"||!STATE.provaCpror) return;
  _provaAberta=true;navTo("simulado");window.scrollTo(0,0);
}
function provaItens(s){
  const banco=new Map(provaBanco().map(it=>[it.q.id,it]));
  return s.ids.map(id=>banco.get(id)||{mat:"Questão indisponível",top:"",q:{id,alternativas:{},enunciado:"Esta questão não está disponível nesta versão do banco."}});
}
function provaVerificarPrazo(){
  const s=STATE.provaCpror;
  if(!s||s.resultado||Date.now()<s.fimEm) return false;
  provaFinalizar(true);return true;
}
function provaResponder(id,op){
  if(STATE.prefeitura!=="cproRAnbima"||provaVerificarPrazo()) return renderSimuladoPage();
  const s=STATE.provaCpror;
  if(!s||s.resultado||s.ids[s.i]!==id) return;
  const it=provaItens(s)[s.i];
  if(!Object.prototype.hasOwnProperty.call(it.q.alternativas,op)) return;
  s.respostas[id]=op;save();renderProvaCpror();
}
function provaNavegar(i){
  const s=STATE.provaCpror;
  if(STATE.prefeitura!=="cproRAnbima"||!s||!Number.isInteger(i)||i<0||i>=s.ids.length) return;
  provaVerificarPrazo();s.i=i;save();renderProvaCpror();window.scrollTo(0,0);
}
function provaEntregar(){
  const s=STATE.provaCpror;
  if(STATE.prefeitura!=="cproRAnbima"||!s||s.resultado) return;
  if(provaVerificarPrazo()) return renderProvaCpror();
  const brancas=s.ids.filter(id=>!s.respostas[id]).length;
  if(!confirm("Entregar o simulado agora? "+(brancas?brancas+" questões estão em branco e contarão como erro.":"Todas as questões foram respondidas."))) return;
  provaFinalizar(Date.now()>=s.fimEm);renderProvaCpror();window.scrollTo(0,0);
}
function provaFinalizar(prazo){
  const s=STATE.provaCpror;if(!s||s.resultado) return;
  const encerradaEm=Math.min(Date.now(),s.fimEm),dia=fmt(new Date(encerradaEm));
  const itens=provaItens(s),materias=[];let acertos=0;
  itens.forEach(it=>{
    let m=materias.find(m=>m.mat===it.mat);
    if(!m){m={mat:it.mat,total:0,acertos:0};materias.push(m);}
    const op=s.respostas[it.q.id],ok=!!op&&op===it.q.gabarito;
    m.total++;if(ok){m.acertos++;acertos++;}
    registrarResposta(it.q.id,op||"",ok,dia);
  });
  materias.forEach(m=>m.pct=Math.round(100*m.acertos/m.total));
  s.resultado={dia,total:s.ids.length,acertos,pct:Math.round(100*acertos/s.ids.length),nota:(10*acertos/s.ids.length).toFixed(1),materias,prazo:!!prazo,brancas:s.ids.filter(id=>!s.respostas[id]).length};
  s.encerradaEm=encerradaEm;
  if(!STATE.revisoesResultados) STATE.revisoesResultados={};
  STATE.revisoesResultados['prova-cpror']=s.resultado;
  if(typeof reavaliarDiasAutomaticos==="function") reavaliarDiasAutomaticos();
  // Treino livre não conclui antecipadamente um marco futuro do cronograma.
  save();
}
function provaTexto(html){
  const area=document.createElement("textarea");
  area.innerHTML=String(html||"").replace(/<\/(p|li|div)>|<br\s*\/?\s*>/gi,"\n").replace(/<[^>]*>/g,"");
  return esc(area.value);
}
function renderProvaCpror(){
  const el=document.getElementById("simuladoConteudo"),s=STATE.provaCpror;
  if(!el||!s||STATE.prefeitura!=="cproRAnbima") return;
  provaVerificarPrazo();
  const itens=provaItens(s),i=Math.max(0,Math.min(s.i||0,itens.length-1)),it=itens[i],q=it.q,r=s.resultado;
  const respondidas=s.ids.filter(id=>s.respostas[id]).length;
  el.innerHTML=`<section class="prova-card prova-run">
    <div class="prova-topo"><button class="ex-btn-sec" data-action="provaVoltar">← Simulados</button><strong>${r?"Prova encerrada":`Tempo restante <span id="provaRelogio" role="timer">${esc(provaTempo(s))}</span>`}</strong></div>
    <h2>${r?"Resultado":"Revisão Geral"} · C-Pro R</h2>
    ${r?`<p>${r.prazo?"Tempo esgotado. Correção automática concluída.":"Simulado entregue e corrigido."} ${esc(r.brancas)} questões em branco.</p>${revResultadoHtml(r)}`:`<p>${esc(respondidas)} de 45 respondidas. Você pode rever suas respostas antes de entregar.</p>`}
    <nav class="prova-grade" aria-label="Questões do simulado">${itens.map((x,n)=>`<button type="button" data-action="provaNavegar" data-i="${esc(n)}" class="${n===i?"atual ":""}${s.respostas[x.q.id]?"respondida":""}" aria-label="Questão ${esc(n+1)}, ${s.respostas[x.q.id]?"respondida":"em branco"}"${n===i?' aria-current="step"':""}>${esc(n+1)}</button>`).join("")}</nav>
    <div class="ex-migalha">Questão ${esc(i+1)} · ${esc(it.mat)} · ${esc(_exNivelLabel(q.nivel))}</div>
    <div class="ex-enunciado prova-texto">${provaTexto(q.enunciado)}</div>
    <div class="ex-alts">${Object.entries(q.alternativas).map(([op,txt])=>`<button type="button" class="ex-alt ${r?(op===q.gabarito?"certa":s.respostas[q.id]===op?"errada":""):s.respostas[q.id]===op?"escolhida":""}" data-action="provaResponder" data-id="${esc(q.id)}" data-op="${esc(op)}" aria-pressed="${s.respostas[q.id]===op}"${r?" disabled":""}><span class="ex-alt-letra">${esc(op.toUpperCase())}</span><span class="ex-alt-txt">${provaTexto(txt)}</span></button>`).join("")}</div>
    ${r?`<p>Sua resposta: ${esc(s.respostas[q.id]?s.respostas[q.id].toUpperCase():"em branco")}. Gabarito: ${esc((q.gabarito||"").toUpperCase())}.</p><div class="ex-coment prova-texto">${provaTexto(q.comentario)}</div>`:""}
    <div class="ex-acoes"><button class="ex-btn-sec" data-action="provaNavegar" data-i="${esc(i-1)}"${i===0?" disabled":""}>Anterior</button>${i<itens.length-1?`<button class="ex-btn" data-action="provaNavegar" data-i="${esc(i+1)}">Próxima</button>`:""}${!r?`<button class="ex-btn-sec" data-action="provaEntregar">Entregar simulado</button>`:""}</div>
  </section>`;
}
function provaTick(){
  const terminou=provaVerificarPrazo();
  if(terminou&&STATE.prefeitura==="cproRAnbima"&&STATE.pagina==="simulado") renderSimuladoPage();
  const el=document.getElementById("provaRelogio");
  if(el&&STATE.provaCpror&&!STATE.provaCpror.resultado) el.textContent=provaTempo(STATE.provaCpror);
}
if(typeof window!=="undefined"&&typeof window.addEventListener==="function"){
  setInterval(provaTick,1000);
  window.addEventListener("focus",provaTick);
  document.addEventListener("visibilitychange",provaTick);
}

/* A LISTA DO DIA (27/12/2026)
   Quarta forma. As tres anteriores e o motivo de cada recusa estao no
   handoff. O que elas ensinaram e continua valendo: todos os topicos do
   mesmo tamanho, nada escondido, botao pequeno, estrelas a vista.
   O que entrou agora e o sinal de conclusao: o numero do topico mora num
   marcador que vira um visto quando o aluno da a nota. "Concluido" aqui e o
   mesmo "concluido" do resto do app, ou seja, topico com confianca marcada.
   Abrir a aula acende um estado do meio, "Lido".
   A materia so aparece em cada linha quando o dia mistura materias; senao
   ela vai uma vez so, no alto do cartao.
   recem traz os indices concluidos desde a ultima vez que a tela foi
   desenhada: sao os unicos que animam. */
function renderTopicosHoje(key,topicos,recem){
  if(!topicos.length) return "Nenhum conteúdo novo previsto. Consulte o cronograma para a atividade do dia.";
  const est=STATE.dias[key]||{}, multi=topicos.length>1;
  const nota=i=>multi?((est.estrelasList||{})[i]||0):(est.estrelas||nivelToStars(est.percepcao||""));
  const tempo=Math.round(MIN_POR_TOPICO_H*60)+" min";   // leitura e exercícios
  const proximo=topicos.findIndex((t,i)=>!nota(i));   // o primeiro ainda sem confianca
  const mistura=topicos.some(t=>t.mat!==topicos[0].mat);
  return `<div class="hj-lista">`+topicos.map((t,i)=>{
    const n=nota(i), lido=!n&&!!(est.lidosList||{})[i];
    const estrelas=[1,2,3,4,5].map(v=>`<button type="button" ${multi?'data-action="setStarHojeTopico"':'data-action="setStarHoje"'} data-key="${esc(key)}" data-ti="${i}" data-n="${v}" aria-label="${v} de 5 estrelas para ${esc(t.top)}" aria-pressed="${n===v}" class="${v<=n?"on":""}">★</button>`).join("");
    return `<article class="hj-item${i===proximo?" prox":""}${lido?" lido":""}${n?" feito":""}${n&&(recem||[]).includes(i)?" recem":""}" aria-label="${esc(t.mat+": "+t.top)}">
        <span class="hj-marca" aria-hidden="true">${n?_HJ_VISTO:multi?i+1:""}</span>
        <div>
          <div class="hj-item-topo">
            <h3 class="hj-item-tit">${esc(t.top)}</h3>
            <span class="hj-item-tempo">${n?"Concluído":lido?"Lido":tempo}</span>
          </div>
          ${mistura?`<div class="hj-item-mat">${esc(t.mat)}</div>`:""}
          <div class="hj-item-pe">
            ${_btnConteudo(t.mat,t.top,n?"Rever a aula":lido?"Voltar à aula":"Ler o conteúdo")}${_btnAula(t.mat,t.top)}
            <div class="hj-item-conf">
              <span class="hj-item-conf-lbl">Confiança</span>
              <span class="hj-item-estrelas" role="group" aria-label="Sua confiança neste tópico">${estrelas}</span>
            </div>
          </div>
        </div>
      </article>`;
  }).join("")+`</div>`;
}
const _HJ_VISTO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
/* Compara com o ultimo desenho para saber o que acabou de ser concluido.
   Vale tambem para a nota dada no fim da aula: quando o aluno volta para
   Hoje, o visto se desenha na frente dele. Na primeira vez nada anima. */
let _hojeVistos=null;
function _hojeRecem(key,topicos){
  const est=STATE.dias[key]||{};
  const feitos=topicos.map((t,i)=>(topicos.length>1?(est.estrelasList||{})[i]:(est.estrelas||est.percepcao))?i:-1).filter(i=>i>=0);
  const antes=(_hojeVistos&&_hojeVistos.key===key)?_hojeVistos.feitos:feitos;
  _hojeVistos={key,feitos};
  return feitos.filter(i=>!antes.includes(i));
}
/* A nota do ultimo topico costuma ser dada la embaixo, com o topo do cartao
   fora da tela. Sem isto o aluno fecha o dia e nao ve nada acontecer. */
function _hojeMostrarFecho(){
  const f=document.querySelector("#hojeConteudo .hj-fecho.recem");
  if(!f||f.getBoundingClientRect().top>=64) return;
  const calmo=!!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  f.scrollIntoView({behavior:calmo?"auto":"smooth",block:"start"});
}
/* Leva as questoes dos topicos do dia, ja filtradas. */
function hojePraticar(){
  const tops=getTopicosDiaBase(fmt(new Date())).filter(t=>temQuestoes(STATE.prefeitura,t.mat,t.top));
  if(!tops.length){ navTo("exercicios"); return; }
  _exFiltro={materia:tops[0].mat,topicos:tops.map(t=>({mat:t.mat,top:t.top})),niveis:[],soErradas:false,soNaoRespondidas:false};
  _exChegadaPorAtalho("");
}
function setStarHojeTopico(key,ti,n){
  if(!Number.isInteger(ti)||ti<0||ti>=getTopicosDiaBase(key).length||!Number.isInteger(n)||n<1||n>5) return;
  setStarTopico(key,ti,n);
  renderHoje();
  _hojeMostrarFecho();
}
