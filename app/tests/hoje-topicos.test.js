const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ui=fs.readFileSync(path.join(__dirname,'../js/ui.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../css/app.css'),'utf8');
const index=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function setup(){const calls=[];const c=vm.createContext({MIN_POR_TOPICO_H:.5,_vivo:()=>false,STATE:{dias:{dia:{estrelasList:{0:4},lidosList:{0:true,1:true}}}},esc:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),nivelToStars:()=>0,_btnConteudo:(m,t,r)=>{calls.push(t);return `<button>${r}</button>`},_btnAula:()=>'',getTopicosDiaBase:()=>[{mat:'A',top:'a'},{mat:'B',top:'b'},{mat:'B',top:'c'}],setStarTopico:(...v)=>calls.push(v),renderHoje:()=>calls.push('render')});vm.runInContext(ui.slice(ui.indexOf('function renderTopicosHoje(')),c);c._hojeMostrarFecho=()=>{};return {c,calls,run:s=>vm.runInContext(s,c)};}
/* A tela Hoje passou por quatro formas em 27/12/2026. A primeira listava sem
   hierarquia; a segunda inflou um topico num cartao grande e escondeu o
   resto; a terceira foi a lista equilibrada; a quarta, que e esta e o dono
   aprovou em imagem, e a trilha: o numero do topico vira um visto quando ele
   e concluido. A assercao de que nao existe hj-agora nem hj-depois barra a
   volta da segunda. O que nunca mudou, e segue travado, e a avaliacao
   independente por indice do dia. */
const lista='renderTopicosHoje("dia",getTopicosDiaBase())';
const itens=html=>html.split('<article').slice(1);

test('a lista mostra todos os tópicos do dia, com avaliação independente',()=>{
  const h=setup(),html=h.run(lista);
  for(const t of ['a','b','c']) assert.ok(html.includes('hj-item-tit">'+t+'<'));
  assert.equal((html.match(/data-action="setStarHojeTopico"/g)||[]).length,15,'uma linha de cinco estrelas por tópico');
  for(const i of [0,1,2]) assert.ok(html.includes(`data-ti="${i}"`));
  assert.deepEqual(h.calls,['a','b','c'],'cada tópico monta o próprio botão de conteúdo');
});
test('concluído é quem tem nota: visto no lugar do número, e só nele',()=>{
  const [a,b,c]=itens(setup().run(lista));
  assert.match(a,/^ class="hj-item feito"/); assert.match(a,/<svg/); assert.match(a,/>Concluído</); assert.match(a,/Rever a aula/);
  assert.match(b,/^ class="hj-item prox lido"/,'o índice 1 é o primeiro sem confiança e já foi aberto');
  assert.doesNotMatch(b,/<svg/,'abrir a aula não conclui: sem visto'); assert.match(b,/>Lido</); assert.match(b,/hj-marca" aria-hidden="true">2</);
  assert.match(c,/^ class="hj-item"/); assert.match(c,/Ler o conteúdo/);
});
test('nenhum tópico é inflado nem escondido',()=>{
  const html=setup().run(lista);
  assert.ok(!html.includes('hj-agora'),'nada de cartão inflado: a lista é de itens iguais');
  assert.ok(!html.includes('hj-depois'),'e nada fica escondido atrás de recolhível');
});
test('a matéria só aparece na linha quando o dia mistura matérias',()=>{
  const h=setup();
  assert.equal((h.run(lista).match(/hj-item-mat"/g)||[]).length,3);
  assert.ok(!h.run('renderTopicosHoje("dia",[{mat:"B",top:"b"},{mat:"B",top:"c"}])').includes('hj-item-mat"'));
});
test('só anima o que acabou de ser concluído, e nada na primeira vez',()=>{
  const h=setup();
  assert.equal(h.run('_hojeRecem("dia",getTopicosDiaBase()).join()'),'','abrir a tela não reencena o que já estava feito');
  h.run('STATE.dias.dia.estrelasList[1]=3');
  assert.equal(h.run('_hojeRecem("dia",getTopicosDiaBase()).join()'),'1');
  assert.equal(h.run('_hojeRecem("dia",getTopicosDiaBase()).join()'),'','e não repete no desenho seguinte');
  h.run('STATE.dias.outro={estrelasList:{0:5}}');
  assert.equal(h.run('_hojeRecem("outro",getTopicosDiaBase()).join()'),'','virou o dia: começa do zero');
  const html=h.run('renderTopicosHoje("dia",getTopicosDiaBase(),[1])');
  assert.equal((html.match(/ recem"/g)||[]).length,1);
});
test('quem pede menos movimento não recebe a animação da conclusão',()=>{
  const i=css.indexOf('@media (prefers-reduced-motion:no-preference){');
  assert.ok(i>0&&css.indexOf('animation:hjVisto')>i,'a animação só existe para quem não pediu menos movimento');
  assert.equal(css.indexOf('animation:hjDisco'),css.indexOf('animation:hjDisco',i));
});
test('tópico único preserva ação existente e escapa texto',()=>{const h=setup();const html=h.run('renderTopicosHoje("dia",[{mat:"A",top:"<script>"}])');assert.ok(html.includes('&lt;script>'));assert.ok(html.includes('data-action="setStarHoje"'));});
test('avaliação usa índice do cronograma e redesenha Hoje',()=>{const h=setup();h.run('setStarHojeTopico("dia",1,5)');assert.deepEqual(h.calls,[['dia',1,5],'render']);h.run('setStarHojeTopico("dia",9,5)');assert.equal(h.calls.length,2);});
test('dia fechado mostra a conclusão e manda praticar, sem voltar para a primeira aula',()=>{
  assert.match(ui,/<div class="hj-fecho-tit">Dia concluído<\/div>/);
  assert.match(ui,/fechado\?`<button class="hj-btn" data-action="hojePraticar">Responder questões de hoje/);
  assert.ok(!ui.includes('>Começar rotina'),'abria sempre o primeiro tópico, mesmo concluído');
});
test('o app inteiro chama a fonte pelo nome que existe',()=>{
  assert.doesNotMatch(css,/font-family:[^;}]*Hanken Grotesque/);
  assert.doesNotMatch(index,/Hanken[ +]Grotesque/);
});
