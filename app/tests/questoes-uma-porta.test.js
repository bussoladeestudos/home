/* UMA PORTA PARA AS QUESTOES (27/12/2026)

   Exercicios, Revisoes e Simulados eram tres itens de menu sobre o mesmo
   motor de questoes. Da cabeca do aluno sai uma intencao so, praticar; o que
   muda entre elas e como o conjunto de questoes e montado, que e parametro,
   nao destino. As tres viraram abas de uma pagina so, Questoes.

   O risco do trabalho nao esta no visual, esta nos CAMINHOS. Havia 15 lugares
   no ui.js que levam o aluno para uma dessas telas: o chip do painel, os
   botoes da tela Hoje, o calendario do cronograma, o fim de um simulado, o
   dia livre. Reescrever os 15 seria onde o defeito entraria. Por isso o
   desenho e outro: as chamadas continuam dizendo "revisoes", e quem aprendeu
   coisa nova foi o navTo.

   Estes testes travam exatamente esse contrato. Foram escritos ANTES do
   codigo e falharam primeiro, como tem de ser.

   Rodar: node --test tests/questoes-uma-porta.test.js */
const test=require("node:test");
const assert=require("node:assert");
const fs=require("fs"), path=require("path");
const vm=require("node:vm");
const raiz=path.join(__dirname,"..");
const ui=fs.readFileSync(path.join(raiz,"js","ui.js"),"utf8");
const html=fs.readFileSync(path.join(raiz,"index.html"),"utf8");

/* Mesmo mecanismo dos outros testes: roda a funcao de verdade do ui.js, e nao
   uma copia dela escrita aqui. Copia envelhece sozinha. */
function fnDoUi(nome,ctx){
  const m=ui.match(new RegExp("function "+nome+"\\([\\s\\S]*?\\n\\}\\r?\\n"));
  assert.ok(m,nome+" nao encontrada em ui.js");
  vm.createContext(ctx);
  vm.runInContext(m[0]+";this."+nome+"="+nome+";",ctx);
  return ctx[nome];
}

const MODOS=["exercicios","revisoes","simulado"];

test("os tres modos abrem a pagina Questoes e acendem a aba certa",()=>{
  const alvo=fnDoUi("alvoNavegacao",{});
  for(const m of MODOS){
    const r=alvo(m);
    assert.equal(r.pagina,"page-questoes",m+" precisa abrir a pagina Questoes");
    assert.equal(r.painel,"page-"+m,m+" mostra o proprio painel");
    assert.equal(r.nav,"nav-questoes",m+" acende o unico item de menu");
    assert.equal(r.aba,m,m+" marca a propria aba");
  }
});

test("pagina sem linha no menu acende a secao de onde ela sai",()=>{
  const alvo=fnDoUi("alvoNavegacao",{});
  for(const [p,n] of [["coach","hoje"],["conteudo","materias"],["edital","materias"]]){
    const r=alvo(p); assert.equal(r.pagina,"page-"+p); assert.equal(r.nav,"nav-"+n,p+" acende "+n);
  }
});

test("uma pagina comum continua se comportando como antes",()=>{
  const alvo=fnDoUi("alvoNavegacao",{});
  for(const p of ["hoje","cronograma","materias","dashboard","agenda"]){
    const r=alvo(p);
    assert.equal(r.pagina,"page-"+p);
    assert.equal(r.painel,"page-"+p);
    assert.equal(r.nav,"nav-"+p);
    assert.equal(r.aba,null,p+" nao tem aba");
  }
});

test("os caminhos internos continuam escritos pelo nome do modo",()=>{
  /* Se um dia alguem "arrumar" isso trocando por navTo("questoes"), o aluno
     cai na aba errada vindo do botao de revisao pendente. */
  for(const m of MODOS){
    const n=(ui.match(new RegExp('data-page="'+m+'"|navTo\\("'+m+'"\\)',"g"))||[]).length;
    assert.ok(n>0,"nenhum caminho interno para "+m+" sobrou no ui.js");
  }
});

test("todo destino de navegacao existe como pagina no index.html",()=>{
  const ids=new Set([...html.matchAll(/id="(page-[a-z-]+)"/g)].map(m=>m[1]));
  const alvos=new Set();
  for(const m of (ui+html).matchAll(/data-page="([a-z-]+)"/g)) alvos.add(m[1]);
  for(const m of ui.matchAll(/navTo\("([a-z-]+)"\)/g)) alvos.add(m[1]);
  const faltando=[...alvos].filter(a=>!ids.has("page-"+a));
  assert.deepEqual(faltando,[],"destino sem pagina no index.html: "+faltando.join(", "));
});

test("a barra lateral tem uma porta de questoes, e nao tres",()=>{
  assert.ok(/id="nav-questoes"/.test(html),"falta o item Questoes no menu");
  for(const m of MODOS)
    assert.ok(!new RegExp('id="nav-'+m+'"').test(html),"o item "+m+" ainda esta no menu");
});

test("os tres paineis moram dentro da pagina Questoes",()=>{
  const i=html.indexOf('id="page-questoes"');
  const f=html.indexOf("<!-- FIM: QUESTOES -->");
  assert.ok(i>0,"nao ha pagina Questoes");
  assert.ok(f>i,"falta a marca FIM: QUESTOES que fecha o bloco");
  const bloco=html.slice(i,f);
  for(const m of MODOS)
    assert.ok(bloco.includes('id="page-'+m+'"'),"o painel "+m+" nao esta dentro de Questoes");
});

test("cada aba aponta para o seu modo",()=>{
  const i=html.indexOf('id="page-questoes"');
  const f=html.indexOf("<!-- FIM: QUESTOES -->");
  const bloco=html.slice(i,f>i?f:html.length);
  for(const m of MODOS)
    assert.ok(new RegExp('class="qst-aba"[^>]*data-page="'+m+'"').test(bloco),
      "a aba de "+m+" nao esta ligada ao modo");
});

/* Reforma visual (27/12/2026), aprovada em imagem pelo dono. */
const css=fs.readFileSync(path.join(raiz,"css","app.css"),"utf8").replace(/\r\n/g,"\n");
const blocoQ=()=>html.slice(html.indexOf('id="page-questoes"'),html.indexOf("<!-- FIM: QUESTOES -->"));
const pega=n=>{ const m=ui.replace(/\r\n/g,"\n").match(new RegExp("^function "+n+"\\((?:[^\\n]*\\}\\n|[\\s\\S]*?^\\}\\n)","m")); assert.ok(m,n); return m[0]; };

test("cada aba diz o que ha dentro, e nenhuma usa emoji",()=>{
  const b=blocoQ();
  for(const id of ["qstSubEx","qstSubRev","qstSubSim"]) assert.ok(b.includes('id="'+id+'"'),id);
  assert.doesNotMatch(b,/\p{Extended_Pictographic}|&#\d{4,};/u);
});

test("responder questao tira titulo e abas da tela, e sair devolve",()=>{
  const cl=new Set(), el={classList:{toggle:(c,on)=>on?cl.add(c):cl.delete(c)}};
  const ctx={document:{getElementById:()=>el},STATE:{pagina:"exercicios"},_exSessao:{itens:[]},_mixAberto:null};
  const f=fnDoUi("_qstSessao",ctx);
  f(); assert.ok(cl.has("em-sessao"));
  ctx._exSessao=null; f(); assert.ok(!cl.has("em-sessao"));
  ctx.STATE.pagina="simulado"; ctx._mixAberto="geral"; f(); assert.ok(cl.has("em-sessao"),"a prova da C-Pro R tambem");
  ctx.STATE.pagina="revisoes"; ctx._exSessao={}; f(); assert.ok(!cl.has("em-sessao"),"outra aba nunca perde a navegacao");
  assert.match(css,/\.em-sessao > \.qst-cab\{ display:none \}/);
});

test("o comentario vem junto com a correcao, e nunca antes da resposta",()=>{
  const el={}, q={id:"q1",nivel:1,gabarito:"a",enunciado:"E",alternativas:{a:"A",b:"B"},comentario:"PORQUE SIM"};
  const c=vm.createContext({document:{getElementById:()=>el},esc:String,_qIco:()=>"",_qstSessao(){},_exNivelLabel:()=>"Fácil",_atividadeNome:()=>"",
    _exSessao:{itens:[{mat:"M",top:"T",q}],i:0,respostas:{}}});
  vm.runInContext(pega("renderExercicioRun"),c);
  vm.runInContext("renderExercicioRun()",c); assert.ok(!el.innerHTML.includes("PORQUE SIM"));
  c._exSessao.respostas.q1="b"; vm.runInContext("renderExercicioRun()",c);
  assert.ok(el.innerHTML.includes("PORQUE SIM")); assert.ok(el.innerHTML.includes("A resposta certa é a A"));
});

test("a atividade tem nome de gente, e nao a data do dia",()=>{
  const c=vm.createContext({minisDoPlano:()=>[{num:2,key:"2027-02-23",rid:"c2"}]}); vm.runInContext(pega("_atividadeNome"),c);
  assert.equal(vm.runInContext('_atividadeNome({tipo:"mini",key:"2027-02-23",num:"2027-02-23"})',c),"Mini Simulado 2");
  assert.equal(vm.runInContext('_atividadeNome({tipo:"geral",num:"2027-05-08"})',c),"Revisão Geral");
  assert.equal(vm.runInContext('_atividadeNome({tipo:"revisao",num:6})',c),"Revisão 6");
});

test("a linha de simulado tem um atributo style so por elemento",()=>{
  /* O defeito antigo: dois style na mesma tag, o navegador ficava com um e o
     texto colava na borda. */
  const c=vm.createContext({esc:String,_qIco:()=>""}); vm.runInContext(pega("_qLinha")+pega("buildStatusCard"),c);
  const h=vm.runInContext('buildStatusCard({id:"k",titulo:"T",sub:"S",estado:"today",bodyHtml:"B",btnLabel:"X",btnAction:"a",btnKey:"k"})',c);
  for(const t of h.match(/<[a-z][^>]*>/g)) assert.ok((t.match(/ style=/g)||[]).length<2,t);
  assert.ok(h.includes('id="sc-body-k"')&&h.includes('id="statuscard-k"'),"o cronograma acha o cartao por esses ids");
});

/* O texto das abas foi laranja por um dia; em 27/12/2026 o dono pediu o verde de volta. */
test("o texto das abas é verde e tem contraste para ler",()=>{
  const L=h=>{ const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
  const C=(a,b)=>{ const x=L(a),y=L(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const cor=n=>css.match(new RegExp("--"+n+":(#[0-9A-Fa-f]{6})"))[1];
  assert.match(css,/\.qst-aba\{[^}]*color:#1C7A4B/); assert.match(css,/\.qst-aba\.on,\.qst-aba\.on svg\{ color:#E5F4B5 \} \.qst-aba\.on\{ background:#173E2C \}/);
  for(const m of css.match(/\.qst-(aba|nome|sub)[^{]*\{[^}]*\}/g)) assert.doesNotMatch(m,/#C2360F|#FF5E3A/i);
  assert.ok(C("#1C7A4B",cor("menta"))>=4.5); assert.ok(C("#E5F4B5","#173E2C")>=4.5);
});
