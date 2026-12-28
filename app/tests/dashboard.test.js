/* Dashboard (27/12/2026). O que o dono aprovou em imagem e nao pode voltar atras:
   sem XP e sem nivel, medalha de Dominio por acerto e nao por estrela, cada
   numero dito uma vez, e aluno novo sem parede de zeros.

   Rodar: node --test tests/dashboard.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const raiz=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(raiz,f),"utf8").replace(/\r\n/g,"\n");
const ui=read("js/ui.js"),motor=read("js/engine.js"),index=read("index.html"),css=read("css/app.css");
const semCom=t=>t.replace(/\/\*[\s\S]*?\*\//g,"");
const fonte=n=>{ const m=ui.match(new RegExp("^function "+n+"\\([\\s\\S]*?\\n\\}\\n","m")); assert.ok(m,n+" não encontrada em ui.js"); return m[0]; };
const dash=()=>{ const i=index.indexOf('id="page-dashboard"'); assert.ok(i>0); return index.slice(i,index.indexOf("<!-- PAGE: CRONOGRAMA -->",i)); };

const B=(()=>{ global.window={}; require(path.join(raiz,"editais.js")); require(path.join(raiz,"conteudo","questoes-cpa.js"));
  return {e:global.window.EDITAIS_DATA,q:global.window.QUESTOES_DATA}; })();
function motorCpa(){
  global.EDITAIS=B.e; global.QUESTOES=B.q;
  global.STATE={prefeitura:"cpaAnbima",inicio:"2026-09-01",prova:"2027-03-01",horasDia:2,diasLivres:[0],dias:{},extrasPorDia:{},questoes:{},exDias:{},ordemPlano:"recomendada"};
  delete require.cache[require.resolve(path.join(raiz,"js","engine.js"))];
  return require(path.join(raiz,"js","engine.js"));
}
const MAT="Produtos do Mercado Financeiro";

test("XP, níveis e pop-up de nível não existem mais",()=>{
  const m=motorCpa().calcMedalhas(0);
  assert.equal(m.xp,undefined); assert.equal(m.patente,undefined); assert.equal(m.total,20);
  assert.doesNotMatch(semCom(ui),/patente/i); assert.doesNotMatch(semCom(motor),/patente/i);
  assert.doesNotMatch(css,/md-patente|md-xp/);
});
test("medalha de Domínio conta acerto nas questões, e estrela sozinha não conta",()=>{
  const E=motorCpa(),dom=()=>E.calcMedalhas(0).medalhas.find(x=>x.id==="dom10").valor;
  global.STATE.dias["2026-11-20"]={percepcao:"alta",estrelas:5,estrelasList:{0:5,1:5}};
  assert.equal(dom(),0,"nota que o aluno se dá não prova domínio");
  const tops=E.getTopicos()[MAT].filter(t=>E.getQuestoes("cpaAnbima",MAT,t).length>=4),[a,b,c]=tops;
  const q=t=>E.getQuestoes("cpaAnbima",MAT,t);
  q(a).slice(0,2).forEach(x=>E.registrarResposta(x.id,"a",true,"2026-11-20"));
  assert.equal(dom(),0,"duas questões ainda são sorte");
  E.registrarResposta(q(a)[2].id,"a",true,"2026-11-20"); assert.equal(dom(),1);
  q(b).slice(0,3).forEach((x,i)=>E.registrarResposta(x.id,"a",i<2,"2026-11-20")); assert.equal(dom(),1,"67% fica abaixo dos 70%");
  E.registrarResposta(q(b)[2].id,"a",true,"2026-11-21"); assert.equal(dom(),2,"refez e acertou: passa a contar");
  assert.ok(c);
});
test("a ordem do Dashboard é a que o dono definiu, com as conquistas no fim",()=>{
  const h=dash(),ids=["bussolaRumo","retaFinalBanner","painelExercicios","mapaGrid","dashConstancia","dashMedalhas"].map(x=>h.indexOf('id="'+x+'"'));
  assert.ok(ids.every(i=>i>0),"faltou um bloco"); assert.deepEqual(ids,[...ids].sort((a,b)=>a-b));
});
test("aluno novo não vê cartões zerados",()=>{
  const el={}; const c=vm.createContext({_exPeriodo:"7",_habMesOffset:0,STATE:{prefeitura:"x",inicio:"2026-12-27",dias:{},questoes:{}},_diaFeito:()=>false,document:{getElementById:id=>el[id]||(el[id]={innerHTML:"antigo"})}});
  vm.runInContext(["_dashSemRegistro","renderPainelExercicios","renderHabito","renderMedalhas"].map(fonte).join(""),c);
  vm.runInContext("renderPainelExercicios();renderHabito();renderMedalhas()",c);
  assert.equal(el.painelExercicios.innerHTML,""); assert.equal(el.dashConstancia.innerHTML,"");
  assert.match(el.dashMedalhas.innerHTML,/depois do primeiro dia de estudo/);
});
test("a conquista de Constância fala em recorde, porque a sequência atual pode estar em zero",()=>{
  const c=vm.createContext({esc:String,_conqUn:()=>""}); vm.runInContext(fonte("_conqOnde"),c);
  assert.equal(vm.runInContext('_conqOnde({id:"seq21",familia:"Constância",valor:14})',c),"Seu recorde é 14.");
  assert.equal(vm.runInContext('_conqOnde({id:"dom30",familia:"Domínio",valor:16})',c),"Você está em 16.");
});
function reta(dias){
  const el={style:{}}; const c=vm.createContext({STATE:{prova:"2026-12-28"},fmt:()=>"2026-12-20",esc:String,_dashSemRegistro:()=>false,isRetaFinal:()=>({active:true,diasRestantes:dias,cobertura:70}),calcMateriasStats:()=>[],document:{getElementById:()=>el}});
  vm.runInContext(fonte("renderRetaFinal")+"renderRetaFinal()",c); return el.innerHTML;
}
test("na véspera e no dia da prova, a reta final não manda simular",()=>{
  assert.match(reta(12),/Faça 5 simulados/);
  assert.match(reta(2),/Faça 1 simulado com/);
  for(const d of [1,0]) assert.doesNotMatch(reta(d),/simulado|Reforçar/i);
  assert.match(reta(1),/A prova é amanhã/); assert.match(reta(0),/A prova é hoje/);
});
test("nenhum texto do Dashboard tem travessão, seta ou emoji",()=>{
  const cod=["renderBussola","renderPainelExercicios","_barrasPorDia","renderHabito","_htmlMes","_insightRitmo","renderMedalhas","verMedalha","renderRetaFinal","renderMapaCalorPage"].map(fonte).join("")+dash();
  assert.doesNotMatch(semCom(cod).replace(/<!--[\s\S]*?-->/g,""),/[—→]|\p{Extended_Pictographic}/u);
});
test("no celular o gráfico de 30 dias cabe no cartão",()=>{
  /* 1fr puro cresce ate o conteudo: com 30 colunas o cartao cortava o texto. */
  assert.match(css,/\.ds-quest,\.ds-const,\.ds-reta-cols\{ grid-template-columns:minmax\(0,1fr\) \}/);
});
test("na véspera, o cartão do rumo não cobra revisão nem ritmo",()=>{
  const el={}; const rumo=dias=>{ const c=vm.createContext({esc:String,STATE:{inicio:"2026-09-01",prova:"2026-12-28",dias:{},questoes:{}},document:{getElementById:()=>el},
    fmt:()=>"2026-12-01",_dm:x=>x,resumoDoPlano:()=>({faltam:0,total:2,estudados:1,antes:3,fim:"2026-12-20"}),_faltouHaPouco:()=>false,calcRumo:()=>({tag:"NO RITMO",frase:"FRASE DO RITMO",nivel:"ok",ang:0}),calcCobertura:()=>({pct:50,cobertos:1,total:2}),calcDiasRestantes:()=>dias,
    revisoesPendentes:()=>4,_dashSemRegistro:()=>false,parseDate:()=>new Date(2026,11,28),_diaFeito:()=>true,setTimeout:()=>{},requestAnimationFrame:()=>{}}); vm.runInContext(fonte("_provaHtml")+fonte("renderBussola"),c); vm.runInContext("renderBussola(100)",c); return el.innerHTML; };
  assert.match(rumo(12),/FRASE DO RITMO/); assert.match(rumo(12),/4 revisões pendentes/);
  assert.doesNotMatch(rumo(1),/FRASE DO RITMO|revisões pendentes/);
});

/* O topo inteiro em verde escuro foi recusado pelo dono em 27/12/2026: "muito exagerada". */
test("no topo do Dashboard só o cartão da prova é escuro, e é o mesmo da tela Hoje",()=>{
  assert.match(css,/^\.ds-card\.ds-rumo\{[^}]*background:var\(--g-100\)/m); assert.match(css,/^\.hj-prova\{ background:#173E2C/m);
  assert.match(fonte("renderBussola"),/_provaHtml\(cob,passou\?-1:dias\)/); assert.match(fonte("renderHoje"),/_provaHtml\(cob,dias,/);
});
test("o cartão da prova serve para antes, no dia, depois e sem data",()=>{
  const c=vm.createContext({STATE:{prova:"2027-03-30"},parseDate:s=>new Date(s+"T12:00:00")}); vm.runInContext(fonte("_provaHtml"),c); const cob={pct:40,cobertos:50,total:125};
  assert.match(c._provaHtml(cob,93),/<b>93<\/b> dias para a prova[\s\S]*30 de março de 2027[\s\S]*50 de 125/); assert.match(c._provaHtml(cob,1),/<b>1<\/b> dia para/);
  assert.match(c._provaHtml(cob,0),/é o dia da prova/); assert.match(c._provaHtml(cob,-1),/Prova encerrada/);
  c.STATE.prova=null; assert.doesNotMatch(c._provaHtml(cob,null),/null|undefined|dias/);
});
test("o peso da prova abre a linha da matéria",()=>{
  const f=fonte("renderMapaCalorPage"),peso=f.indexOf('class="ds-peso'),nome=f.indexOf("<h3>${esc(m.nome)}");
  assert.ok(peso>0&&peso<nome);
});
