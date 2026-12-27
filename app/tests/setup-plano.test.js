/* Configuração (27/12/2026): o aluno marca dias e tempo, e o plano aparece
   montado antes de salvar. Roda as funções de verdade, com o motor real.

   Rodar: node --test tests/setup-plano.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const raiz=path.join(__dirname,".."), read=f=>fs.readFileSync(path.join(raiz,f),"utf8").replace(/\r\n/g,"\n");
const ui=read("js/ui.js"), motor=read("js/engine.js"), index=read("index.html");
global.window={}; require(path.join(raiz,"editais.js")); const EDITAIS=global.window.EDITAIS_DATA;
const fonte=n=>{ const m=ui.match(new RegExp("^function "+n+"\\(.*\\}\\n","m"))||ui.match(new RegExp("^function "+n+"\\([\\s\\S]*?\\n\\}\\n","m")); assert.ok(m,n+" não encontrada"); return m[0]; };
const FN=["_provaDoFormulario","_editalDoFormulario","_simularFormulario","_dataPlano","renderPlanoSetup","setupSaida","_rotuloHoras","renderRotinaSetup","toggleDow","escolherHoras","validarEtapaSetup","iniciarBússola","_aceitarPrazo","_zerarPlano","reiniciarCompleto","_dm","_refocar"];
function tela(hoje,estado){
  const el={}, avisos=[]; let salvou=0;
  const D=class extends Date{ constructor(...a){ super(...(a.length?a:[hoje+"T12:00:00"])); } };
  const no=()=>({innerHTML:"",textContent:"",value:"",style:{},hidden:false,classList:{add(){},remove(){}},focus(){},setAttribute(){}});
  const c=vm.createContext({Date:D,console,EDITAIS,QUESTOES:{},setTimeout(){},document:{getElementById:id=>el[id]||(el[id]=no()),querySelector:()=>null},
    ajustarAlturaSetup(){},showToast:t=>avisos.push(t),save(){salvou++;},renderTudo(){},navTo(){},irEtapaSetup(n){c.etapa=n;},abrirModalTrocaCurso(k){c.troca=k;},onboardDone:()=>true,cancelarReinicio(){},_apagarHistoricoSeMarcado:()=>false});
  c.STATE=Object.assign({prefeitura:"",inicio:null,prova:null,horasDia:3,diasLivres:[],dias:{},agenda:{},extrasPorDia:{},questoes:{},exDias:{},nome:""},estado||{});
  vm.runInContext(motor,c);
  vm.runInContext('let _prefSelecionada="cproRAnbima",_prefEscolhida=true,_trocaCursoOk=false,_setupNavegavel=false,_confirmReinicio=false;'+ui.match(/^let _dowSelected=\[\], _horasSel=0;\n/m)[0]+ui.match(/^const _SETUP_HORAS=.*\n/m)[0]+FN.map(fonte).join(""),c);
  const run=s=>vm.runInContext(s,c);
  return {c,el,avisos,run,get salvou(){return salvou;},rotina(livres,h){ run(`_dowSelected=${JSON.stringify(livres)};_horasSel=${h}`); return this; },plano(p){ run('document.getElementById("inputProva")').value=p||""; run("renderPlanoSetup()"); return el.setupPlano.innerHTML; }};
}
test("o tempo vai de 30 em 30 minutos, de 30 min a 6h",()=>{
  const t=tela("2026-12-27"); t.run("renderRotinaSetup()"); const h=[...t.el.horasGrid.innerHTML.matchAll(/data-h="([\d.]+)"[^>]*>([^<]+)</g)].map(m=>[+m[1],m[2]]);
  assert.equal(h.length,12); h.forEach(([v],i)=>assert.equal(v,(i+1)/2)); assert.deepEqual(h.slice(0,4).map(x=>x[1]),["30 min","1h","1h30","2h"]);
});
test("o aluno marca os dias em que estuda, e a segunda vem primeiro",()=>{
  const t=tela("2026-12-27").rotina([0,1,2,3,4,5,6],0); t.run("toggleDow(1);toggleDow(3);toggleDow(5)");
  assert.deepEqual([...t.run("_dowSelected")],[0,2,4,6]); const h=t.el.dowGrid.innerHTML; assert.equal((h.match(/su-op on/g)||[]).length,3); assert.ok(h.indexOf(">Seg<")<h.indexOf(">Dom<"));
  assert.equal(t.run("validarEtapaSetup(2)"),false,"falta o tempo"); t.run("escolherHoras(1)"); assert.equal(t.run("validarEtapaSetup(2)"),true);
  t.run("toggleDow(1)"); assert.equal(t.run("validarEtapaSetup(2)"),false,"menos de 3 dias não monta plano");
});
test("sem data: começa no próximo dia de estudo e diz a partir de quando marcar a prova",()=>{
  const h=tela("2026-12-27").rotina([0],1).plano(); assert.match(h,/Seu plano está montado/); assert.match(h,/amanhã, 28\/12/); assert.match(h,/Termina os 125 tópicos<\/span><b>13\/04/); assert.match(h,/a partir de<\/span><b>21\/04/);
});
test("com data que cabe: mostra Revisão Geral e a folga",()=>{ const h=tela("2026-12-27").rotina([0],1).plano("2027-05-15"); assert.match(h,/Revisão Geral<\/span><b>08\/05/); assert.match(h,/Prova, 32 dias depois do conteúdo/); });
test("com data que não cabe: diz quanto fica de fora, e cada saída resolve mesmo",()=>{
  for(const tipo of ["horas","prova"]){ const t=tela("2026-12-27").rotina([0],1), h=t.plano("2027-03-20"); assert.match(h,/cabem 88 dos 125/); assert.match(h,/Estudar 1h30 por dia/); assert.match(h,/Mudar a prova para 21\/04/); assert.match(t.el["btnIniciarBússola"].textContent,/mesmo assim/);
    t.run(`setupSaida("${tipo}")`); assert.match(t.el.setupPlano.innerHTML,/Seu plano está montado/); assert.equal(t.el["btnIniciarBússola"].textContent,"Começar"); }
});
test("data no passado não é aceita, nem na tela nem ao salvar",()=>{ const t=tela("2026-12-27").rotina([0],1); assert.match(t.plano("2026-12-01"),/já passou/); t.run("iniciarBússola()"); assert.equal(t.salvou,0); assert.equal(t.c.STATE.inicio,null); });
test("salvar cria o plano vivo de hoje em diante, com previsão quando não há data",()=>{
  const t=tela("2026-12-27").rotina([0],1); t.plano(); t.run("iniciarBússola()"); const S=t.c.STATE; assert.equal(S.plano,"vivo"); assert.equal(S.inicio,"2026-12-28"); assert.equal(S.provaAuto,true); assert.equal(S.prova,"2027-04-21"); assert.equal(S.horasDia,1); assert.ok(t.salvou);
});
test("ver o plano antes de salvar não muda nada no aluno",()=>{ const t=tela("2026-12-27").rotina([0,6],2), a=JSON.stringify(t.c.STATE); t.plano("2027-05-15"); t.plano(); assert.equal(JSON.stringify(t.c.STATE),a); });
test("quem já tem plano muda a rotina sem perder o que estudou",()=>{
  const t=tela("2026-12-27").rotina([0],1); t.plano("2027-06-19"); t.run("iniciarBússola()"); const S=t.c.STATE;
  S.dias["2026-12-28"]={percepcao:"alta"}; S.agenda={"2026-12-26":{t:"conteudo",p:1,c:0}}; S.inicio="2026-12-25"; S.dias["2026-12-26"]={topicosFix:t.run("getSequenciaTopicos().slice(0,2)"),estrelasList:{0:4,1:5},percepcoes:{0:"media",1:"alta"},percepcao:"media",estrelas:4}; delete S.dias["2026-12-28"];
  t.rotina([],1.5); assert.match(t.plano("2027-06-19"),/2 de 125/); t.run("iniciarBússola()"); assert.equal(S.inicio,"2026-12-25"); assert.equal(S.horasDia,1.5); assert.ok(S.dias["2026-12-26"]); assert.equal(t.run("resumoDoPlano().estudados"),2);
});
test("trocar de curso com dias registrados pede confirmação antes",()=>{ const t=tela("2026-12-27",{prefeitura:"cpaAnbima",inicio:"2026-12-01",plano:"vivo",dias:{"2026-12-02":{percepcao:"alta"}}}).rotina([0],1); t.plano(); t.run("iniciarBússola()"); assert.equal(t.c.troca,"cproRAnbima"); assert.equal(t.salvou,0); });
test("recomeçar do zero sai do dia de hoje e respeita a data da prova",()=>{ const t=tela("2026-12-27").rotina([0],1); t.plano("2027-06-19"); t.run("iniciarBússola()"); t.c.STATE.dias={"2026-12-26":{percepcao:"alta"}}; t.c.STATE.revisoesResultados={x:1}; t.run("reiniciarCompleto()"); const S=t.c.STATE; assert.equal(Object.keys(S.dias).length,0); assert.equal(S.inicio,"2026-12-28"); assert.equal(S.prova,"2027-06-19"); assert.equal(Object.keys(S.revisoesResultados).length,0); });
test("o aviso de dias perdidos e o de cobertura em pop-up não existem mais",()=>{ assert.doesNotMatch(index,/recoveryModal|coberturaModal/); assert.doesNotMatch(ui,/checkRecovery|redistribuirTopicos/); });
test("nomes dos cursos sem travessão",()=>{ Object.values(EDITAIS).forEach(e=>[e.nome,...(e.cargos||[])].forEach(n=>assert.doesNotMatch(n,/—/))); });
