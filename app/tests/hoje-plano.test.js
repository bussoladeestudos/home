/* O que o aluno VÊ quando o plano se ajusta (27/12/2026): a linha calma na tela
   Hoje, as saídas quando não cabe, a prova vencida e os cartões do cronograma.
   Motor e telas de verdade no mesmo contexto.

   Rodar: node --test tests/hoje-plano.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const raiz=path.join(__dirname,".."), read=f=>fs.readFileSync(path.join(raiz,f),"utf8").replace(/\r\n/g,"\n");
const ui=read("js/ui.js"), motor=read("js/engine.js"); global.window={}; require(path.join(raiz,"editais.js"));
const fonte=n=>{ const m=ui.match(new RegExp("^function "+n+"\\(.*\\}\\n","m"))||ui.match(new RegExp("^function "+n+"\\([\\s\\S]*?\\n\\}\\n","m")); assert.ok(m,n+" não encontrada"); return m[0]; };
const TIPOS=(ui.match(/^const _HJ_TIPOS=\{[\s\S]*?\n\};\n/m)||[""])[0]+(ui.match(/^const _HJ_BUSSOLA=.*\n/m)||[""])[0];
const FN=["fmtHoras","_confTopicosEstudados","calcConfiancaMedia","calcCobertura","calcDiasRestantes","_planoPergunta","_semAjuste","_hjCoach","_hjPassos","_provaHtml","renderHoje","_hojeProximos","renderTopicosHoje","_hojeRecem","isHojeDia1","_proxConteudoDoPlano","revisoesPendentes","buildBlocosRevisao","_avisoPlanoHtml","planoSaida","_hojeCicloEncerradoHtml","cicloResultado","_aceitarPrazo","_rotuloHoras","_dm","calcStreak","calcRitmo","calcProgresso","_diaCobrado","_cronCartao","_cronEstado","renderDiaNormal","linhaTopico","nivelToStars","starToNivel","_faltouHaPouco"];
function app(hoje,extra){
  const tela={innerHTML:""}, rel={h:hoje}, D=class extends Date{ constructor(...a){ super(...(a.length?a:[rel.h+"T12:00:00"])); } };
  const c=vm.createContext({Date:D,console,EDITAIS:global.window.EDITAIS_DATA,QUESTOES:{},CONTEUDO:{},_HJ_VISTO:"<svg></svg>",TXT_ALERTA_CONF:"",esc:String,save(){},renderTudo(){},document:{getElementById:()=>tela},showToast(){},_btnConteudo:()=>"<button>Ler</button>",_btnAula:()=>"",sinalTopico:()=>({alerta:false}),
    STATE:Object.assign({plano:"vivo",prefeitura:"cpaAnbima",ordemPlano:"recomendada",inicio:hoje,prova:"2027-06-19",horasDia:1,diasLivres:[0],dias:{},agenda:{},extrasPorDia:{},questoes:{},exDias:{}},extra||{})});
  vm.runInContext(motor,c); vm.runInContext(ui.match(/^const _CR_NOMES=.*\n/m)[0]+ui.match(/^const _CR_VISTO=.*\n/m)[0]+TIPOS+"let _hojeVistos=null;"+FN.map(fonte).join(""),c);
  const run=s=>vm.runInContext(s,c), a={S:c.STATE,run,ir(k){ rel.h=k; run("garantirPlanoVivo()"); return a; },aviso:()=>run("_avisoPlanoHtml()"),coach(){ return a.tela().match(/class="hj-coach"[\s\S]*?<p>([\s\S]*?)<\/p>/)[1]; },tela(){ run("renderHoje()"); return tela.innerHTML; },
    estudar(){ const k=rel.h,t=run(`tipoDoDia("${k}")`); if(t==="conteudo"){ const T=run(`getTopicosDiaBase("${k}")`),l={},q={}; T.forEach((_,i)=>{l[i]=4;q[i]="media";}); c.STATE.dias[k]={topicosFix:T,estrelasList:l,percepcoes:q,estrelas:4,percepcao:"media"}; } else if(t==="coach") c.STATE.dias[k]={percepcao:"alta"}; else if(t==="rt") c.STATE.dias[k]={rtFeito:true}; else if(t==="ex") c.STATE.dias[k]={revisaoFeita:true}; run("planoMudou()"); },
    ate(k){ while(rel.h<k){ a.estudar(); const d=new Date(rel.h+"T12:00:00"); d.setDate(d.getDate()+1); a.ir(d.toISOString().slice(0,10)); } return a; }};
  return a.ir(hoje);
}
test("faltou: o Coach conta a consequência com calma, sem pergunta e sem cobrança",()=>{
  const a=app("2026-12-28").ate("2027-01-06"); assert.equal(a.aviso(),"");
  const dia=["12","13","14","15"].find(d=>a.ir("2027-01-"+d).run("tipoDoDia(fmt(new Date()))")==="conteudo"&&a.run("(STATE.avisoPlano||{}).k===fmt(new Date())"));
  assert.ok(dia,"faltou um dia de conteúdo depois da falta"); assert.equal(a.aviso(),""); const c=a.coach();
  assert.match(c,/já voltou para o plano/); assert.match(c,/\d+ dias antes da prova/); assert.doesNotMatch(c,/atras|perdid[oa]s? |falt(ou|a)|culpa/i);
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
test("nenhum texto novo usa travessão",()=>{ [TIPOS,...["_avisoPlanoHtml","_hjCoach","_hjPassos","planoSaida","_hojeCicloEncerradoHtml","renderHoje","_hojeProximos","renderPlanoSetup","renderRotinaSetup"].map(fonte)].forEach(t=>assert.doesNotMatch(t.replace(/\/\*[\s\S]*?\*\//g,""),/—/)); });

/* A tela Hoje que orienta (27/12/2026), aprovada em imagem pelo dono. Ele
   recusou o bloco verde largo, os textos que se contradiziam e o "Coach" solto
   no meio da frase. */
const ate=(a,t)=>{ let n=0; while(a.run(`tipoDoDia(fmt(new Date()))`)!==t){ a.estudar(); const d=a.run('(()=>{const d=new Date();d.setDate(d.getDate()+1);return fmt(d)})()'); a.ir(d); assert.ok(++n<200,"nunca chegou em "+t); } return a; };
const vez=h=>(h.match(/hj-item[^"]* prox[^"]*"[\s\S]*?hj-item-tit">([^<]*)</)||[])[1], conta=(h,x)=>h.split(x).length-1;
test("todo dia tem título que orienta, o Coach identificado e o caminho em passos, sem o bloco verde",()=>{
  for(const [t,frase] of [["conteudo",/Hoje são \d tópicos|Hoje é 1 tópico/],["rt",/dia de rever/],["ex",/dia de revisão/],["descanso",/Hoje é descanso/],["mini",/dia de simulado/],["treino",/Hoje é treino/],["rg",/ensaio da prova/],["prova",/Chegou o dia/]]){
    const h=ate(app("2026-12-28",{nome:"Ana Souza"}),t).tela(), h1=h.match(/<h1>[\s\S]*?<\/h1>/)[0].replace(/<[^>]*>/g,"");
    assert.match(h1,/^Bo[am] (dia|tarde|noite), Ana\. /,t); assert.match(h1,frase,t);
    assert.equal(conta(h,'class="qh'),0,t+": o bloco verde largo não volta"); assert.equal(conta(h,'class="hj-coach"'),1,t); assert.match(h,/Coach <small>assistente da Bússola<\/small>/,t);
    assert.ok(conta(h,"hj-item ")+conta(h,'hj-item"')>=(t==="descanso"?0:2),t+": faltou o caminho"); assert.ok(conta(h," prox")<=1,t);
    assert.doesNotMatch(h,/hj-agora|hj-depois|undefined|null|NaN|[→✦—]/,t);
  }
});
test("sem nome no cadastro, a saudação não chama ninguém de você",()=>{ assert.match(ate(app("2026-12-28"),"conteudo").tela(),/<h1><span>Boa tarde\. /); });
test("Dia 1: depois das estrelas o Coach não pede de novo o que já foi feito",()=>{
  const a=app("2026-12-28",{nome:"Ana"}); a.run("temConteudo=()=>true"); assert.equal(vez(a.tela()),"Leia a análise do edital"); assert.match(a.coach(),/veja o que a banca/); assert.equal(conta(a.tela(),"feito"),0);
  a.S.dias["2026-12-28"]={percepcao:"alta",estrelas:5}; let h=a.tela();
  assert.equal(vez(h),"Estude o primeiro tópico"); assert.equal(conta(h,"hj-item feito"),2); assert.match(h,/data-action="abrirConteudo"[^>]*>Começar a aula/); assert.doesNotMatch(a.coach(),/análise do edital|plano ficou claro|banca/);
  a.S.dias["2026-12-28"]={percepcao:"baixa",estrelas:2}; assert.match(a.coach(),/ainda não ficou claro/);
});
test("no dia da prova ninguém fala em ajustar o plano nem mostra número ou agenda",()=>{
  const h=ate(app("2026-12-28"),"prova").tela();
  assert.match(h,/Boa prova/); assert.doesNotMatch(h,/ajust|Próximos dias|hj-prova|voltou para o plano/i);
});
test("com tópico que não cabe, o Coach nunca diz que está em dia",()=>{
  const b=ate(app("2026-12-28",{prova:"2027-04-24"}).ate("2027-01-10").ir("2027-02-17"),"conteudo");
  assert.match(b.tela(),/tópicos não cabem/); assert.match(b.coach(),/ficam de fora até a prova/);
  b.run('planoSaida("depois")'); assert.doesNotMatch(b.tela(),/não cabem/); assert.match(b.coach(),/prazo está curto/); assert.doesNotMatch(b.coach(),/em dia/);
});
test("dia concluído comemora, diz o que vem amanhã e oferece praticar",()=>{
  const a=ate(app("2026-12-28",{nome:"Ana"}),"conteudo"); assert.doesNotMatch(a.tela(),/hj-fecho|hojePraticar/); a.estudar(); const h=a.tela();
  assert.match(h,/hj-fecho[^>]*role="status"/); assert.match(h,/Dia concluído, Ana\./); assert.match(a.coach(),/confiança média 4 de 5\. Amanhã/); assert.match(h,/data-action="hojePraticar"/); assert.equal(vez(h),undefined);
});
test("descanso não cobra nada e oferece adiantar; Retorno Técnico lista os de menor nota",()=>{
  const d=ate(app("2026-12-28"),"descanso"); d.run('temConteudo=()=>true'); const h=d.tela();
  assert.match(h,/não tem tarefa/); assert.match(h,/Se quiser adiantar/); assert.match(h,/data-page="exercicios"/); assert.equal(vez(h),undefined);
  const r=ate(app("2026-12-28"),"rt").tela(), n=conta(r,'aria-label="Confiança'); assert.ok(n>0&&n<=5,"lista de "+n);
});
test("próximos dias mostra quatro, com o descanso à vista",()=>{
  const a=ate(app("2026-12-28"),"conteudo"), l=a.run("_hojeProximos(4)"); assert.equal(l.length,4); assert.equal(l[0].nome,"Amanhã");
  assert.ok(a.run("_hojeProximos(8)").some(x=>x.livre));
});
