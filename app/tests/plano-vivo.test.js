/* Cronograma vivo (27/12/2026). Roda o motor de verdade com o relógio andando:
   cada teste é um aluno que estuda, falta, adianta e muda de rotina.

   Rodar: node --test tests/plano-vivo.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const raiz=path.join(__dirname,"..");
const motor=fs.readFileSync(path.join(raiz,"js/engine.js"),"utf8");
global.window={}; require(path.join(raiz,"editais.js")); const EDITAIS=global.window.EDITAIS_DATA;
const roteiro=new vm.Script(motor);
const D=s=>{const p=s.split("-");return new Date(+p[0],+p[1]-1,+p[2]);},F=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const mais=(k,n)=>{const d=D(k);d.setDate(d.getDate()+n);return F(d);},dif=(a,b)=>Math.round((D(b)-D(a))/864e5);

function aluno(hoje,extra){
  const rel={h:hoje};
  const Relogio=class extends Date{ constructor(...a){ if(a.length) super(...a); else super(rel.h+"T12:00:00"); } };
  const c=vm.createContext({Date:Relogio,console,EDITAIS,QUESTOES:{},CURSOS:{},CONTEUDO:{}});
  c.STATE=Object.assign({plano:"vivo",prefeitura:"cpaAnbima",ordemPlano:"recomendada",inicio:hoje,prova:null,horasDia:1,diasLivres:[0],dias:{},agenda:{},extrasPorDia:{},questoes:{},exDias:{}},extra||{});
  roteiro.runInContext(c);
  const run=s=>vm.runInContext(s,c), S=c.STATE;
  const a={c,S,run,get hoje(){return rel.h;},
    ir(k){ rel.h=k; run("garantirPlanoVivo()"); return a; },
    tipo:k=>run(`tipoDoDia("${k||rel.h}")`), tops:k=>run(`getTopicosDiaBase("${k||rel.h}")`),
    nota(k,i,n){ const d=S.dias[k]||(S.dias[k]={}); run(`congelarTopicosDia("${k}")`);
      d.estrelasList=Object.assign({},d.estrelasList,{[i]:n}); d.percepcoes=Object.assign({},d.percepcoes,{[i]:n<=2?"baixa":n<=4?"media":"alta"});
      const ag=run(`aggregateEstrelas(STATE.dias["${k}"].estrelasList,getTopicosDiaBase("${k}").length)`);
      if(ag){ d.estrelas=ag; d.percepcao=ag<=2?"baixa":ag<=4?"media":"alta"; } else { delete d.estrelas; delete d.percepcao; }
      run("planoMudou()"); },
    adiantar(n){ const t=run("filaDeTopicos(getTopicosDiaBase(fmt(new Date())))")[0]; if(!t) return null;
      const r=run(`prepararRegistro(${JSON.stringify(t.mat)},${JSON.stringify(t.top)})`); a.nota(r.key,r.ti,n||4); return Object.assign({t},r); },
    estudar(n){ const k=rel.h,t=a.tipo(),d=()=>S.dias[k]||(S.dias[k]={});
      if(t==="coach"){ d().percepcao="alta"; d().estrelas=5; }
      else if(t==="conteudo") a.tops().forEach((_,i)=>a.nota(k,i,n||4));
      else if(t==="rt") d().rtFeito=true;
      else if(t==="ex"){ d().revisaoFeita=true; run("getTopicosFracos(parseDate(fmt(new Date())),fmt(new Date()))").forEach(f=>{ (S.dias[f.key]||(S.dias[f.key]={})).exRevisao=true; }); }
      else if(t==="mini"){ d().simuladoFeito=true; d().simuladoScore=70; }
      else if(t==="rg") d().revisaoGeralFeita=true;
      else if(t==="treino") d().treinoFeito=true;
      run("planoMudou()"); return a; },
    ate(k,f){ while(rel.h<k){ (f||(()=>a.estudar()))(a); a.ir(mais(rel.h,1)); } return a; },
    plano:()=>run("resumoDoPlano()")};
  a.ir(hoje); return a;
}
const TOTAL=Object.values(EDITAIS.cpaAnbima.topicos).reduce((n,l)=>n+l.length,0);

test("30 minutos por tópico, com leitura e exercícios: 30 min dá 1, 1h dá 2, 1h30 dá 3",()=>{
  [[.5,1],[1,2],[1.5,3],[2,4],[6,12]].forEach(([h,n])=>{ const a=aluno("2026-12-28",{horasDia:h}); assert.equal(a.tops("2026-12-29").length,n,h+"h"); });
});
test("o plano começa no dia de início, com as orientações, e nunca antes de hoje",()=>{
  const a=aluno("2026-12-28"); assert.equal(a.tipo(),"coach"); assert.equal(a.tipo("2026-12-29"),"conteudo"); assert.equal(a.tipo("2026-12-27"),"antes");
  assert.equal(a.run('primeiroDiaDeEstudo("2026-12-27",[0])'),"2026-12-28");
  const s=a.run('simularPlano({novo:true,prefeitura:"cpaAnbima",diasLivres:[1,2],horasDia:1})'); assert.equal(s.inicio,"2026-12-30");
});
test("fazer o Dia 1 antes da data faz o plano começar hoje, e amanhã já tem conteúdo",()=>{
  const a=aluno("2026-12-27",{inicio:"2026-12-28"}); assert.equal(a.tipo("2026-12-28"),"coach"); a.run("comecarHoje()"); a.S.dias["2026-12-27"]={percepcao:"alta",estrelas:5};
  assert.equal(a.S.inicio,"2026-12-27"); a.ir("2026-12-28"); assert.equal(a.tipo(),"conteudo"); assert.equal(a.tops().length,2);
});
test("todo o edital entra no plano, uma vez só",()=>{
  const a=aluno("2026-12-28"),v=[]; for(let i=0;i<200;i++) a.tops(mais("2026-12-28",i)).forEach(t=>v.push(t.mat+t.top));
  assert.equal(v.length,TOTAL); assert.equal(new Set(v).size,TOTAL);
});
test("faltou: os tópicos voltam para a fila e ninguém fica devendo",()=>{
  const a=aluno("2026-12-28",{prova:"2027-06-19"}); a.ate("2027-01-12"); const lista=JSON.stringify(a.tops()),antes=a.plano();
  a.ir("2027-01-16");                                   // abriu dia 12, não estudou, sumiu 13, 14 e 15
  assert.equal(a.tipo("2027-01-13"),"falta"); assert.equal(a.tops("2027-01-12").length,0);
  assert.equal(JSON.stringify(a.tops()),lista,"hoje traz exatamente o que ficou para trás");
  assert.ok(a.plano().fim>antes.fim); assert.equal(a.plano().estudados,antes.estudados); assert.equal(a.S.avisoPlano.tipo,"ajuste"); assert.equal(a.S.avisoPlano.n,3);
});
test("abrir o app no dia seguinte sem ter faltado não gera aviso",()=>{ const a=aluno("2026-12-28"); a.ate("2027-01-09"); assert.equal(a.S.avisoPlano,undefined); });
test("dia feito pela metade: fica o que foi estudado, o resto segue",()=>{
  const a=aluno("2026-12-28"); a.ate("2026-12-29"); const [x,y]=a.tops(); a.nota("2026-12-29",0,5); a.ir("2026-12-30");
  assert.deepEqual([...a.tops("2026-12-29").map(t=>t.top)],[x.top]); assert.equal(a.S.dias["2026-12-29"].percepcao,"alta","o dia conta como estudado");
  assert.equal(a.tops()[0].top,y.top); assert.equal(a.S.agenda["2026-12-29"].seg,1);
});
test("a lista de hoje não troca enquanto o aluno estuda",()=>{
  const a=aluno("2026-12-28",{horasDia:2}); a.ate("2026-12-29"); const l=JSON.stringify(a.tops()); a.nota("2026-12-29",2,4); a.run("abrirDia()"); assert.equal(JSON.stringify(a.tops()),l);
});
test("adiantou: a nota entra em hoje, o plano encurta e avisa no dia seguinte",()=>{
  const a=aluno("2026-12-28",{prova:"2027-06-19"}); a.ate("2026-12-31"); const antes=a.plano(); a.estudar();
  for(let i=0;i<4;i++){ const r=a.adiantar(5); assert.equal(r.key,"2026-12-31"); }
  assert.equal(a.tops().length,6); assert.ok(a.plano().antes>antes.antes); assert.ok(a.S.dias["2026-12-31"].percepcao);
  a.ir("2027-01-01"); assert.equal(a.S.avisoPlano.tipo,"adiantou"); assert.equal(a.S.avisoPlano.n,4); assert.equal(Object.keys(a.S.dias).filter(k=>k>a.hoje).length,0,"nada gravado no futuro");
});
test("abrir a aula antes da hora não adianta o tópico, só chega marcado como lido",()=>{
  const a=aluno("2026-12-28"); a.ate("2026-12-29"); const t=a.tops("2026-12-30")[1];
  a.run(`registrarLeituraTopico(${JSON.stringify(t.mat)},${JSON.stringify(t.top)})`); assert.equal(a.S.dias["2026-12-30"],undefined);
  a.estudar(); a.ir("2026-12-30"); assert.equal(a.tops()[1].top,t.top); assert.equal(a.S.dias["2026-12-30"].lidosList[1],true);
});
test("leu e respondeu, mas esqueceu a nota: não estuda de novo",()=>{
  const a=aluno("2026-12-28"); a.ate("2026-12-29"); const n=a.tops().map(t=>t.top); a.S.dias["2026-12-29"]={lido:true,exercicios:true}; a.run('congelarTopicosDia("2026-12-29")'); a.ir("2026-12-30");
  assert.deepEqual(a.tops("2026-12-29").map(t=>t.top),n); assert.ok(!a.tops().some(t=>n.includes(t.top)));
});
test("quem some volta de onde parou no ciclo, e a revisão ignorada volta uma vez só",()=>{
  const a=aluno("2026-12-28"); while(a.tipo()!=="rt"){ a.estudar(3); a.ir(mais(a.hoje,1)); }
  a.ir(mais(a.hoje,20)); if(a.tipo()==="descanso") a.ir(mais(a.hoje,1)); assert.equal(a.tipo(),"rt");
  a.ir(mais(a.hoje,1)); if(a.tipo()==="descanso") a.ir(mais(a.hoje,1)); assert.equal(a.tipo(),"ex");
});
test("prova em dia de semana qualquer: Revisão Geral nunca cai em descanso, mini simulado nunca fica a menos de 14 dias",()=>{
  for(let m=0;m<127;m+=3){ const liv=[0,1,2,3,4,5,6].filter(i=>m>>i&1); if(liv.length>4) continue;
    for(let j=30;j<37;j++){ const prova=mais("2026-12-28",j*2),a=aluno("2026-12-28",{diasLivres:liv,prova,horasDia:2});
      for(let k="2026-12-28";k<prova;k=mais(k,1)){ const t=a.tipo(k); if(t==="rg") assert.ok(!liv.includes(D(k).getDay())); if(t==="mini") assert.ok(dif(k,prova)>=14); }
      assert.ok(a.plano().rg); assert.equal(a.tipo(prova),"prova"); } }
});
test("depois do edital fechado não aparece conteúdo repetido",()=>{
  const a=aluno("2026-12-28",{horasDia:3,prova:"2027-04-24"}); a.ate("2027-04-24"); assert.equal(a.plano().estudados,TOTAL);
  const v=[]; Object.keys(a.S.dias).forEach(k=>a.tops(k).forEach(t=>v.push(t.mat+t.top))); assert.equal(new Set(v).size,v.length); assert.equal(v.length,TOTAL);
  assert.ok(Object.values(a.S.agenda).some(e=>e.t==="reforco")); assert.ok(Object.values(a.S.agenda).some(e=>e.t==="rg")); assert.ok(Object.values(a.S.agenda).some(e=>e.t==="treino"));
});
test("Revisão Geral perdida volta no dia seguinte",()=>{
  const a=aluno("2026-12-28",{horasDia:3,prova:"2027-04-24"}); const rg=a.plano().rg; a.ate(rg); assert.equal(a.tipo(),"rg"); a.ir(mais(rg,2)); assert.equal(a.tipo(),"rg"); a.estudar(); a.ir(mais(a.hoje,1)); assert.equal(a.tipo(),"treino");
});
test("prova vencida tem estado próprio, e o dia parado depois dela não vira falta",()=>{
  const a=aluno("2026-12-28",{prova:"2027-02-06"}); a.ate("2027-02-06"); a.ir("2027-02-20"); assert.equal(a.tipo(),"fora"); assert.equal(a.tops().length,0);
  a.run("comecarNovoCiclo()"); a.S.prova="2027-08-07"; a.run("replanejar()"); assert.equal(a.tipo("2027-02-15"),"descanso"); assert.equal(a.tipo(),"conteudo"); assert.ok(!a.run(`_diaPrevisto("2027-02-15")`));
});
test("sem data marcada, a prova prevista anda com o plano e sempre cabe",()=>{
  const a=aluno("2026-12-28",{provaAuto:true}); const p0=a.S.prova; assert.ok(p0>a.plano().fim); a.ate("2027-01-12"); a.ir("2027-02-02"); assert.ok(a.S.prova>p0); assert.equal(a.plano().faltam,0); assert.ok(a.plano().rg>a.plano().fim);
});
test("prazo curto: diz quantos ficam de fora, quantas horas resolvem e para quando mudar a prova",()=>{
  const a=aluno("2026-12-27"),s=a.run('simularPlano({novo:true,prefeitura:"cproRAnbima",diasLivres:[0],horasDia:1,prova:"2027-03-20"})');
  assert.equal(s.total,125); assert.equal(s.faltam,37); assert.equal(s.cabem,88); assert.equal(s.horasQueCobrem,1.5); assert.equal(s.previsao,"2027-04-21");
  assert.equal(a.run(`simularPlano({novo:true,prefeitura:"cproRAnbima",diasLivres:[0],horasDia:1.5,prova:"2027-03-20"})`).faltam,0);
  assert.equal(a.run(`simularPlano({novo:true,prefeitura:"cproRAnbima",diasLivres:[0],horasDia:1,prova:"2027-04-21"})`).faltam,0);
  assert.equal(a.S.prefeitura,"cpaAnbima","simular não grava nada");
});
test("manter o prazo curto deixa por último as matérias em que o aluno mais acerta",()=>{
  const a=aluno("2026-12-28"),m=a.run("getMaterias()")[0].nome; a.S.deixarPorUltimo=[m]; const f=a.run("filaDeTopicos()"); assert.equal(f.length,TOTAL); assert.equal(f[f.length-1].mat,m); assert.notEqual(f[0].mat,m); 
});
test("mudar a rotina vale de hoje em diante e não cria falta no passado",()=>{
  const a=aluno("2026-12-28"); a.ate("2027-01-11"); a.S.horasDia=2; a.S.diasLivres=[]; a.run("replanejar()"); assert.equal(a.tipo("2027-01-10"),"descanso"); assert.ok(!a.run('_diaPrevisto("2027-01-10")')); if(a.tipo()==="conteudo") assert.equal(a.tops().length,4);
  const b=aluno("2026-12-28"); b.ate("2026-12-29"); b.nota("2026-12-29",0,5); b.S.horasDia=3; b.run("replanejar()"); assert.equal(b.tops().length,2,"dia começado não é refeito"); assert.equal(b.tops("2026-12-30").length,6);
});
test("revisão e mini simulado feitos antes da hora não voltam no plano",()=>{
  const a=aluno("2026-12-28",{diasLivres:[]}); while(a.tipo()!=="rt"){ a.estudar(4); a.ir(mais(a.hoje,1)); }
  const c=a.run("ciclosDoPlano()")[0]; assert.equal(c.num,1); assert.ok(c.key>a.hoje); assert.ok(c.topicos.every(t=>t.perc));
  c.topicos.forEach(t=>a.S.dias[t.key].exRevisao=true); a.S.dias[a.hoje]={rtFeito:true,revisaoFeita:true,revisaoNum:1}; a.ir(mais(a.hoje,1)); assert.equal(a.tipo(),"conteudo");
  assert.equal(a.run("ciclosDoPlano()")[0].num,1); assert.equal(a.run("ciclosDoPlano()")[0].rid,"c1");
});
test("cada revisão cobre os tópicos do próprio ciclo, e a numeração não pula",()=>{
  const a=aluno("2026-12-28",{prova:"2027-06-19"}); a.ate("2027-02-15",a=>{ if(D(a.hoje).getDate()%9) a.estudar(); });
  const l=a.run("ciclosDoPlano()"); l.forEach((c,i)=>assert.equal(c.num,i+1)); const v=l.flatMap(c=>c.topicos.map(t=>t.top+t.mat)); assert.equal(new Set(v).size,v.length);
  a.run("minisDoPlano()").forEach(m=>assert.deepEqual([...m.revNums],[3*m.num-2,3*m.num-1,3*m.num]));
});

/* ── Quem já usava o app ── */
function antigo(hoje,extra,estuda){
  const inicio=(extra||{}).inicio||"2026-11-02";
  const a=aluno(inicio,Object.assign({plano:"",agenda:undefined,inicio,prova:"2027-03-01",horasDia:2,topicosCongelados:1},extra||{}));
  a.S.plano=""; delete a.S.agenda; delete a.S.avisoPlano; a.S.dias={}; a.S.prova=(extra||{}).prova||"2027-03-01";
  const feitos=[];
  for(let k=inicio;k<hoje;k=mais(k,1)){ const p=a.run(`getCicloPos("${k}")`),t=a.run(`getTopicosDiaBase("${k}")`); if(!estuda(k)) continue;
    if(k===inicio) a.S.dias[k]={percepcao:"alta",estrelas:5};
    else if(p===5) a.S.dias[k]={rtFeito:true};
    else if(p===6){ a.S.dias[k]={revisaoFeita:true}; }
    else if(t.length){ const l={},q={}; t.forEach((x,i)=>{l[i]=4;q[i]="media";feitos.push(x.mat+x.top);}); a.S.dias[k]={topicosFix:t,estrelasList:l,percepcoes:q,estrelas:4,percepcao:"media"}; } }
  return {a,feitos};
}
test("migração: nada do que foi estudado se perde, e o que ficou para trás volta para a fila",()=>{
  const {a,feitos}=antigo("2026-12-10",{},k=>D(k).getDate()%4!==0), notas=JSON.stringify(Object.entries(a.S.dias).filter(([,d])=>d.percepcoes).map(([k,d])=>[k,d.percepcoes]));
  a.ir("2026-12-10"); assert.equal(a.S.plano,"vivo"); assert.equal(a.plano().estudados,new Set(feitos).size);
  assert.equal(JSON.stringify(Object.entries(a.S.dias).filter(([k,d])=>d.percepcoes&&k<"2026-12-10").map(([k,d])=>[k,d.percepcoes])),notas);
  const v=[]; for(let k="2026-12-10";k<"2027-03-01";k=mais(k,1)) a.tops(k).forEach(t=>v.push(t.mat+t.top)); assert.equal(new Set(v).size,v.length); assert.ok(!v.some(x=>feitos.includes(x)));
  assert.equal(v.length+a.plano().faltam+new Set(feitos).size,TOTAL); assert.equal(a.run("migrarParaVivo()"),false,"roda uma vez só");
});
test("migração: nota de dia futuro vira estudo adiantado em hoje, com a mesma nota",()=>{
  const {a}=antigo("2026-12-10",{},()=>true); const t=a.run('getTopicosDiaBase("2026-12-14")').length?"2026-12-14":"2026-12-15", tp=a.run(`getTopicosDiaBase("${t}")`);
  a.S.dias[t]={topicosFix:tp,estrelasList:{0:5},percepcoes:{0:"alta"}}; a.ir("2026-12-10");
  assert.equal(a.S.dias[t],undefined); const i=a.tops().findIndex(x=>x.top===tp[0].top&&x.mat===tp[0].mat); assert.ok(i>=0); assert.equal(a.S.dias["2026-12-10"].estrelasList[i],5);
});
test("migração: fila de recuperação e dias transferidos do modal antigo saem de cena",()=>{
  const {a,feitos}=antigo("2026-12-10",{},k=>k<"2026-11-20"); a.S.dias["2026-11-20"]={transferido:true}; a.S.recuperacao=[{mat:"x",top:"y",key:"2026-11-20"}]; a.S.recuperacaoData="2026-12-12"; a.S.redistribuindo=true;
  const ex="2026-12-15"; a.S.extrasPorDia={[ex]:[{mat:"x",top:"y",peso:1}]}; a.ir("2026-12-10");
  assert.equal(a.S.recuperacao.length,0); assert.equal(a.S.recuperacaoData,undefined); assert.equal(a.S.redistribuindo,undefined); assert.equal(Object.keys(a.S.extrasPorDia).length,0); assert.equal(a.plano().estudados,feitos.length);
});
test("migração: revisão antiga mantém a chave do resultado, e o ciclo continua de onde estava",()=>{
  const {a}=antigo("2026-12-10",{},()=>true); a.ir("2026-12-10"); const l=a.run("ciclosDoPlano()"); assert.match(l[0].rid,/^2026-11-/); assert.equal(l[0].rid,l[0].key); assert.ok(l.some(c=>c.rid==="c"+c.num)); l.forEach((c,i)=>assert.equal(c.num,i+1));
});
test("migração de quem começou hoje e já deu nota: a lista do dia não muda",()=>{
  const {a}=antigo("2026-12-10",{},()=>true); const k="2026-12-10",t=a.run(`getTopicosDiaBase("${k}")`); if(t.length){ a.S.dias[k]={topicosFix:t,estrelasList:{0:3},percepcoes:{0:"media"}}; a.ir(k); assert.deepEqual(a.tops().map(x=>x.top),t.map(x=>x.top)); assert.equal(a.S.dias[k].estrelasList[0],3); }
});

/* Alunos sorteados: faltam, adiantam, param no meio, somem, mudam rotina e
   prova. As regras têm de valer em todos os dias de todos eles. */
test("alunos sorteados nunca quebram as regras do plano",()=>{
  let s=20261227; const r=()=>(s=(s*1103515245+12345)%2147483648)/2147483648, um=l=>l[Math.floor(r()*l.length)];
  for(let n=0;n<60;n++){
    const liv=[0,1,2,3,4,5,6].filter(()=>r()<.25).slice(0,4), auto=r()<.4, ini="2026-12-28", pref=um(["cpaAnbima","cproRAnbima","gestaoPatrimonio"]);
    const N=Object.values(EDITAIS[pref].topicos).reduce((x,l)=>x+l.length,0), velho=r()<.35;
    let a;
    if(velho){ const p=r(); a=antigo(ini,{inicio:"2026-11-23",prefeitura:pref,diasLivres:liv,horasDia:um([1,2,3]),prova:mais(ini,30+Math.floor(r()*120)),ordemPlano:um(["","recomendada"])},()=>r()<p).a; a.ir(ini); }
    else a=aluno(ini,{prefeitura:pref,diasLivres:liv,horasDia:um([.5,1,1.5,2,3]),prova:auto?null:mais(ini,15+Math.floor(r()*170)),provaAuto:auto});
    const falta=r()*.5;
    for(let g=0;g<90;g++){
      const h=a.hoje, m="aluno "+n+" em "+h, P=a.plano(), t=a.tipo();
      if(!a.S.provaAuto&&h>=a.S.prova) break;
      assert.equal(Object.keys(a.S.agenda).filter(k=>k>h).length,0,m); assert.equal(Object.keys(a.S.dias).filter(k=>k>h).length,0,m);
      const feitos=a.run("topicosEstudados()"), v=[], lim=a.S.prova;
      a.tops().forEach(x=>{ if(!feitos.has(x.mat+"||"+x.top)) v.push(x.mat+x.top); });
      if(g%5===0){ for(let k=mais(h,1);k<lim;k=mais(k,1)){ const T=a.tipo(k),q=a.tops(k); if(q.length){ assert.equal(T,"conteudo",m+" "+k); assert.ok(q.length<=Math.max(1,a.S.horasDia*2),m); assert.ok(!P.rg||k<P.rg,m); }
          if(T==="mini") assert.ok(dif(k,lim)>=14,m); if(T==="rg") assert.ok(!a.S.diasLivres.includes(D(k).getDay()),m);
          q.forEach(x=>{ assert.ok(!feitos.has(x.mat+"||"+x.top),m); v.push(x.mat+x.top); }); }
        assert.equal(new Set(v).size,v.length,m+": repetido"); assert.equal(v.length+P.faltam+feitos.size,N,m+": sumiu tópico"); if(a.S.provaAuto) assert.equal(P.faltam,0,m);
        const cs=a.run("ciclosDoPlano()"); cs.forEach((c,i)=>assert.ok(!i||c.num>cs[i-1].num,m)); a.run("minisDoPlano()");a.run("calcStreaks()");a.run("calcCoberturaEdital()"); }
      if(r()>falta){ if(t==="conteudo"&&r()<.2) a.nota(h,0,um([1,3,5])); else a.estudar(um([2,3,4,5])); }
      if(r()<.12) a.adiantar(um([2,4,5]));
      if(r()<.02){ a.S.horasDia=um([.5,1,2]); a.S.diasLivres=[0,1,2,3,4,5,6].filter(()=>r()<.25).slice(0,4); a.run("replanejar()"); }
      a.ir(mais(h,r()<.03?12:1));
    }
  }
});
