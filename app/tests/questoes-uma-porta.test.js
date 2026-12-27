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

test("uma pagina comum continua se comportando como antes",()=>{
  const alvo=fnDoUi("alvoNavegacao",{});
  for(const p of ["hoje","cronograma","materias","dashboard","coach","edital"]){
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
