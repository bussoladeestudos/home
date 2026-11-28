/* Integridade dos editais e da Formação em Gestão de Patrimônio (28/11/2026).
   Roda com:  node --test tests/editais-formacao.test.js   na pasta app/

   Os três primeiros testes valem para QUALQUER edital, presente ou futuro:
   peso que não soma 100 estraga a distribuição do simulado, matéria sem
   tópico quebra o cronograma em silêncio, e receita de ordem que não fecha
   faz o engine devolver a ordem antiga sem avisar ninguém. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');

function editais(){
  const ctx=vm.createContext({window:{}});
  vm.runInContext(fs.readFileSync(path.join(root,'editais.js'),'utf8'),ctx);
  return JSON.parse(JSON.stringify(ctx.window.EDITAIS_DATA));
}
function freshEngine(state,eds){
  global.STATE=state; global.EDITAIS=eds;
  delete require.cache[require.resolve(path.join(root,'js','engine.js'))];
  return require(path.join(root,'js','engine.js'));
}
const FORM='gestaoPatrimonio';
const AREAS=['Macroeconomia','Gestão de carteiras','Renda fixa avançada',
  'Mercado internacional','Gestão de riscos','Planejamento sucessório',
  'Tributação patrimonial','Finanças comportamentais','Negociação avançada'];

test('todo edital tem pesos somando 100',()=>{
  for(const [key,ed] of Object.entries(editais())){
    const soma=ed.materias.reduce((a,m)=>a+m.peso,0);
    assert.equal(soma,100,key+' soma '+soma);
  }
});

test('toda matéria declarada tem lista de tópicos não vazia',()=>{
  for(const [key,ed] of Object.entries(editais())){
    for(const m of ed.materias){
      const tops=ed.topicos[m.nome];
      assert.ok(Array.isArray(tops)&&tops.length,key+': matéria sem tópicos -> '+m.nome);
    }
    const sobrando=Object.keys(ed.topicos).filter(n=>!ed.materias.some(m=>m.nome===n));
    assert.deepEqual(sobrando,[],key+': tópicos de matéria que não existe');
  }
});

test('toda receita do ORDEM_RECOMENDADA fecha contra o editais.js real',()=>{
  const eds=editais();
  const E=freshEngine({prefeitura:FORM,inicio:'2026-02-02',prova:'2026-12-31',
    horasDia:2,diasLivres:[0],dias:{},extrasPorDia:{}},eds);
  for(const key of Object.keys(E.ORDEM_RECOMENDADA)){
    assert.ok(eds[key],'receita para edital inexistente: '+key);
    const total=Object.values(eds[key].topicos).flat().length;
    const Ek=freshEngine({prefeitura:key,inicio:'2026-02-02',prova:'2026-12-31',
      horasDia:2,diasLivres:[0],dias:{},extrasPorDia:{},ordemPlano:'recomendada'},eds);
    const seq=Ek.getSequenciaTopicos();
    assert.equal(seq.length,total,key+': a sequência perdeu tópicos');
    const vistos=new Set(seq.map(t=>t.mat+'||'+t.top));
    assert.equal(vistos.size,total,key+': tópico repetido na sequência');
  }
});

test('a Formação nasce como formação, e não como certificação',()=>{
  const ed=editais()[FORM];
  assert.ok(ed,'edital da formação não está no editais.js');
  assert.equal(ed.grupo,'Formações');
  assert.equal(ed.tipo,'formacao');
  // pesoTipo planejamento faz a tela dizer "Prioridade de estudo" em vez de
  // "Peso", e esconder a conta de questões por matéria: não há prova oficial.
  assert.equal(ed.pesoTipo,'planejamento');
  // sem dataProva o aluno define a data, que aqui é a meta de conclusão
  assert.equal(ed.dataProva,undefined);
  assert.deepEqual(ed.materias.map(m=>m.nome),AREAS);
  assert.deepEqual(ed.materias.map(m=>m.peso),[12,11,11,11,11,11,11,11,11]);
  // Programa enxuto (28/11/2026): os tópicos são a coluna "Conteúdo" da
  // tabela do dono, e não uma grade expandida. 28 tópicos, 14 h a 30 min.
  assert.deepEqual(ed.materias.map(m=>ed.topicos[m.nome].length),[4,4,3,3,4,4,2,2,2]);
  assert.equal(Object.values(ed.topicos).flat().length,28);
});

test('a ordem da Formação é a pedagógica, área por área',()=>{
  const eds=editais();
  const E=freshEngine({prefeitura:FORM,inicio:'2026-02-02',prova:'2026-12-31',
    horasDia:2,diasLivres:[0],dias:{},extrasPorDia:{},ordemPlano:'recomendada'},eds);
  const seq=E.getSequenciaTopicos();
  const blocos=[];
  seq.forEach(t=>{ if(blocos[blocos.length-1]!==t.mat) blocos.push(t.mat); });
  assert.deepEqual(blocos,AREAS,'cada área tem de vir inteira, na ordem definida');
});

test('o 12 fica na primeira área, para o fallback por peso não inverter a ordem',()=>{
  const eds=editais();
  const E=freshEngine({prefeitura:FORM,inicio:'2026-02-02',prova:'2026-12-31',
    horasDia:2,diasLivres:[0],dias:{},extrasPorDia:{}},eds);   // sem ordemPlano
  const seq=E.getSequenciaTopicos();
  assert.equal(seq[0].mat,AREAS[0],'sem a receita, a ordem por peso ainda começa certo');
  assert.equal(seq.length,28);
});

test('o cronograma da Formação cobre as nove áreas no prazo',()=>{
  const eds=editais();
  const E=freshEngine({prefeitura:FORM,inicio:'2026-02-02',prova:'2026-12-31',
    horasDia:1,diasLivres:[0],dias:{},extrasPorDia:{},ordemPlano:'recomendada'},eds);
  const cob=E.calcCoberturaEdital();
  assert.equal(cob.total,28);
  assert.equal(cob.faltam,0);
  assert.equal(cob.cobre,true);
  // 28 tópicos a 30 min dão 14 h de conteúdo
  assert.equal(E.calcPrazoConteudo().total,28);
});

test('nada no edital da Formação usa travessão',()=>{
  const bruto=fs.readFileSync(path.join(root,'editais.js'),'utf8');
  const i=bruto.indexOf('"'+FORM+'"');
  assert.ok(i>0);
  assert.equal(bruto.slice(i).includes('\u2014'),false,'travessão é proibido no sistema');
});
