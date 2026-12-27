/* LEITURA DA AULA (27/12/2026)

   A tela ganhou indice, caixa propria para tabela e um botao principal novo.
   O que estes testes travam nao e o visual, e o que quebraria em silencio:
   atalho do indice que aponta para lugar nenhum, tabela que volta a sair da
   tela no celular e secao que some quando o curso muda.
   Escritos ANTES do codigo, falharam primeiro.

   Rodar: node --test tests/leitura-aula.test.js */
const test=require("node:test");
const assert=require("node:assert");
const fs=require("fs"), path=require("path");
const vm=require("node:vm");
const raiz=path.join(__dirname,"..");
const ler=(...p)=>fs.readFileSync(path.join(raiz,...p),"utf8");
const ui=ler("js","ui.js"), css=ler("css","app.css"), html=ler("index.html");

/* Roda as funcoes de verdade do ui.js, nao copias escritas aqui. */
function contexto(nomes,extra){
  const ctx=vm.createContext({...extra});
  for(const n of nomes){
    const m=ui.match(new RegExp("function "+n+"\\([\\s\\S]*?\\n\\}\\r?\\n"));
    assert.ok(m,n+" nao encontrada em ui.js");
    vm.runInContext(m[0]+";this."+n+"="+n+";",ctx);
  }
  return ctx;
}
const PURAS=["_contRotulo","_contTexto","_contMontar","_contIndiceHTML"];
const daCertificacao=()=>contexto(PURAS,{EDITAIS:{x:{}},STATE:{prefeitura:"x"}});
const daFormacao=()=>contexto(PURAS,{EDITAIS:{x:{tipo:"formacao"}},STATE:{prefeitura:"x"}});
const AULA={prova:"<ul><li>a</li></ul>",corpo:"<h3>Um</h3><p>p</p><h3>Dois <strong>b</strong></h3><p>q</p>",
  pegadinhas:"<ul><li>c</li></ul>",cartao:"<ul><li>d</li></ul>"};

test("a certificacao tem quatro secoes e a formacao ganha a conversa com o cliente",()=>{
  const c=daCertificacao()._contMontar(AULA).map(s=>s.tit);
  assert.deepEqual([...c],["O que cai na prova","Conteúdo","Pegadinhas","Cartão de revisão"]);
  const f=daFormacao()._contMontar({...AULA,cliente:"<p>oi</p>"}).map(s=>s.tit);
  assert.deepEqual([...f],["O que esperamos que você aprenda","Conteúdo","Na conversa com o cliente","Erros comuns","Cartão de revisão"]);
});

test("todo atalho do indice aponta para um titulo que existe, em todas as aulas publicadas",()=>{
  const ctx=daCertificacao();
  const w={}; const dados=vm.createContext({window:w});
  for(const f of fs.readdirSync(path.join(raiz,"conteudo")).filter(f=>/^conteudo-.*\.js$/.test(f)))
    vm.runInContext(ler("conteudo",f),dados);
  let aulas=0;
  for(const ed of Object.values(w.CONTEUDO_DATA)) for(const mat of Object.values(ed)) for(const c of Object.values(mat)){
    const a=ctx._contMontar(c);
    const ids=new Set([...a.map(s=>s.id),...a.flatMap(s=>[...s.html.matchAll(/<h3 id="([^"]+)"/g)].map(m=>m[1]))]);
    const alvos=[...ctx._contIndiceHTML(a).matchAll(/data-alvo="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(new Set(alvos).size,alvos.length,c.id+": atalho repetido");
    for(const x of alvos) assert.ok(ids.has(x),c.id+": atalho sem titulo "+x);
    aulas++;
  }
  assert.ok(aulas>=274,"esperava ao menos 274 aulas, vieram "+aulas);
});

test("subtitulo entra no indice sem a marcacao que tinha no texto",()=>{
  const corpo=daCertificacao()._contMontar(AULA).find(s=>s.cls==="corpo");
  assert.deepEqual([...corpo.subs.map(s=>s.tit)],["Um","Dois b"]);
});

test("tabela vai em caixa que rola, senao a ultima coluna some no celular",()=>{
  const t=daCertificacao()._contTexto("<table><tr><td>x</td></tr></table>");
  assert.equal(t,'<div class="cont-tab"><table><tr><td>x</td></tr></table></div>');
  assert.match(css,/\.cont-tab\{[^}]*overflow-x:auto/);
});

test("valor em reais nao quebra entre o cifrao, o numero e a grandeza",()=>{
  const f=daCertificacao()._contTexto;
  assert.equal(f("R$ 500 mil"),"R$\u00a0500\u00a0mil");
  assert.equal(f("R$ 1.048,81 no composto"),"R$\u00a01.048,81 no composto");
  assert.equal(f(undefined),"");
});

test("responder questoes e o passo principal, e os dois botoes tem o mesmo tamanho",()=>{
  assert.match(css,/\.cont-rod-praticar\{background:#173E2C/);
  assert.match(css,/\.cont-rod-prox\{background:#fff/);
  assert.match(css,/\.cont-rod-btn\{[^}]*min-height:44px/);
});

test("a fonte pedida ao Google existe: e Grotesk, com k",()=>{
  assert.match(html,/family=Hanken\+Grotesk[:&]/);
  assert.ok(!html.includes("Hanken+Grotesque"),"Hanken Grotesque nao existe no Google Fonts e nunca carregou");
});
