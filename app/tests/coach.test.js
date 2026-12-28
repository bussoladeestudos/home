/* Análise do Coach (27/12/2026). Roda o app inteiro (motor e telas) com um DOM
   de mentira e lê o que a página escreve para cada aluno.

   O defeito que originou isto: o Coach dizia que uma matéria estava "31% abaixo
   da média" só porque o plano ainda não tinha chegado nela, enquanto o Dashboard
   dizia "No ritmo do plano" para a mesma matéria. E mandava o mesmo engano à IA.

   Rodar: node --test tests/coach.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const raiz=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(raiz,f),"utf8").replace(/\r\n/g,"\n");
const ui=read("js/ui.js"),css=read("css/app.css"),index=read("index.html");
const motor=new vm.Script(read("js/engine.js")),telas=new vm.Script(ui);
global.window={}; require(path.join(raiz,"editais.js")); require(path.join(raiz,"conteudo","questoes-cpa.js"));
const EDITAIS=global.window.EDITAIS_DATA,QUESTOES=global.window.QUESTOES_DATA;
const PROD="Produtos do Mercado Financeiro",REL="Relacionamento com o Cliente";

function no(){ const f=function(){}; const p=new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>"":k===Symbol.iterator?function*(){}:k==="length"?0:k in t&&typeof k==="string"&&!["name","apply","call","bind"].includes(k)?t[k]:p,set:(t,k,v)=>{t[k]=v;return true;},apply:()=>p}); return p; }
function app(hoje,extra){
  const tela={innerHTML:""},rel={h:hoje};
  const Relogio=class extends Date{ constructor(...a){ if(a.length) super(...a); else super(rel.h+"T12:00:00"); } };
  const doc={getElementById:id=>id==="coachPageConteudo"?tela:null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},body:no(),documentElement:no(),createElement:()=>no()};
  const c=vm.createContext({Date:Relogio,console,EDITAIS,QUESTOES,CURSOS:{},CONTEUDO:{},document:doc,navigator:{},location:{protocol:"file:"},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},
    setTimeout(){},setInterval(){},clearTimeout(){},clearInterval(){},requestAnimationFrame(){},addEventListener(){},matchMedia:()=>({matches:false,addEventListener(){}}),save(){c.salvou=(c.salvou||0)+1;}});
  c.window=c; c.STATE=Object.assign({plano:"vivo",nome:"Marina Souza",prefeitura:"cpaAnbima",ordemPlano:"recomendada",inicio:hoje,prova:null,horasDia:1,diasLivres:[0],dias:{},agenda:{},extrasPorDia:{},questoes:{},exDias:{}},extra||{});
  motor.runInContext(c); telas.runInContext(c);
  const run=s=>vm.runInContext(s,c);
  const a={c,S:c.STATE,run,
    /* Estuda n dias do plano, com a nota dada em cada tópico. */
    estudar(n,nota){ for(let i=0;i<n;i++){ run("garantirPlanoVivo()"); const k=rel.h,tops=run(`getTopicosDiaBase("${k}")`)||[];
        if(run(`tipoDoDia("${k}")`)!=="descanso"&&tops.length){ run(`congelarTopicosDia("${k}")`); const d=c.STATE.dias[k]||(c.STATE.dias[k]={}); d.estrelasList={}; d.percepcoes={};
          tops.forEach((t,j)=>{ d.estrelasList[j]=nota||4; d.percepcoes[j]=nota<=2?"baixa":"media"; }); d.estrelas=nota||4; d.percepcao=nota<=2?"baixa":"media"; }
        const x=new Date(k+"T12:00:00"); x.setDate(x.getDate()+1); rel.h=`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; }
      run("garantirPlanoVivo()"); return a; },
    /* Responde 4 questões de cada tópico estudado; acerta quantas o teste mandar. */
    responder(certas){ run("_confTopicosEstudados()").forEach(t=>run(`getQuestoes("cpaAnbima",${JSON.stringify(t.mat)},${JSON.stringify(t.top)})`).slice(0,4)
        .forEach((q,j)=>{ const ok=j<certas(t); run(`registrarResposta(${JSON.stringify(q.id)},"a",${ok},"${rel.h}")`); })); return a; },
    pagina(){ tela.innerHTML=""; run("renderCoachPage()"); return tela.innerHTML; },
    diag:()=>run("montarCoachDiagnostico(0,calcConfiancaMedia()||0,calcRitmo(),null,0)"), get hoje(){return rel.h;}, ir(k){rel.h=k;return a;}};
  return a;
}
const texto=h=>h.replace(/<[^>]+>/g," ").replace(/\s+/g," ");
const passos=h=>[...h.matchAll(/<h3[^>]*>([^<]*)<|class="hj-p-tit[^"]*"[^>]*>([^<]*)</g)].map(m=>m[1]||m[2]);
const comFolga=()=>app("2026-09-01",{prova:"2027-06-15",horasDia:2});

test("a página não usa travessão, emoji nem plural entre parênteses, em nenhuma situação",()=>{
  const casos=[app("2026-09-01",{prova:"2027-06-15"}),comFolga().estudar(20,4),comFolga().estudar(20,2),comFolga().estudar(20,4).responder(()=>1),
    comFolga().estudar(30,4).responder(()=>4),app("2026-09-01",{prova:"2026-10-05"}).estudar(8,4),app("2026-09-01").estudar(8,4)];
  casos.forEach((a,i)=>{ const h=a.pagina(); assert.ok(texto(h).length>100,"caso "+i+" veio vazio");
    assert.doesNotMatch(h,/[—–]|\p{Extended_Pictographic}|\((?:s|ões|es)\)|undefined|NaN|null/u,"caso "+i); });
});
test("matéria que o plano ainda não abriu não é problema, nem na tela nem no que vai para a IA",()=>{
  const a=comFolga().estudar(16,4).responder(()=>4),st=a.run("calcMateriasStats()"),media=a.run("calcCobertura().pct");
  assert.ok(st.some(m=>media-m.prog>12),"o caso só vale se houver matéria bem abaixo da média do edital");
  assert.equal(a.diag().materiasAtrasadas.length,0); assert.equal(a.diag().materiasFracas.length,0);
  assert.doesNotMatch(texto(a.pagina()),/abaixo da média|reequilibrar|atrasad[ao] em/);
});
test("o que está fraco nas questões chega à tela com o motivo, e à IA com o acerto",()=>{
  const a=comFolga().estudar(16,4).responder(()=>1),h=a.pagina(),d=a.diag();
  assert.match(texto(h),/Você acertou 1 de 4 questões/); assert.match(h,/data-action="treinarErradas"/); assert.match(h,/data-action="coErradas"/);
  assert.equal(d.acertoQuestoesPct,25); assert.equal(d.metaDeAcertoPct,70); assert.ok(d.materiasFracas.length&&d.materiasFracas[0].acertoPct===25); assert.ok(d.topicosParaReforcar.length);
  assert.ok(JSON.stringify(d).length<4000,"o worker corta o diagnóstico em 4000 caracteres");
});
test("poucas questões: pede para responder e não inventa ponto forte",()=>{
  const t=texto(comFolga().estudar(16,4).pagina());
  assert.match(t,/Você ainda não respondeu questões/); assert.match(t,/Responda questões do que já estudou/); assert.doesNotMatch(t,/ponto forte/);
});
test("no máximo três ações, e o prazo vem antes de tudo",()=>{
  const a=app("2026-09-01",{prova:"2026-10-05"}).estudar(8,4),l=a.run("_coPrioridades(resumoDoPlano(),_coFracos(),_coResumo(resumoDoPlano(),calcCobertura(),70))");
  assert.ok(l.length>=2&&l.length<=3); assert.equal(l[0].tit,"Resolva o prazo"); assert.match(texto(a.pagina()),/O que fica de fora hoje/);
});
test("antecipar a prova só para quem já andou e acerta bem",()=>{
  const re=/Dá para fazer a prova antes/;
  assert.doesNotMatch(app("2026-09-01",{prova:"2027-06-15"}).pagina(),re,"primeiro dia");
  assert.doesNotMatch(comFolga().estudar(30,4).pagina(),re,"sem questão respondida");
  assert.doesNotMatch(comFolga().estudar(30,4).responder(()=>1).pagina(),re,"acerto baixo");
  assert.match(comFolga().estudar(30,4).responder(()=>4).pagina(),re);
});
test("sem tópico estudado explica o método, e no dia da prova não dá tarefa",()=>{
  const n=texto(app("2026-09-01",{prova:"2027-06-15"}).pagina()); assert.match(n,/Ainda não tenho o que analisar/); assert.match(n,/Como o seu plano funciona/); assert.doesNotMatch(n,/Onde reforçar/);
  const a=comFolga().estudar(10,4); a.S.prova=a.hoje; const p=a.pagina(); assert.match(p,/Hoje é o dia da prova/); assert.doesNotMatch(p,/cont-btn|Dica de estudo|O que fazer agora/);
});
test("texto da IA só vale no dia, entra escapado, sem travessão e identificado",()=>{
  const a=comFolga().estudar(16,4); a.S.coachIA={texto:"Marina, vai bem — <img src=x onerror=1>\n\nSiga.",data:a.hoje};
  const h=a.pagina(); assert.match(h,/vai bem, &lt;img/); assert.ok(!h.includes("<img")); assert.match(h,/Escrito por IA/);
  a.S.coachIA.data="2026-01-01"; assert.doesNotMatch(a.pagina(),/Escrito por IA|vai bem/);
});
test("nome do aluno entra escapado",()=>{ assert.ok(!app("2026-09-01",{nome:"<b>X"}).pagina().includes("<b>X")); });
test("a página antiga saiu inteira, e a nova tem o próprio lugar no index",()=>{
  for(const f of ["buildCoachHtml","getMarcosHtml","getAvisoCoberturaHtml","getSugestaoAntecipacaoHtml","getCoachIAHtml"]) assert.ok(!ui.includes(f),f);
  assert.doesNotMatch(css,/\.coach-(block|text|badge|label)/); assert.match(index,/id="coachPageConteudo"/);
});
