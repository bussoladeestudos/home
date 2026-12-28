/* Cronograma (27/12/2026). Roda as funcoes de verdade: o motor e as telas num
   mesmo contexto, com um plano real da CPA.

   Rodar: node --test tests/cronograma.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const raiz=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(raiz,f),"utf8").replace(/\r\n/g,"\n");
const ui=read("js/ui.js"),motor=read("js/engine.js"),index=read("index.html"),css=read("css/app.css");
const semCom=t=>t.replace(/\/\*[\s\S]*?\*\//g,"").replace(/^\s*\/\/.*$/gm,"");
const fonte=n=>{ const m=ui.match(new RegExp("^function "+n+"\\(.*\\}\\n","m"))||ui.match(new RegExp("^function "+n+"\\([\\s\\S]*?\\n\\}\\n","m")); assert.ok(m,n+" não encontrada em ui.js"); return m[0]; };
const pagina=()=>{ const i=index.indexOf('id="page-cronograma"'); assert.ok(i>0); return index.slice(i,index.indexOf("<!-- PAGE: MATÉRIAS -->",i)); };
const TELAS=["_cronCartao","_cronEstado","_cronDiaFeito","renderBarraSemanal","renderNotasSemana","renderDiaRevisaoGeral","renderDiaProva","getSimuladoInfo","renderDiaSimulado","renderMes","renderSemana","renderDiaRetaFinal","renderDiaNormal","_sabMedidosHtml","_rtLinha","sabStarHTML","_sabId","starToNivel","nivelToStars","linhaTopico","renderDiaRetornoTecnico","renderDiaLivre","_acoesDiaLivre","renderDiaDomingo","toggleDia","toggleCheck"];

function app(hoje,extra){
  global.window={}; require(path.join(raiz,"editais.js")); const w=global.window;
  const el={},D=class extends Date{ constructor(...a){ super(...(a.length?a:[hoje+"T12:00:00"])); } };
  const no=()=>({innerHTML:"",textContent:"",style:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){}});
  const c=vm.createContext({Date:D,console,EDITAIS:w.EDITAIS_DATA||app.ed,QUESTOES:{},setTimeout:()=>{},requestAnimationFrame:()=>{},save(){},showToast(){},repaintAllStars(){},
    esc:s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"),
    _btnConteudo:(m,t)=>`<button data-top="${t}">Ler</button>`,_btnAula:()=>"",_proxConteudoDoPlano:()=>null,congelarTopicosDoDia(){},_carimbarRegistro(){},
    sinalTopico:()=>({feito:false,alerta:false}),_MES_LONGO:["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],
    document:{getElementById:id=>el[id]||(el[id]=no())}});
  app.ed=c.EDITAIS;
  c.STATE=Object.assign({prefeitura:"cpaAnbima",inicio:"2026-11-02",prova:"2027-03-01",horasDia:2,diasLivres:[0],dias:{},extrasPorDia:{},questoes:{},exDias:{},ordemPlano:"recomendada",semanaOffset:0,mesOffset:0},extra||{});
  vm.runInContext(motor,c);
  vm.runInContext(ui.match(/^const _CR_NOMES=.*\n/m)[0]+ui.match(/^const _CR_VISTO=.*\n/m)[0]+ui.match(/^const _CR_ICO=[\s\S]*?\};\n/m)[0]+'const TXT_ALERTA_CONF="";'+TELAS.map(fonte).join("")+fonte("semanaStart")+fonte("getSemanaInicio")+fonte("getTopicoDiaByDateObj"),c);
  const run=s=>vm.runInContext(s,c);
  return {c,el,run,semana(){ run("renderSemana()"); return el.semanaGrid.innerHTML; },
    cartao(k){ const h=this.semana(),i=h.indexOf(`id="card-${k}"`); assert.ok(i>0,"sem cartão de "+k); return h.slice(h.lastIndexOf("<section",i),h.indexOf("</section>",i)); }};
}
const chaves=(a,pos)=>{ const o=[]; for(let i=0;i<7;i++){ const k=a.run(`(()=>{const d=getSemanaInicio();d.setDate(d.getDate()+${i});return fmt(d)})()`); if(pos===undefined||a.run(`getCicloPos("${k}")`)===pos) o.push(k); } return o; };
const estudar=(a,k,n)=>{ const t=a.run(`getTopicosDiaBase("${k}")`),e={percepcao:n===5?"alta":n>2?"media":"baixa",estrelas:n,lido:true,exercicios:true,estrelasList:{},percepcoes:{}}; t.forEach((_,i)=>{e.estrelasList[i]=n;e.percepcoes[i]=e.percepcao;}); a.c.STATE.dias[k]=e; };

test("dia passado sem registro diz isso, em vez de Aguardando",()=>{
  const a=app("2026-11-20"),k=chaves(a).find(k=>k<"2026-11-20"&&a.run(`getCicloPos("${k}")`)<=4&&a.run(`getCicloPos("${k}")`)>=0);
  assert.match(a.cartao(k),/Sem registro/); assert.doesNotMatch(a.semana(),/Aguardando/);
});
test("a semana fecha: Retorno Técnico e exercícios contam como dia concluído",()=>{
  const a=app("2026-11-22");
  chaves(a).forEach(k=>{ const p=a.run(`getCicloPos("${k}")`);
    if(p>=0&&p<=4) estudar(a,k,3); else if(p===5) a.c.STATE.dias[k]={rtFeito:true}; });
  const ex=chaves(a,6)[0];
  if(ex) a.run(`getTopicosFracos(getSemanaInicio()).forEach(f=>{ (STATE.dias[f.key]||(STATE.dias[f.key]={percepcao:"media"})).exRevisao=true; })`);
  if(chaves(a).some(k=>a.run(`isSimuladoDay("${k}")`))) chaves(a).filter(k=>a.run(`isSimuladoDay("${k}")`)).forEach(k=>a.c.STATE.dias[k]={simuladoFeito:true});
  a.semana(); assert.match(a.el.spbStat.innerHTML,/Semana concluída/);
});
test("a matéria aparece uma vez por grupo, e não em cada tópico",()=>{
  const a=app("2026-11-10",{horasDia:4}),k=chaves(a).find(k=>a.run(`getTopicosDiaBase("${k}")`).length>1),t=a.run(`getTopicosDiaBase("${k}")`);
  const grupos=t.filter((x,i)=>!i||x.mat!==t[i-1].mat).length;
  assert.equal((a.cartao(k).match(/<h3>/g)||[]).length,grupos); assert.equal((a.cartao(k).match(/multi-topico-text/g)||[]).length,t.length);
});
test("o cartão nasce fechado, e as notas só aparecem com as duas marcas",()=>{
  const a=app("2026-11-10"),k="2026-11-10"; assert.ok(a.run(`getCicloPos("${k}")`)<=4);
  assert.match(a.cartao(k),/Estudar hoje/); assert.doesNotMatch(a.cartao(k),/star-btn|data-top=/);
  a.run(`toggleDia("${k}")`); assert.match(a.cartao(k),/data-top=/); assert.doesNotMatch(a.cartao(k),/star-btn/);
  a.run(`toggleCheck("${k}","lido");toggleCheck("${k}","exercicios")`); assert.match(a.cartao(k),/star-btn/);
});
test("dia concluído diz Concluído com qualquer nota, e a nota vai nas estrelas",()=>{
  const a=app("2026-11-12"),k="2026-11-10"; estudar(a,k,2);
  const h=a.cartao(k); assert.match(h,/Concluído/); assert.match(h,/Confiança 2 de 5/); assert.doesNotMatch(h,/Reforço|Revisão/);
});
test("o Retorno Técnico nasce fechado e abre a lista ao reavaliar",()=>{
  const a=app("2026-11-21"); let rt=chaves(a,5)[0]; if(!rt){ a.c.STATE.semanaOffset=-1; rt=chaves(a,5)[0]; } assert.ok(rt);
  a.run(`getTopicosFracos(getSemanaInicio())`).forEach(f=>estudar(a,f.key,3));
  assert.match(a.cartao(rt),/Reavaliar/); assert.doesNotMatch(a.cartao(rt),/sab-star/);
  a.run(`toggleDia("${rt}")`); assert.match(a.cartao(rt),/sab-star/); assert.match(a.cartao(rt),/Desta semana/);
});
test("o mês usa as marcas do Dashboard e não cobra dia futuro",()=>{
  const a=app("2026-11-20"); estudar(a,"2026-11-10",4); a.run("renderMes()"); const h=a.el.calGrid.innerHTML;
  assert.match(h,/cr-cel feito" data-action="calCellClick" data-key="2026-11-10"/);
  assert.match(h,/cr-cel falta" data-action="calCellClick" data-key="2026-11-11"/);
  assert.doesNotMatch(h,/falta" data-action="calCellClick" data-key="2026-11-2[1-9]"/);
});
test("nenhum texto do Cronograma tem travessão, emoji ou resto de concurso",()=>{
  const cod=semCom(TELAS.map(fonte).join("")+pagina().replace(/<!--[\s\S]*?-->/g,"")).replace(/★/g,"");
  assert.doesNotMatch(cod,/[—→]|\p{Extended_Pictographic}/u); assert.doesNotMatch(cod,/\bcargo\b|concurso/i);
});
test("a tela não promete que a nota define quando o tópico volta",()=>{
  /* calcRevisoes agenda 7 e 30 dias para todo dia estudado. Enquanto for
     assim, este texto nao pode voltar. */
  assert.doesNotMatch(semCom(ui)+pagina(),/★ volta em 7 dias|5★ dominado|considerados do?minados/);
  assert.match(pagina(),/volta para revisão em 7 e em 30 dias/);
});
test("a grade de quatro colunas do dono continua",()=>{
  assert.match(css,/\.cr-semana\{ display:grid; grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
});
test("o Dashboard não cobra dia perdido: mostra quando o conteúdo termina",()=>{
  const el={},bz=plano=>{ const c=vm.createContext({esc:String,STATE:{inicio:"2026-09-01",prova:"2027-01-28",dias:{},questoes:{}},document:{getElementById:()=>el},fmt:()=>"2026-12-27",_dm:s=>s.slice(8)+"/"+s.slice(5,7),
    resumoDoPlano:()=>plano,_faltouHaPouco:()=>false,calcRumo:()=>({tag:"No ritmo",frase:"FRASE",nivel:"norte",angulo:0}),calcCobertura:()=>({pct:50,cobertos:54,total:108}),calcDiasRestantes:()=>30,revisoesPendentes:()=>0,_dashSemRegistro:()=>false,parseDate:()=>new Date(2027,0,28),_diaFeito:()=>true}); vm.runInContext(fonte("_provaHtml")+fonte("renderBussola")+"renderBussola(26)",c); return el.innerHTML; };
  const base={faltam:0,total:108,estudados:54,antes:18,fim:"2027-01-10",prova:"2027-01-28"};
  assert.match(bz(base),/Fim do conteúdo/); assert.match(bz(base),/10\/01/); assert.match(bz(base),/18 dias antes da prova/); assert.doesNotMatch(bz(base),/Plano cumprido|26%/);
  assert.match(bz({...base,faltam:20,antes:null,fim:null}),/20 tópicos fora/); assert.match(bz({...base,estudados:108}),/concluído/); assert.match(bz({...base,auto:true}),/previsão/);
  assert.match(ui,/_dashSemRegistro\(\)\|\|STATE\.prova<fmt\(new Date\(\)\)/,"reta final some depois da prova");
  assert.doesNotMatch(semCom(ui),/Plano cumprido|de aderência/);
});
test("o dia de descanso tem corpo, e não parece um buraco na semana",()=>{
  const a=app("2026-11-10",{diasLivres:[1,5]});
  assert.match(a.cartao("2026-11-13"),/<h3>Descanso<\/h3>.*Se quiser estudar, conta como bônus/s);
  assert.match(a.cartao("2026-11-09"),/<h3>Descanso<\/h3><p>Sem conteúdo no plano\.<\/p>/);
  assert.match(css,/\.cr-dia\.livre\{ background:var\(--gray-100\)/);
});
test("trocar de semana e de mês é botão com nome escrito",()=>{
  for(const t of ["Semana anterior","Próxima semana","Mês anterior","Próximo mês"]) assert.ok(pagina().includes("<span>"+t+"</span>"),t);
});
test("as anotações têm pauta na mesma altura da linha de texto",()=>{
  /* Alturas diferentes riscam a letra: foi o defeito do caderno antigo. */
  assert.match(css,/\.cr-notas textarea\{[^}]*line-height:var\(--pauta\)[^}]*var\(--pauta\) repeat-y local/);
});

/* Peso visual (27/12/2026): o dono achou a tela "branco demais" e os botoes de
   semana sem cara de botao. O que segue foi aprovado em imagem. */
test("os botões de semana e de mês são cheios, e o período fica entre eles",()=>{
  const p=pagina();
  for(const [a,meio,b] of [["Semana anterior","semanaRange","Próxima semana"],["Mês anterior","mesNome","Próximo mês"]]){
    const i=p.indexOf(`<span>${a}</span>`),m=p.indexOf(`id="${meio}"`),f=p.indexOf(`<span>${b}</span>`);
    assert.ok(i>0&&i<m&&m<f,a);
  }
  const regra=[...css.matchAll(/^\.cr-periodo button\{([^}]*)\}/gm)].pop()[1];
  assert.match(regra,/background:#E5F4B5/); assert.doesNotMatch(regra,/background:var\(--white\)/);
});
test("a barra da semana mostra um traço por dia de plano, e só os feitos acesos",()=>{
  const a=app("2026-11-05",{dias:{"2026-11-02":{percepcao:"alta",estrelas:5}}}); a.semana();
  const t=a.el.spbSegs.innerHTML, n=a.el.spbStat.innerHTML.match(/(\d+) de (\d+)/);
  assert.equal((t.match(/<i /g)||[]).length,+n[2]); assert.equal((t.match(/class="feito"/g)||[]).length,+n[1]); assert.equal(+n[1],1);
});
test("dia aberto na primeira fileira não deixa buraco: o caderno pega a sobra",()=>{
  const vao=dias=>{ const h=app("2026-11-10",{dias}).semana().match(/cr-notas"(?: style="--vao:(\d)")?/); assert.ok(h); return h[1]?+h[1]:0; };
  assert.equal(vao({}),0);
  assert.equal(vao({"2026-11-10":{aberto:true}}),4);
  assert.equal(vao({"2026-11-10":{aberto:true},"2026-11-11":{aberto:true}}),3);
  assert.equal(vao({"2026-11-13":{aberto:true}}),0,"sexta fica na segunda fileira e só estica a fileira dela");
});
test("a peça forte da tela é uma só: a barra do período, em verde fundo",()=>{
  assert.match(css,/^\.cr-nav\{[^}]*background:#173E2C/m);
});

/* O dono pediu que abrir o Cronograma levasse ao dia, usou, e voltou atras no mesmo dia (27/12/2026):
   abrir nao mexe no lugar, e quem leva ao dia e so o botao Hoje, que passou a chamar a atencao. */
test("abrir o Cronograma não pula para o dia; quem leva é o botão Hoje",()=>{
  const log=[], el=()=>({classList:{add(){},remove(){},toggle(){}},setAttribute(){},removeAttribute(){},dataset:{},style:{}});
  const c=vm.createContext({STATE:{pagina:"hoje",semanaOffset:3,mesOffset:2,cronView:"semana"},save(){},document:{getElementById:()=>el(),querySelectorAll:()=>[],querySelector:()=>null},
    window:{scrollY:640,innerWidth:390,scrollTo:o=>log.push("rola "+o.top)},setCronView:v=>{ c.STATE.cronView=v; log.push("view "+v); },scrollAteCardHoje:()=>log.push("hoje"),chamarBotaoHoje:()=>log.push("chama"),aplicarDashView(){},closeSidebarMobile(){},renderConteudo(){},renderHoje(){},atualizarConteudoLido(){}});
  const i=ui.indexOf("let _cronVolta="); assert.ok(i>0,"falta o lugar de volta");
  vm.runInContext(ui.slice(i,ui.indexOf("\n",i)+1)+["alvoNavegacao","navTo","irParaHojeCronograma","voltarDoConteudo"].map(fonte).join("")+"\nvar _conteudoVoltarPara=null;",c);
  c.navTo("cronograma"); assert.equal(c.STATE.semanaOffset,0,"app recém-aberto começa na semana atual, e não na de outro dia");
  assert.ok(!log.includes("hoje"),"nem no celular a tela pula"); assert.ok(log.includes("rola 0"),"tela nova começa do alto"); assert.ok(log.includes("chama"),"o botão chama a atenção ao abrir");
  c.STATE.semanaOffset=-2; c.navTo("hoje"); log.length=0; c.navTo("cronograma"); assert.equal(c.STATE.semanaOffset,-2,"volta para a semana em que o aluno estava"); assert.ok(!log.includes("hoje"));
  c.STATE.cronView="mes"; c.navTo("hoje"); c.navTo("cronograma"); assert.equal(c.STATE.cronView,"mes","e para a mesma visão");
  log.length=0; c.irParaHojeCronograma(); assert.equal(c.STATE.semanaOffset,0); assert.equal(c.STATE.mesOffset,0); assert.equal(c.STATE.cronView,"semana"); assert.equal(log.filter(x=>x==="hoje").length,1,"o botão leva ao dia, uma vez só");
  assert.ok(!log.includes("chama"),"quem acabou de usar o botão não precisa ser chamado de novo");
  /* aula aberta na semana seguinte: voltar nao pode perder o lugar */
  c.STATE.semanaOffset=1; vm.runInContext('_conteudoVoltarPara="cronograma"; _cronVolta=640;',c); c.STATE.pagina="conteudo"; log.length=0; c.voltarDoConteudo();
  assert.equal(c.STATE.semanaOffset,1); assert.ok(log.includes("rola 640")); assert.ok(!log.includes("hoje"));
});
test("o botão Hoje se destaca parado, e o pulso tem fim e respeita quem pede menos movimento",()=>{
  assert.match(index,/id="btn-hoje-cron"[^>]*>\s*<svg/); assert.match(css,/^\.cr-hoje\{[^}]*border:2px solid #FF5E3A/m);
  const m=css.match(/animation:crChama[^;}]*/g)||[]; assert.equal(m.length,1); assert.doesNotMatch(m[0],/infinite/);
  assert.ok(css.lastIndexOf("@media (prefers-reduced-motion:no-preference){",css.indexOf(m[0]))>css.lastIndexOf("}\n}",css.indexOf(m[0])),"a animação fica dentro da guarda de movimento");
});
