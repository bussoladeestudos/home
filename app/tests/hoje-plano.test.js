/* O que o aluno VÊ quando o plano se ajusta (27/12/2026): a linha calma na tela
   Hoje, as saídas quando não cabe, a prova vencida e os cartões do cronograma.
   Motor e telas de verdade no mesmo contexto.

   Rodar: node --test tests/hoje-plano.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const raiz=path.join(__dirname,".."), read=f=>fs.readFileSync(path.join(raiz,f),"utf8").replace(/\r\n/g,"\n");
const ui=read("js/ui.js"), motor=read("js/engine.js"); global.window={}; require(path.join(raiz,"editais.js"));
const fonte=n=>{ const m=ui.match(new RegExp("^function "+n+"\\(.*\\}\\n","m"))||ui.match(new RegExp("^function "+n+"\\([\\s\\S]*?\\n\\}\\n","m")); assert.ok(m,n+" não encontrada"); return m[0]; };
const TIPOS=ui.match(/^const _HJ_TIPOS=\{[\s\S]*?\n\};\n/m)[0];
const FN=["fmtHoras","_confTopicosEstudados","calcConfiancaMedia","calcCobertura","calcDiasRestantes","_planoPergunta","_semAjuste","_avisoPlanoTexto","renderHoje","_hojeProximos","renderTopicosHoje","_hojeRecem","isHojeDia1","_proxConteudoDoPlano","revisoesPendentes","buildBlocosRevisao","_avisoPlanoHtml","planoSaida","_hojeCicloEncerradoHtml","cicloResultado","_aceitarPrazo","_rotuloHoras","_dm","calcStreak","calcRitmo","calcProgresso","_diaCobrado","_cronCartao","_cronEstado","renderDiaNormal","linhaTopico","nivelToStars","starToNivel","_faltouHaPouco"];
function app(hoje,extra){
  const tela={innerHTML:""}, rel={h:hoje}, D=class extends Date{ constructor(...a){ super(...(a.length?a:[rel.h+"T12:00:00"])); } };
  const c=vm.createContext({Date:D,console,EDITAIS:global.window.EDITAIS_DATA,QUESTOES:{},CONTEUDO:{},_HJ_VISTO:"<svg></svg>",TXT_ALERTA_CONF:"",esc:String,save(){},renderTudo(){},document:{getElementById:()=>tela},showToast(){},_btnConteudo:()=>"<button>Ler</button>",_btnAula:()=>"",sinalTopico:()=>({alerta:false}),
    STATE:Object.assign({plano:"vivo",prefeitura:"cpaAnbima",ordemPlano:"recomendada",inicio:hoje,prova:"2027-06-19",horasDia:1,diasLivres:[0],dias:{},agenda:{},extrasPorDia:{},questoes:{},exDias:{}},extra||{})});
  vm.runInContext(motor,c); vm.runInContext(ui.match(/^const _CR_NOMES=.*\n/m)[0]+ui.match(/^const _CR_VISTO=.*\n/m)[0]+TIPOS+"let _hojeVistos=null;"+FN.map(fonte).join(""),c);
  const run=s=>vm.runInContext(s,c), a={S:c.STATE,run,ir(k){ rel.h=k; run("garantirPlanoVivo()"); return a; },aviso:()=>run("_avisoPlanoTexto()+_avisoPlanoHtml()"),tela(){ run("renderHoje()"); return tela.innerHTML; },
    estudar(){ const k=rel.h,t=run(`tipoDoDia("${k}")`); if(t==="conteudo"){ const T=run(`getTopicosDiaBase("${k}")`),l={},q={}; T.forEach((_,i)=>{l[i]=4;q[i]="media";}); c.STATE.dias[k]={topicosFix:T,estrelasList:l,percepcoes:q,estrelas:4,percepcao:"media"}; } else if(t==="coach") c.STATE.dias[k]={percepcao:"alta"}; else if(t==="rt") c.STATE.dias[k]={rtFeito:true}; else if(t==="ex") c.STATE.dias[k]={revisaoFeita:true}; run("planoMudou()"); },
    ate(k){ while(rel.h<k){ a.estudar(); const d=new Date(rel.h+"T12:00:00"); d.setDate(d.getDate()+1); a.ir(d.toISOString().slice(0,10)); } return a; }};
  return a.ir(hoje);
}
test("em dia, a tela não diz nada; faltou, uma linha calma com a consequência",()=>{
  const a=app("2026-12-28").ate("2027-01-06"); assert.equal(a.aviso(),""); a.ir("2027-01-12"); const h=a.aviso();
  assert.match(h,/Plano ajustado/); assert.match(h,/\d+ dias antes da prova/); assert.doesNotMatch(h,/<button|atras|perdid|falt/i,"sem pergunta e sem cobrança");
});
test("não cabe: três saídas que resolvem, e decidir depois só vale por hoje",()=>{
  const novo=()=>app("2026-12-28",{prova:"2027-04-24"}).ate("2027-01-10").ir("2027-02-17");
  let a=novo(); assert.match(a.aviso(),/tópicos não cabem/); assert.equal((a.aviso().match(/data-action="planoSaida"/g)||[]).length,4);
  a.run('planoSaida("horas")'); assert.equal(a.run("resumoDoPlano().faltam"),0); assert.equal(a.S.prova,"2027-04-24");
  a=novo(); a.run('planoSaida("prova")'); assert.equal(a.run("resumoDoPlano().faltam"),0); assert.equal(a.S.horasDia,1);
  a=novo(); a.run('planoSaida("manter")'); assert.doesNotMatch(a.aviso(),/não cabem/);
  a=novo(); a.run('planoSaida("depois")'); assert.doesNotMatch(a.aviso(),/não cabem/); a.ir("2027-02-18"); assert.match(a.aviso(),/não cabem/);
});
test("prova vencida pergunta como foi e oferece o próximo ciclo, sem perder o progresso",()=>{
  const a=app("2026-12-28",{prova:"2027-02-06"}).ate("2027-01-20").ir("2027-02-10"), tela=()=>a.run('_hojeCicloEncerradoHtml("","Bom dia","Ana",{cobertos:20,total:108})');
  assert.match(tela(),/Como foi a prova/); a.run('cicloResultado("nao")'); assert.match(tela(),/continuam contando/); assert.match(tela(),/Montar o próximo ciclo/); assert.equal(a.S.ciclos[0].resultado,"nao"); assert.ok(Object.keys(a.S.dias).length>10);
});
test("no cronograma, dia sem estudo explica em vez de cobrar, e dia futuro só mostra",()=>{
  const a=app("2026-12-28").ate("2026-12-30").ir("2027-01-02"), cartao=(k,h,p)=>a.run(`renderDiaNormal(parseDate("${k}"),0,"${k}",STATE.dias["${k}"]||{},${!!h},${!!p})`);
  const f=cartao("2026-12-30",0,1); assert.match(f,/Sem estudo/); assert.match(f,/seguiu para os próximos dias/); assert.doesNotMatch(f,/<button/);
  a.S.dias["2027-01-04"]={aberto:true}; if(a.run('tipoDoDia("2027-01-04")')==="conteudo"){ const x=cartao("2027-01-04"); assert.match(x,/conta para hoje/); assert.doesNotMatch(x,/star-btn|cr-check/); }
});
test("a sequência conta Retorno Técnico e exercícios, igual ao Dashboard",()=>{ const a=app("2026-12-28").ate("2027-01-06"); assert.equal(a.run("calcStreak()"),a.run("calcStreaks().atual")); assert.ok(a.run("calcStreak()")>=8); });
test("a frase da bússola só vira condição para quem faltou há pouco",()=>{
  const a=app("2026-12-28").ate("2027-01-20"); assert.equal(a.run("_faltouHaPouco()"),false); a.ir("2027-01-25"); assert.equal(a.run("_faltouHaPouco()"),true);
});
test("nenhum texto novo usa travessão",()=>{ [TIPOS,...["_avisoPlanoHtml","_avisoPlanoTexto","planoSaida","_hojeCicloEncerradoHtml","renderHoje","_hojeProximos","renderPlanoSetup","renderRotinaSetup"].map(fonte)].forEach(t=>assert.doesNotMatch(t.replace(/\/\*[\s\S]*?\*\//g,""),/—/)); });

/* Peso visual da tela Hoje (27/12/2026), aprovado em imagem pelo dono. */
const ate=(a,t)=>{ let n=0; while(a.run(`tipoDoDia(fmt(new Date()))`)!==t){ a.estudar(); const d=a.run('(()=>{const d=new Date();d.setDate(d.getDate()+1);return fmt(d)})()'); a.ir(d); assert.ok(++n<200,"nunca chegou em "+t); } return a; };
const botoes=h=>(h.match(/class="q-btn"/g)||[]).length;
test("Hoje: uma peça forte, o Coach dentro dela, e no máximo um botão principal nela",()=>{
  for(const t of ["conteudo","rt","ex","descanso","mini","treino","rg","prova"]){
    const h=ate(app("2026-12-28",{nome:"Ana Souza"}),t).tela();
    assert.equal((h.match(/class="qh /g)||[]).length,1,t); assert.equal((h.match(/class="hj-coach"/g)||[]).length,1,t); assert.ok(botoes(h)<=1,t+": "+botoes(h));
    assert.doesNotMatch(h,/hj-agora|hj-depois|hj-rodape|hj-card|[→✦—]/,t);
  }
});
test("no dia da prova ninguém manda fechar o dia nem fala em ajustar o plano",()=>{
  const h=ate(app("2026-12-28"),"prova").tela();
  assert.match(h,/Chegou o dia/); assert.match(h,/Boa prova/); assert.doesNotMatch(h,/feche o dia|embalo|ajustad|restantes|Próximos dias/i);
});
test("o ajuste do plano é contado pelo Coach, e a pergunta continua sendo pergunta",()=>{
  const a=app("2026-12-28").ate("2027-01-06"), dia=["12","13","14","15"].find(d=>a.ir("2027-01-"+d).run("tipoDoDia(fmt(new Date()))")==="conteudo"&&a.aviso());
  assert.ok(dia,"faltou um dia de conteúdo depois da falta"); const h=a.tela();
  assert.match(h.slice(h.indexOf("hj-coach"),h.indexOf("Ver análise")),/Plano ajustado/);
  const b=app("2026-12-28",{prova:"2027-04-24"}).ate("2027-01-10").ir("2027-02-17"), p=b.tela();
  assert.match(p,/tópicos não cabem/); assert.doesNotMatch(p,/segue no caminho/);
  b.run('planoSaida("depois")'); assert.doesNotMatch(b.tela(),/segue no caminho/,"com tópico de fora, isso seria mentira");
});
test("dia concluído vira comemoração e manda praticar, sem voltar para a primeira aula",()=>{
  const a=ate(app("2026-12-28"),"conteudo"); assert.match(a.tela(),/<b>0<\/b> de \d+ tópic/); a.estudar(); const h=a.tela();
  assert.match(h,/hj-fecho[^>]*role="status"/); assert.match(h,/Dia concluído/); assert.match(h,/confiança média 4 de 5/);
  assert.match(h,/class="q-btn" data-action="hojePraticar"/); assert.doesNotMatch(h,/Começar rotina/);
});
test("descanso não cobra nada e oferece adiantar; Retorno Técnico lista os de menor nota",()=>{
  const d=ate(app("2026-12-28"),"descanso"); d.run('temConteudo=()=>true'); const h=d.tela();
  assert.match(h,/Nada obrigatório/); assert.match(h,/Se quiser adiantar/); assert.match(h,/data-page="exercicios"/); assert.equal(botoes(h),0);
  const r=ate(app("2026-12-28"),"rt").tela(); assert.match(r,/Comece por estes/); assert.ok((r.match(/aria-label="Confiança/g)||[]).length<=5);
});
test("próximos dias mostra quatro, com o descanso à vista",()=>{
  const a=ate(app("2026-12-28"),"conteudo"), l=a.run("_hojeProximos(4)"); assert.equal(l.length,4); assert.equal(l[0].nome,"Amanhã");
  assert.ok(a.run("_hojeProximos(8)").some(x=>x.livre));
});
