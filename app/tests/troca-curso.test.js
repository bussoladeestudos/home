/* Troca de curso com cronograma em andamento (28/11/2026).

   O STATE guarda UM plano por conta e o vínculo entre dia e tópico é
   POSICIONAL: o dia 11 do plano mostra o 11º tópico da lista, qualquer que
   seja a lista. Trocar de curso sem zerar os dias fazia o curso novo começar
   no meio, porque as posições já tinham sido gastas pelo curso antigo.

   Medido no engine em 28/11/2026, e foi o que motivou a correção: com 10 dias
   registrados da C-Pro R, trocar para a Formação pulava 22 dos 28 tópicos
   dela, sem aviso nenhum. O aluno ainda via conteúdo do curso anterior nos
   dias concluídos, porque dia com registro congela os tópicos (topicosFix) de
   propósito, para a nota dele não migrar para assunto que não estudou.

   Rodar: node --test tests/troca-curso.test.js */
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

const BUNDLES=(()=>{
  global.window={};
  require(path.join(raiz,"editais.js"));
  return global.window.EDITAIS_DATA;
})();
function engine(state){
  global.EDITAIS=BUNDLES;
  global.STATE=state;
  delete require.cache[require.resolve(path.join(raiz,"js","engine.js"))];
  return require(path.join(raiz,"js","engine.js"));
}

test("o problema existe: dias de um curso fazem o outro começar no meio",()=>{
  // é o teste que justifica a confirmação. Se um dia ele falhar porque o
  // vínculo deixou de ser posicional, a confirmação pode ser revista.
  const st={prefeitura:"cproRAnbima",inicio:"2026-11-02",prova:"2027-06-01",horasDia:1,
    diasLivres:[0],dias:{},extrasPorDia:{},questoes:{},exDias:{},ordemPlano:"recomendada"};
  let E=engine(st);
  let d=E.parseDate("2026-11-03"), n=0;
  while(n<10){
    const k=E.fmt(d), tops=E.getTopicosDiaBase(k);
    if(tops.length){ st.dias[k]={percepcao:"alta",estrelas:5,
      topicosFix:tops.map(t=>({mat:t.mat,top:t.top,peso:t.peso}))}; n++; }
    d.setDate(d.getDate()+1);
  }
  st.prefeitura="gestaoPatrimonio";
  E=engine(st);
  const seq=E.getSequenciaTopicos().map(t=>t.top);
  let x=E.parseDate("2026-11-20"), primeiro=null;
  for(let i=0;i<60&&!primeiro;i++){
    const k=E.fmt(x);
    E.getTopicosDiaBase(k).forEach(t=>{ if(!primeiro&&seq.includes(t.top)) primeiro=t.top; });
    x.setDate(x.getDate()+1);
  }
  assert.ok(seq.indexOf(primeiro)>0,
    "com dias do curso antigo, o curso novo não começa no primeiro tópico");
});

test("zerar os dias não basta: o início também precisa sair do passado",()=>{
  const E=engine({prefeitura:"gestaoPatrimonio",inicio:"2026-11-02",prova:"2027-03-31",
    horasDia:1,diasLivres:[0],dias:{},extrasPorDia:{},questoes:{},exDias:{},ordemPlano:"recomendada"});
  const seq=E.getSequenciaTopicos().map(t=>t.top);
  const hoje=E.getTopicosDiaBase("2026-11-28").map(t=>t.top);
  assert.ok(hoje.length&&seq.indexOf(hoje[0])>0,
    "com início no passado, hoje já cai adiante do primeiro tópico");
});

test("com dias zerados E início em hoje, o curso abre no primeiro tópico",()=>{
  const E=engine({prefeitura:"gestaoPatrimonio",inicio:"2026-11-28",prova:"2027-03-31",
    horasDia:1,diasLivres:[0],dias:{},extrasPorDia:{},questoes:{},exDias:{},ordemPlano:"recomendada"});
  const seq=E.getSequenciaTopicos().map(t=>t.top);
  let x=E.parseDate("2026-11-28"), primeiro=null;
  for(let i=0;i<10&&!primeiro;i++){
    const t=E.getTopicosDiaBase(E.fmt(x));
    if(t.length) primeiro=t[0].top;
    x.setDate(x.getDate()+1);
  }
  assert.equal(primeiro,seq[0],"o primeiro dia de conteúdo traz o primeiro tópico");
});

test("salvar com outro curso e dias registrados abre a confirmação",()=>{
  const c=corpo("iniciarBússola");
  assert.ok(/editKey!==STATE\.prefeitura/.test(c),"precisa comparar o curso escolhido com o atual");
  assert.ok(/Object\.keys\(STATE\.dias\|\|\{\}\)\.length/.test(c),
    "sem dia registrado não há o que avisar, e o aviso seria ruído");
  assert.ok(/abrirModalTrocaCurso\(editKey\)/.test(c),"abre o modal");
  assert.ok(/!_trocaCursoOk/.test(c),"a confirmação precisa de uma saída, senão o salvar nunca acontece");
});

test("confirmar começa um plano novo, sem herdar nada do curso anterior",()=>{
  /* Desde o cronograma vivo (27/12/2026) quem zera é _zerarPlano, chamada por
     iniciarBússola quando o curso escolhido é outro. */
  const c=corpo("confirmarTrocaCurso");
  assert.ok(/_trocaCursoOk=true;/.test(c)&&/finally/.test(c),"a flag precisa voltar a false mesmo se o salvar falhar");
  assert.ok(/novo=!STATE\.inicio\|\|editKey!==STATE\.prefeitura/.test(corpo("iniciarBússola")),"curso diferente é plano novo");
  const z=corpo("_zerarPlano");
  for(const x of ["STATE.dias={}","STATE.agenda={}","STATE.extrasPorDia={}","STATE.recuperacao=[]","STATE.revisoesResultados={}"]) assert.ok(z.includes(x),x);
  assert.ok(/STATE\.inicio=primeiroDiaDeEstudo\(hoje/.test(z),"o início nunca fica no passado");
  assert.ok(!/STATE\.questoes=/.test(z)&&!/notasSemana/.test(z),"histórico de exercícios e anotações não são cronograma e ficam");
});

test("o modal existe, tem as duas saídas e diz o que se perde",()=>{
  assert.ok(/id="trocaCursoModal"/.test(html),"modal no index.html");
  assert.ok(/data-action="confirmarTrocaCurso"/.test(html),"botão de seguir");
  assert.ok(/data-action="cancelarTrocaCurso"/.test(html),"botão de voltar");
  for(const a of ["confirmarTrocaCurso:()=>confirmarTrocaCurso()","cancelarTrocaCurso:()=>cancelarTrocaCurso()"])
    assert.ok(ui.includes(a),"ação não registrada: "+a);
  const c=corpo("abrirModalTrocaCurso");
  assert.ok(/estrelas e os dias marcados/.test(c),
    "o aviso precisa nomear o que será perdido");
  assert.ok(/openSetupModal\(\)/.test(corpo("cancelarTrocaCurso")),
    "cancelar devolve o aluno à configuração, e não a uma tela vazia");
});

test("apagar o histórico de exercícios é opção, e nasce desmarcada",()=>{
  // o app não destrói dado do aluno sem ele pedir. A opção existe por dois
  // motivos medidos: espaço (216 KB para um banco inteiro respondido, 99%
  // do documento do Firestore, cujo limite de 1 MB não aumenta em plano
  // pago) e o filtro "ainda não respondi", que fica inútil para quem
  // reinicia o curso querendo refazê-lo.
  assert.ok(/id="chkApagarHist"/.test(html),"caixa na confirmação de reiniciar");
  assert.ok(/chkApagarHistTroca/.test(ui),"e na confirmação de trocar de curso");
  assert.ok(/if\(chk\) chk\.checked=false;/.test(corpo("confirmarReinicio")),
    "precisa nascer desmarcada a cada abertura, e não guardar a escolha anterior");
  const a=corpo("_apagarHistoricoSeMarcado");
  assert.ok(/if\(!c\|\|!c\.checked\) return false;/.test(a),"sem marcar, não apaga nada");
  assert.ok(/apagarHistoricoExercicios\("sempre"\)/.test(a),
    "reusa o caminho que já existe em Exercícios, em vez de apagar à mão");
  assert.ok(/_apagarHistoricoSeMarcado\("chkApagarHist"\)/.test(corpo("reiniciarCompleto")),
    "o reiniciar precisa consultar a caixa");
  assert.ok(/_apagarHistoricoSeMarcado\("chkApagarHistTroca"\)/.test(corpo("confirmarTrocaCurso")),
    "a troca de curso também");
});

test("a caixa some quando não há histórico, e mostra o tamanho quando há",()=>{
  const c=corpo("confirmarReinicio");
  assert.ok(/row\.style\.display=_temHistorico\(\)\?"flex":"none"/.test(c),
    "oferecer apagar o que não existe é ruído");
  assert.ok(/_rotuloHistorico\(\)/.test(c),"o aluno precisa ver o tamanho para decidir");
  assert.ok(/JSON\.stringify\(STATE\.questoes\|\|\{\}\)\.length\/1024/.test(corpo("_histKB")),
    "o tamanho é medido, e não estimado");
});
