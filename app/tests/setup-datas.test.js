/* Datas do assistente de configuração (28/11/2026).

   Três comportamentos foram pedidos pelo dono e cada um tem uma armadilha:

   1. O campo de início vinha com a data salva, de meses atrás, e o seletor
      de data abria naquele mês. Agora quem é NOVO começa em hoje. Quem já
      tem plano continua vendo a data salva, de propósito: o vínculo entre
      dia e tópico é posicional, então mudar o início remonta o cronograma
      e esvazia todo dia anterior à data nova. Para esse caso existe o botão
      "começar hoje", que torna a troca deliberada.
   2. A data de conclusão vem preenchida pela projeção da própria Bússola
      enquanto o aluno não digitar a dele (_provaAuto).
   3. Prazo mais curto que a projeção não é erro: a dica passa a oferecer
      primeiro as saídas que MANTÊM a data escolhida (mais carga, menos
      descanso) e só depois a de adiar.

   Rodar: node --test tests/setup-datas.test.js */
const test=require("node:test");
const assert=require("node:assert");
const fs=require("fs"), path=require("path");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const html=read("index.html"), ui=read("js/ui.js"), css=read("css/app.css");
/* Os comentários deste projeto citam nomes de função de propósito ("fmt() e
   não toISOString()"). Testar presença de texto sem tirar comentário antes
   faz o teste acusar a própria explicação. */
const semComentarios=t=>t.replace(/\/\*[\s\S]*?\*\//g,"").replace(/^\s*\/\/.*$/gm,"");
const corpo=(nome)=>{
  const m=ui.match(new RegExp("function "+nome+"\\([^)]*\\)\\{([\\s\\S]*?)\\n\\}"));
  assert.ok(m,nome+" não encontrada em ui.js");
  return semComentarios(m[1]);
};

test("quem é novo começa em hoje; quem já tem plano mantém a data salva",()=>{
  const c=corpo("openSetupModal");
  assert.ok(/inputInicio"\)\.value=STATE\.inicio\|\|_hoje/.test(c),
    "o campo precisa cair em hoje só quando não há data salva");
  assert.ok(!/inputInicio"\)\.value=_hoje\b/.test(c),
    "não pode forçar hoje por cima de um cronograma existente: remontaria o plano");
});

test("a data de hoje sai de fmt(), e não de toISOString()",()=>{
  // toISOString devolve UTC: depois das 21h no Brasil daria o dia seguinte
  const c=corpo("openSetupModal");
  assert.ok(/const _hoje=fmt\(new Date\(\)\)/.test(c),"use fmt(), que é data local");
  assert.ok(!/toISOString/.test(c),"toISOString no setup erra o dia por fuso");
  assert.ok(/fmt\(new Date\(\)\)/.test(corpo("inicioHoje")),"o botão hoje também");
});

test('o botão "começar hoje" existe, tem ação e só aparece para quem já tem plano',()=>{
  assert.ok(/id="btnInicioHoje"[^>]*data-action="inicioHoje"/.test(html),
    "o botão precisa estar no index.html ligado ao handler");
  assert.ok(/inicioHoje:\(\)=>inicioHoje\(\)/.test(ui),"inicioHoje precisa estar em ACTIONS");
  const c=corpo("openSetupModal");
  assert.ok(/btnHoje\.hidden=!\(hasInicio&&STATE\.inicio!==_hoje\)/.test(c),
    "escondido para quem é novo (o campo já vem com hoje) e quando a data salva já é hoje");
  assert.ok(/#btnInicioHoje\[hidden\]\s*\{\s*display:none/.test(css),
    "display:block precisa de regra para o atributo hidden continuar valendo");
});

test("o botão fica na etapa 2, junto do campo que ele muda",()=>{
  const m=html.match(/<section class="setup-etapa[^"]*" data-etapa="2"[\s\S]*?<\/section>/);
  assert.ok(m,"etapa 2 não encontrada");
  assert.ok(/id="btnInicioHoje"/.test(m[0]),"o atalho pertence à etapa da rotina");
});

test("a data de conclusão vem da projeção enquanto o aluno não digitar a dele",()=>{
  const c=corpo("atualizarPrazoSetup");
  assert.ok(/if\(_provaAuto\)\{[\s\S]*?provaEl\.value=r\.provaSugerida/.test(c),
    "com _provaAuto ligado, o campo recebe a data projetada");
  assert.ok(/_provaAuto=!STATE\.prova/.test(corpo("openSetupModal")),
    "quem já salvou uma data manda nela: _provaAuto nasce desligado");
  assert.ok(/function provaManual\(\)\{ _provaAuto=false/.test(ui),
    "digitar a própria data desliga a sugestão");
  assert.ok(/data-change="provaManual"/.test(html),"o campo precisa avisar quando é editado");
});

test("prazo curto oferece carga e descanso ANTES de oferecer adiar",()=>{
  const c=corpo("atualizarPrazoSetup");
  const i=c.indexOf('data-action="usarHorasSugeridas"');
  const j=c.indexOf('data-action="zerarDiasDescanso"');
  const k=c.indexOf("saidas.push(btn)");
  assert.ok(i>0,"falta a saída de aumentar as horas");
  assert.ok(j>0,"falta a saída de abrir mão do descanso");
  assert.ok(k>i&&k>j,"adiar a data é a última saída, não a primeira");
  assert.ok(/usarHorasSugeridas:d=>usarHorasSugeridas\(d\.h\)/.test(ui),"ação não registrada");
  assert.ok(/zerarDiasDescanso:\(\)=>zerarDiasDescanso\(\)/.test(ui),"ação não registrada");
});

test("só oferece uma carga que o seletor de horas realmente tem",()=>{
  const c=corpo("atualizarPrazoSetup");
  assert.ok(/cob\.horasNecessarias<=6/.test(c),
    "o seletor vai até 6h: acima disso a sugestão seria impossível de aplicar");
  assert.ok(/\[\.\.\.el\.options\]\.some\(o=>o\.value===alvo\)/.test(corpo("usarHorasSugeridas")),
    "o handler também confere a opção antes de aplicar");
});

test("medir a cobertura pelo formulário não pode sujar o STATE",()=>{
  // o mesmo truque do iniciarBússola: aplica, mede e DESFAZ. Sem o desfazer,
  // abrir as configurações já reescreveria o plano do aluno.
  const c=corpo("calcCoberturaDoFormulario");
  assert.ok(/const prev=\{inicio:STATE\.inicio/.test(c),"precisa guardar o estado anterior");
  assert.ok(/Object\.assign\(STATE,prev\)/.test(c),"precisa restaurar o estado");
  const medir=c.indexOf("calcCoberturaEdital()");
  const desfaz=c.indexOf("Object.assign(STATE,prev)");
  assert.ok(medir>0&&desfaz>medir,"o desfazer vem depois da medição");
  assert.ok(!/save\(\)/.test(c),"medir não grava nada");
});

test("mexer na dica mexe na altura da etapa",()=>{
  const c=corpo("atualizarPrazoSetup");
  assert.ok(/ajustarAlturaSetup\(\)/.test(c),
    "o palco tem altura em pixel: sem isso a dica nova fica cortada");
});
