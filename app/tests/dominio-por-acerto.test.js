/* Domínio medido pelas questões, e não só pelas estrelas (28/11/2026).

   O aluno dá estrelas ("acho que entendi") e responde questões ("acertei").
   Até aqui só a estrela contava. Agora, havendo amostra, o acerto ENTRA NO
   LUGAR da estrela no cálculo de confiança e domínio. Decisão do dono:
   substituição, e não média ponderada, porque misturar esconderia a
   divergência entre os dois, que é justamente o bloco "Você acha que sabe".

   A estrela NÃO foi automatizada e não deve ser: ela existe no dia em que o
   tópico é estudado, antes de qualquer questão, e é ela que marca o dia
   como feito (percepcao governa cobertura, revisão e mapa de calor).

   Rodar: node --test tests/dominio-por-acerto.test.js */
const test=require("node:test");
const assert=require("node:assert");
const fs=require("fs"), path=require("path");
const raiz=path.join(__dirname,"..");
const read=f=>fs.readFileSync(path.join(raiz,f),"utf8");
const ui=read("js/ui.js"), html=read("index.html");
const semComentarios=t=>t.replace(/\/\*[\s\S]*?\*\//g,"").replace(/^\s*\/\/.*$/gm,"");
const corpo=nome=>{
  const m=ui.match(new RegExp("function "+nome+"\\([^)]*\\)\\{([\\s\\S]*?)\\n\\}"));
  assert.ok(m,nome+" não encontrada em ui.js");
  return semComentarios(m[1]);
};

/* Os bundles são carregados UMA vez: eles escrevem em window e o require
   guarda em cache, então recriar window a cada teste deixaria o segundo
   sem catálogo nenhum. */
const BUNDLES=(()=>{
  global.window={};
  require(path.join(raiz,"editais.js"));
  require(path.join(raiz,"conteudo","questoes-cpa.js"));
  return {editais:global.window.EDITAIS_DATA,questoes:global.window.QUESTOES_DATA};
})();
function engineComBanco(){
  global.EDITAIS=BUNDLES.editais;
  global.QUESTOES=BUNDLES.questoes;
  global.STATE={prefeitura:"cpaAnbima",inicio:"2026-09-01",prova:"2027-03-01",horasDia:2,
    diasLivres:[0],dias:{},extrasPorDia:{},questoes:{},exDias:{},ordemPlano:"recomendada"};
  delete require.cache[require.resolve(path.join(raiz,"js","engine.js"))];
  return require(path.join(raiz,"js","engine.js"));
}
const MAT="Estrutura e Dinâmica do Sistema Financeiro Nacional";

test("o acerto é da ÚLTIMA resposta, e não da razão acumulada",()=>{
  const E=engineComBanco();
  const top=E.getTopicos()[MAT][1];
  const qs=E.getQuestoes("cpaAnbima",MAT,top);
  assert.ok(qs.length>=4,"o tópico precisa de ao menos 4 questões para este teste");
  qs.slice(0,4).forEach((q,i)=>E.registrarResposta(q.id,"a",i===0,"2026-11-20"));
  let r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.pct,25,"1 certa em 4 questões distintas");
  // refaz as três erradas e acerta: quem aprendeu não pode continuar em 25%
  qs.slice(1,4).forEach(q=>E.registrarResposta(q.id,"b",true,"2026-11-27"));
  r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.pct,100,"a última tentativa de cada questão é o que vale");
  assert.equal(r.respondidas,4,"continuam sendo 4 questões distintas");
  assert.equal(r.respostas,7,"as 7 tentativas ficam registradas como contexto");
});

test("amostra abaixo do mínimo não vira medida",()=>{
  const E=engineComBanco();
  const top=E.getTopicos()[MAT][2];
  const qs=E.getQuestoes("cpaAnbima",MAT,top);
  qs.slice(0,2).forEach(q=>E.registrarResposta(q.id,"a",false,"2026-11-27"));
  const r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.respondidas,2);
  assert.equal(r.medido,false,"com 2 de amostra quem manda ainda é a estrela");
  assert.equal(E.ACERTO_MIN_AMOSTRA,3,"a régua é uma constante, para ser fácil de ajustar");
});

test("tópico sem nenhuma resposta não aparece na medição",()=>{
  const E=engineComBanco();
  assert.deepEqual(E.calcAcertoPorTopico("cpaAnbima"),{},"sem histórico, nada medido");
});

test("medir não grava nada: o dado já existia em STATE.questoes",()=>{
  const E=engineComBanco();
  const top=E.getTopicos()[MAT][1];
  const qs=E.getQuestoes("cpaAnbima",MAT,top);
  qs.slice(0,3).forEach(q=>E.registrarResposta(q.id,"a",true,"2026-11-27"));
  const antes=JSON.stringify(global.STATE);
  E.calcAcertoPorTopico("cpaAnbima");
  assert.equal(JSON.stringify(global.STATE),antes,
    "calcAcertoPorTopico é leitura pura: nada novo no documento do Firestore");
});

test("é substituição, e não mistura: medido no lugar da estrela",()=>{
  const c=corpo("_confTopicosEstudados");
  assert.ok(/valor:temMedida\?m\.pct:declarado/.test(c),
    "o valor é o acerto quando há amostra e a estrela quando não há");
  assert.ok(!/0\.\d+\s*\*/.test(c),"nenhum peso: média ponderada esconderia a divergência");
  assert.ok(/declarado/.test(c)&&/medido/.test(c),
    "os dois números continuam guardados lado a lado, que é o que alimenta a ilusão");
});

test("o painel por matéria e a confiança média bebem da mesma fonte",()=>{
  assert.ok(/_confTopicosEstudados\(\)\.forEach/.test(corpo("calcMateriasStats")),
    "sem fonte única os dois números divergem na tela");
  assert.ok(/_confTopicosEstudados\(\)/.test(corpo("calcConfiancaMedia")),
    "a confiança média precisa enxergar o acerto também");
  assert.ok(!/percepcao==="alta"\?100/.test(corpo("calcConfiancaMedia")),
    "a conta antiga, direto da estrela, não pode ter sobrado");
});

test("a estrela continua manual e continua marcando o dia como feito",()=>{
  const c=corpo("setStarHoje");
  assert.ok(/STATE\.dias\[k\]\.estrelas=n/.test(c)&&/percepcao=starToNivel\(n\)/.test(c),
    "o aluno continua dando a nota, e ela continua virando percepcao");
  assert.ok(!/calcAcertoPorTopico/.test(c),
    "nada de preencher estrela sozinho: sem questão respondida o dia ficaria sem registro");
});

test("o bloco da ilusão só aparece quando há divergência, e fica no Painel de Conteúdo",()=>{
  const c=corpo("renderIlusaoBox");
  assert.ok(/if\(!itens\.length\)\{ el\.innerHTML=""; return; \}/.test(c),
    "sem divergência o bloco some: aviso permanente vira moldura");
  assert.ok(/id="ilusaoBox"/.test(html),"a caixa precisa existir no index.html");
  const sec=html.match(/🧭? ?📚 Painel de Conteúdo[\s\S]*?<\/div>\s*<\/div>/);
  assert.ok(html.indexOf('id="ilusaoBox"')<html.indexOf('id="mapaGrid"'),
    "fica acima do mapa por matéria, porque é a leitura que muda o dia do aluno");
  assert.ok(/renderIlusaoBox\(\)/.test(corpo("renderMapaCalorPage")),
    "alguém precisa chamar o render");
});

test("a régua da ilusão é explícita e vive numa constante",()=>{
  assert.ok(/const ILUSAO_CORTE=30;/.test(ui),"30 pontos de diferença, ajustável num lugar só");
  assert.ok(/\(e\.declarado-e\.medido\)>=ILUSAO_CORTE/.test(corpo("calcIlusaoDeDominio")),
    "a conta é declarado menos medido");
  assert.ok(/e\.medido!==null/.test(corpo("calcIlusaoDeDominio")),
    "tópico sem amostra não entra: não há com o que divergir");
});
