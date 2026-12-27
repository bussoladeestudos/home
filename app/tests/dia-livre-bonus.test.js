/* Estudar no dia de descanso (29/11/2026).

   O dono marcou domingo como dia livre, teve tempo e estudou. O app não
   registrava nada disso: a tela Hoje oferecia um botão só, a ofensiva pulava
   o dia e o mapa semanal o pintava como descanso.

   Decisão do dono: BÔNUS, SEM OBRIGAR. O dia livre com registro aparece com
   marca própria e conta a favor da ofensiva; o dia livre sem registro
   continua não quebrando nada. O cronograma NÃO se mexe: nenhum tópico é
   antecipado, e o que o aluno ler adiantado segue registrado no dia futuro
   em que aquele tópico está.

   Rodar: node --test tests/dia-livre-bonus.test.js */
const test=require("node:test");
const assert=require("node:assert");
const fs=require("fs"), path=require("path");
const raiz=path.join(__dirname,"..");
const ui=fs.readFileSync(path.join(raiz,"js","ui.js"),"utf8");

const vm=require("node:vm");
const BUNDLES=(()=>{
  global.window={};
  require(path.join(raiz,"editais.js"));
  require(path.join(raiz,"conteudo","conteudo-gestao-patrimonio.js"));
  return {editais:global.window.EDITAIS_DATA,conteudo:global.window.CONTEUDO_DATA};
})();
/* Roda uma função do ui.js de verdade, num contexto com a engine. Existe por
   causa de um defeito real: `_proxConteudoDoPlano` referenciava `_hoje`, que
   é variável local de outra função, e a tela Hoje ficava EM BRANCO no dia de
   descanso. Teste que só lê o texto do arquivo não pega isso. */
function fnDoUi(nome,ctx){
  const m=ui.match(new RegExp("function "+nome+"\\([\\s\\S]*?\\n\\}\\r?\\n"));
  assert.ok(m,nome+" não encontrada em ui.js");
  vm.createContext(ctx);
  vm.runInContext(m[0]+";this."+nome+"="+nome+";",ctx);
  return ctx[nome];
}
/* Domingo (0) livre. Início numa segunda, para a conta de dias bater. */
function engine(){
  global.EDITAIS=BUNDLES.editais;
  global.STATE={prefeitura:"cpaAnbima",inicio:"2026-09-07",prova:"2027-03-01",horasDia:2,
    diasLivres:[0],dias:{},extrasPorDia:{},questoes:{},exDias:{},ordemPlano:"recomendada"};
  delete require.cache[require.resolve(path.join(raiz,"js","engine.js"))];
  return require(path.join(raiz,"js","engine.js"));
}
const DOM="2026-09-13";      // domingo, dia livre
const SEG="2026-09-14";      // segunda seguinte

test("registrar estudo só marca quando o dia é de descanso",()=>{
  const E=engine();
  assert.equal(E.registrarEstudoEmDiaLivre(DOM),true,"domingo é dia livre neste plano");
  assert.equal(STATE.dias[DOM].bonusLivre,true);
  assert.equal(E.registrarEstudoEmDiaLivre(SEG),false,"segunda é dia de estudo, não há bônus a marcar");
  assert.equal(STATE.dias[SEG],undefined,"e nenhum registro é criado para ela");
});

test("marcar duas vezes no mesmo dia não muda nada",()=>{
  const E=engine();
  E.registrarEstudoEmDiaLivre(DOM);
  assert.equal(E.registrarEstudoEmDiaLivre(DOM),false,"já estava marcado");
});

test("o bônus não conclui o dia nem inventa nota de confiança",()=>{
  const E=engine();
  E.registrarEstudoEmDiaLivre(DOM);
  const d=STATE.dias[DOM];
  assert.equal(d.percepcao,undefined);
  assert.equal(d.estrelas,undefined);
  assert.equal(d.lido,undefined);
  assert.ok(!Array.isArray(d.topicosFix),"dia livre não tem tópico para congelar");
});

test("dia livre com registro conta na ofensiva",()=>{
  const E=engine();
  ["2026-09-08","2026-09-09","2026-09-10","2026-09-11","2026-09-12"].forEach(k=>{
    STATE.dias[k]={percepcao:"alta",estrelas:5};
  });
  const semBonus=E.calcStreaks(SEG).atual;
  E.registrarEstudoEmDiaLivre(DOM);
  const comBonus=E.calcStreaks(SEG).atual;
  assert.equal(comBonus,semBonus+1,"o domingo aproveitado soma um dia");
});

test("dia livre sem registro continua não quebrando a ofensiva",()=>{
  const E=engine();
  ["2026-09-07","2026-09-08","2026-09-09","2026-09-10","2026-09-11","2026-09-12"].forEach(k=>{
    STATE.dias[k]={percepcao:"alta",estrelas:5};
  });
  STATE.dias["2026-09-14"]={percepcao:"alta",estrelas:4};
  STATE.dias["2026-09-15"]={percepcao:"alta",estrelas:4};
  const s=E.calcStreaks("2026-09-15");
  assert.ok(s.atual>=6,"o domingo vazio é pulado, e não zera a corrente");
  assert.equal(s.perdoados,0,"nem gasta o escudo do mês");
});

test("o mapa semanal ganha estado próprio para o descanso aproveitado",()=>{
  const E=engine();
  E.registrarEstudoEmDiaLivre(DOM);
  const hm=E.calcHeatmapConsistencia(4,"2026-09-19");
  const todas=[].concat.apply([],hm.colunas);
  const cel=todas.find(c=>c.key===DOM);
  assert.ok(cel,"o domingo precisa estar na janela do mapa");
  assert.equal(cel.estado,"bonus");
  const outroDom=todas.find(c=>c.key==="2026-09-06");
  if(outroDom&&outroDom.estado!=="fora") assert.equal(outroDom.estado,"livre","domingo sem registro segue como descanso");
});

test("o mapa mensal distingue descanso aproveitado de dia previsto cumprido",()=>{
  const E=engine();
  STATE.dias[SEG]={percepcao:"alta",estrelas:5};
  E.registrarEstudoEmDiaLivre(DOM);
  const mc=E.calcMesConsistencia(0,"2026-09-20");
  const cDom=mc.celulas.find(c=>c.key===DOM);
  const cSeg=mc.celulas.find(c=>c.key===SEG);
  assert.equal(cDom.estado,"bonus");
  assert.equal(cSeg.estado,"feito");
});

test("o bônus não entra na conta de dias previstos",()=>{
  const E=engine();
  const antes=E.calcHeatmapConsistencia(4,"2026-09-19").previstos;
  E.registrarEstudoEmDiaLivre(DOM);
  const depois=E.calcHeatmapConsistencia(4,"2026-09-19").previstos;
  assert.equal(depois,antes,"dia livre nunca foi previsto, e continua não sendo");
});

test("a tela do dia de descanso oferece os três caminhos",()=>{
  const m=ui.match(/const pc=_proxConteudoDoPlano\(\);([\s\S]*?)\n  \} else if\(outro\)/);
  assert.ok(m,"o bloco de botões do dia livre precisa existir em renderHoje");
  const bloco=m[1];
  assert.match(bloco,/data-page="revisoes"/,"revisões pendentes");
  assert.match(bloco,/data-page="exercicios"|data-action="treinoDiaLivre"/,"treino de questões");
  assert.match(bloco,/abrirProximoConteudo|abrirConteudo/,"ler o próximo conteúdo");
});

test("_proxConteudoDoPlano roda de verdade e devolve o próximo tópico publicado",()=>{
  const E=engine();
  STATE.prefeitura="gestaoPatrimonio";
  global.CONTEUDO=BUNDLES.conteudo;
  const ctx={STATE:STATE,
    indexarAgendaTopicos:E.indexarAgendaTopicos,
    getTopicosDoDia:E.getTopicosDoDia,
    temConteudo:E.temConteudo,
    fmt:E.fmt};
  const f=fnDoUi("_proxConteudoDoPlano",ctx);
  const r=f();
  assert.ok(r,"com o plano configurado, precisa haver um próximo conteúdo");
  assert.equal(typeof r.mat,"string");
  assert.equal(typeof r.top,"string");
  assert.equal(E.temConteudo("gestaoPatrimonio",r.mat,r.top),true,"o tópico devolvido tem texto publicado");
});

test("_proxConteudoDoPlano pula o que já foi avaliado",()=>{
  const E=engine();
  STATE.prefeitura="gestaoPatrimonio";
  global.CONTEUDO=BUNDLES.conteudo;
  const ctx={STATE:STATE,indexarAgendaTopicos:E.indexarAgendaTopicos,
    getTopicosDoDia:E.getTopicosDoDia,temConteudo:E.temConteudo,fmt:E.fmt};
  const f=fnDoUi("_proxConteudoDoPlano",ctx);
  const primeiro=f();
  const idx=E.indexarAgendaTopicos();
  const ag=idx[E._normTexto(primeiro.mat)+"|"+E._normTexto(primeiro.top)];
  STATE.dias[ag.key]={percepcao:"alta",estrelas:5,percepcoes:{0:"alta",1:"alta",2:"alta"}};
  const segundo=f();
  if(segundo) assert.notEqual(segundo.top+"|"+segundo.mat,primeiro.top+"|"+primeiro.mat,
    "o tópico já avaliado não pode ser oferecido de novo");
});

/* A tela Hoje foi enxugada em 30/11/2026 a partir de um mockup do dono.
   Estes testes seguram as decisões que foram tomadas ali, para ninguém
   reintroduzir o que saiu sem saber que saiu. */
test("a tela Hoje enxuta não traz chips, emojis nos números nem frase motivacional",()=>{
  const m=ui.match(/function renderHoje\(\)\{[\s\S]*?\n\}\r?\n/);
  assert.ok(m,"renderHoje não encontrada");
  const corpo=m[0];
  assert.doesNotMatch(corpo,/hj-chip/,"os selos do topo do cartão saíram");
  assert.doesNotMatch(corpo,/hj-frase/,"a frase motivacional saiu");
  assert.doesNotMatch(corpo,/sticky-note/,"o bilhete amarelo inclinado saiu");
  assert.doesNotMatch(corpo,/hj-card-ico/,"os indicadores não têm mais ícone");
  assert.match(corpo,/hj-emdia/,"existe o estado 'Você está em dia'");
  assert.match(corpo,/hj-prep-num/,"existe o cartão de preparação para a prova");
  assert.match(corpo,/hj-rodape/,"o rodapé neutro substituiu a frase");
});

test("o dia de descanso tem uma ação principal e os demais caminhos como links",()=>{
  const m=ui.match(/const pc=_proxConteudoDoPlano\(\);([\s\S]*?)\n  \} else if\(outro\)/);
  assert.ok(m,"bloco do dia livre não encontrado");
  const bloco=m[1];
  assert.equal((bloco.match(/class="hj-btn"/g)||[]).length,1,"um botão principal, e só um");
  assert.equal((bloco.match(/class="hj-link"/g)||[]).length,3,"os outros três caminhos são links");
  assert.match(bloco,/Continuar estudando/,"o rótulo do mockup");
});
