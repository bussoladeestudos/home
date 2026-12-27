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
const ui=read("js/ui.js"), html=read("index.html"), css=read("css/app.css");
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

test("uma questão já basta para medir, e zero não mede nada",()=>{
  // a amostra caiu de 3 para 1 quando entrou a janela do plano: com a conta
  // limitada ao ciclo atual, uma resposta é informação, e não resíduo antigo
  const E=engineComBanco();
  assert.equal(E.ACERTO_MIN_AMOSTRA,1,"a régua é constante, para ser fácil de ajustar");
  const top=E.getTopicos()[MAT][2];
  const qs=E.getQuestoes("cpaAnbima",MAT,top);
  assert.equal(E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top],undefined,"sem resposta, sem medida");
  E.registrarResposta(qs[0].id,"a",false,"2026-11-27");
  const r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.respondidas,1);
  assert.equal(r.medido,true,"uma resposta já mede");
  assert.equal(r.pct,0,"e uma única errada leva o tópico a zero");
});

test("a janela é o plano atual: resposta anterior ao início não conta",()=>{
  // reiniciar o cronograma move STATE.inicio, e com isso a medição zera
  // sozinha. Era o que o dono esperava do reinício, que de propósito não
  // apaga STATE.questoes.
  const E=engineComBanco();                       // inicio = 2026-09-01
  const top=E.getTopicos()[MAT][3];
  const qs=E.getQuestoes("cpaAnbima",MAT,top);
  E.registrarResposta(qs[0].id,"a",false,"2026-08-15");   // plano anterior
  E.registrarResposta(qs[1].id,"a",true ,"2026-10-10");   // plano atual
  const r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.respondidas,1,"só a resposta de dentro do plano entra");
  assert.equal(r.pct,100,"a errada do plano antigo não puxa o número para baixo");
  // e sem início definido, tudo conta
  global.STATE.inicio=null;
  const r2=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r2.respondidas,2,"sem plano, não há janela a aplicar");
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
  assert.ok(/_gravarNotaDia\(k,n\)/.test(c)&&/percepcao=starToNivel\(n\)/.test(corpo('_gravarNotaDia')),
    "o aluno continua dando a nota, e ela continua virando percepcao");
  assert.ok(!/calcAcertoPorTopico/.test(c),
    "nada de preencher estrela sozinho: sem questão respondida o dia ficaria sem registro");
});

test("os dois sinais vivem no cartão do dia, e não no dashboard",()=>{
  // o bloco "Você acha que sabe" foi recusado pelo dono: o aviso vale mais
  // onde ele escolhe o que estudar do que num painel lido de vez em quando
  assert.ok(!/renderIlusaoBox/.test(ui),"o render do dashboard tem de ter saído inteiro");
  assert.ok(!/ilusaoBox/.test(html),"a caixa do dashboard tem de ter saído do index.html");
  assert.ok(!/calcIlusaoDeDominio/.test(ui),"a função que alimentava o bloco também");
  assert.ok(/linhaTopico\("multi-topico-text"/.test(ui),"cartão de vários tópicos");
  assert.ok(/linhaTopico\("dia-subtopico"/.test(ui),"cartão de um tópico só");
});

test("tique e alerta têm réguas diferentes, de propósito",()=>{
  const c=corpo("sinalTopico");
  assert.ok(/feito:nivel==="alta"&&!!\(m&&m\.respondidas>0\)/.test(c),
    "tique: só com nota máxima E ao menos uma questão respondida");
  assert.ok(/const medido=\(m&&m\.medido\)\?m\.pct:null/.test(c),
    "alerta: só com amostra suficiente, porque ele afirma algo sobre o que o aluno sabe");
});

test("o alerta só briga com quem se deu nota máxima, e com margem de 70%",()=>{
  // quem se deu 3 ou 4 estrelas já admitiu dúvida: repetir isso em laranja
  // não acrescenta nada. E acertar mais de 70% com 5 estrelas é coerência.
  const c=corpo("sinalTopico");
  assert.ok(/alerta:nivel==="alta"&&medido!==null&&medido<ALERTA_ACERTO_OK/.test(c),
    "nota máxima e acerto ABAIXO de 70: 70 cravado passa");
  assert.ok(/const ALERTA_ACERTO_OK=70;/.test(ui),"a margem é constante nomeada");
  assert.ok(!/ILUSAO_CORTE/.test(ui),"a régua antiga, de 30 pontos em qualquer nível, saiu");
});

test("o Retorno Técnico ganha o grupo medido, separado dos declarados",()=>{
  const c=corpo("_sabMedidosHtml");
  assert.ok(/if\(conf!=="alta"\|\|!f\.mat\|\|!f\.top\) return;/.test(c),
    "só entra quem está em alta: quem não está já aparece na lista de cima");
  assert.ok(/if\(!sin\.alerta\) return;/.test(c),"e só quem a medição acusou");
  assert.ok(/<h3>Acerto abaixo do esperado<\/h3>/.test(c),
    "o grupo tem título próprio, para a origem do aviso não se perder");
  assert.ok(/_rtLinha\(f,sabKey/.test(c)&&/sabStarHTML/.test(corpo("_rtLinha")),
    "as estrelas vêm junto: é o momento certo de o aluno corrigir a própria nota");
  assert.ok(/_sabMedidosHtml\(todos,sabKey\)/.test(corpo("renderDiaRetornoTecnico")),"alguém precisa chamar");
  assert.ok(/\.cr \.sab-medidos\{/.test(css),"o grupo precisa de separação visual");
});

test("o alerta é clicável, porque no celular não existe passar o mouse",()=>{
  const c=corpo("linhaTopico");
  assert.ok(/data-action="avisoConfianca"/.test(c),"precisa responder ao toque");
  assert.ok(/title="\$\{esc\(TXT_ALERTA_CONF\)\}"/.test(c),"e ao mouse, pelo title");
  assert.ok(/avisoConfianca:d=>avisoConfianca\(d\.mat,d\.top\)/.test(ui),"ação registrada");
  assert.ok(/showToast\(TXT_ALERTA_CONF/.test(corpo("avisoConfianca")),"o toque mostra o aviso");
});

test("o texto do alerta é o que o dono escreveu, sem floreio",()=>{
  assert.ok(ui.includes('const TXT_ALERTA_CONF="Atenção! Sua avaliação do conteúdo está acima do seu acerto nas questões.";'),
    "texto exato, num lugar só");
  // só o comentário pode citar o nome antigo, para explicar o que saiu
  assert.ok(!/Você acha que sabe/.test(semComentarios(ui)),
    "o texto recusado não pode ter sobrado em nada que vá para a tela");
});

test("o mapa de acerto é memoizado por TENTATIVAS, e não por questões distintas",()=>{
  // a grade da semana desenha até 21 tópicos; sem memo seriam 21 varreduras
  // do banco inteiro por render. E a assinatura precisa somar as tentativas:
  // refazer uma questão não cria chave nova e não invalidaria o cache.
  const c=corpo("acertoTopicos");
  assert.ok(/tentativas\+=\(q\[k\]\.n\|\|0\)/.test(c),"soma as tentativas");
  assert.ok(/if\(sig!==_acertoSig\)/.test(c),"só recalcula quando muda");
  assert.ok(/linhaTopico/.test(ui)&&/acertoTopicos\(\)/.test(corpo("sinalTopico")),
    "o cartão passa por aqui");
});

test("o nível pinta a letra do tópico, e não o cartão inteiro",()=>{
  // o quadro em vermelho, amarelo ou verde dominava a grade da semana e
  // escondia a informação útil, que é QUAL tópico está em que nível
  const c=corpo("linhaTopico");
  assert.ok(/nivel==="alta"\?" tp-alta":nivel==="media"\?" tp-media":nivel==="baixa"\?" tp-baixa":""/.test(c),
    "uma classe de cor por nível");
  assert.ok(!/topico-feito/.test(ui),"a classe antiga, que pintava tudo de verde, saiu");
  assert.ok(!/\.topico-feito\{/.test(css),"e a regra dela também");
  for(const cls of [".tp-alta{",".tp-media{",".tp-baixa{"])
    assert.ok(css.includes(cls),"falta a regra "+cls);
  // desde 27/12 o cartao e branco em qualquer estado, e a nota nem entra na classe
  assert.ok(/\.cr-dia\{[^}]*background:var\(--white\)/.test(css),"o cartão do dia é neutro");
  assert.ok(!/\.cr-dia\.feito\{/.test(css)&&!/state-done-mid/.test(css),"estado concluído não pinta fundo");
});

test("um erro isolado nunca acusa: o alerta exige dois",()=>{
  // com amostra mínima de uma questão, errar a única respondida levava o
  // tópico a 0% e disparava na hora. A condição ataca a causa (amostra
  // minúscula) em vez do sintoma (ficar mexendo no número da margem).
  const c=corpo("sinalTopico");
  assert.ok(/\(m\?m\.erros:0\)>=ALERTA_MIN_ERROS/.test(c),"falta a condição dos dois erros");
  assert.ok(/const ALERTA_MIN_ERROS=2;/.test(ui),"a régua é constante nomeada");
  const E=engineComBanco();
  const top=E.getTopicos()[MAT][4];
  const qs=E.getQuestoes("cpaAnbima",MAT,top);
  E.registrarResposta(qs[0].id,"a",false,"2026-11-27");
  let r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.erros,1,"um erro");
  assert.equal(r.pct,0,"e o tópico em zero");
  assert.equal(r.pct<70&&r.erros>=2,false,"mesmo em zero, um erro só não alerta");
  E.registrarResposta(qs[1].id,"a",false,"2026-11-27");
  r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.erros,2);
  assert.equal(r.pct<70&&r.erros>=2,true,"com dois erros, alerta");
});

test("o engine entrega os erros prontos, sem a tela recalcular",()=>{
  const E=engineComBanco();
  const top=E.getTopicos()[MAT][5];
  const qs=E.getQuestoes("cpaAnbima",MAT,top);
  E.registrarResposta(qs[0].id,"a",true ,"2026-11-27");
  E.registrarResposta(qs[1].id,"a",false,"2026-11-27");
  E.registrarResposta(qs[2].id,"a",false,"2026-11-27");
  const r=E.calcAcertoPorTopico("cpaAnbima")[MAT+"||"+top];
  assert.equal(r.respondidas,3);
  assert.equal(r.certas,1);
  assert.equal(r.erros,2,"erros = respondidas - certas, calculado uma vez só");
});

test("o aviso vira atalho: abre Exercícios nas erradas daquele tópico",()=>{
  // a conta usa a ÚLTIMA resposta de cada questão, então refazer as erradas
  // é literalmente o que apaga o alerta. Sem o atalho o aluno não sabe disso.
  const c=corpo("treinarErradas");
  assert.ok(/_exFiltro\.materia=mat;/.test(c),"filtra a matéria");
  assert.ok(/_exFiltro\.topicos=\[\{mat:mat,top:top\}\];/.test(c),"e o tópico exato");
  assert.ok(/_exFiltro\.soErradas=true;/.test(c),"só as que ele errou");
  assert.ok(/_exFiltro\.soNaoRespondidas=false;/.test(c),
    "os dois atalhos se excluem: deixar o outro ligado esvaziaria a lista");
  assert.ok(/_exChegadaPorAtalho\(top\)/.test(c),
    "a chegada é compartilhada com o 'Responder questões' do conteúdo");
  // o "!" NÃO navega: alerta dentro do cronograma não tira ninguém da tela
  // sem pedir. Quem navega é o botão do dia 6, que diz no rótulo para onde vai.
  assert.ok(!/treinarErradas/.test(corpo("avisoConfianca")),
    "o toque no ! apenas informa");
  assert.ok(!/navTo/.test(corpo("avisoConfianca")),"e não muda de tela");
  assert.ok(/treinarErradas:d=>treinarErradas\(d\.mat,d\.top\)/.test(ui),"ação registrada");
  assert.ok(/data-action="treinarErradas"/.test(corpo("_sabMedidosHtml")),
    "o grupo do dia 6 também oferece o atalho");
  assert.ok(/\.sab-refazer\{/.test(css),"o botão do dia 6 precisa de estilo");
});

test("quem chega por atalho vê só o tópico e cai no passo do Nível",()=>{
  // antes, o atalho marcava o tópico certo e ainda assim listava os 25 da
  // matéria, e parava no topo da tela: o aluno rolava duas telas para achar
  // o que ainda faltava decidir
  const c=corpo("_exChegadaPorAtalho");
  assert.ok(/_exBuscaTop=top\|\|"";/.test(c),
    "a busca nasce preenchida: é o mesmo efeito de digitar o nome na caixa");
  assert.ok(/getElementById\("exLinhaNivel"\)/.test(c),"e a tela rola até o Nível");
  assert.ok(/id="exLinhaNivel"/.test(ui),"a âncora precisa existir no HTML gerado");
  assert.ok(/_exChegadaPorAtalho\(temQ\?top:""\)/.test(corpo("contPraticar")),
    "tópico sem questão abre a matéria inteira e NÃO pode filtrar a busca, "+
    "senão a lista fica vazia e parece defeito");
  // a reaplicação da busca depois do render é o que faz o filtro valer
  assert.ok(/exBuscarTopico\(_exBuscaTop\)/.test(corpo("renderExercicios")),
    "sem reaplicar depois do render, a caixa viria escrita e a lista inteira");
});
