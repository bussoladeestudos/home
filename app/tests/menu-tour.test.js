/* Menu, barra do topo e tour (27/12/2026).
   Rodar: node --test tests/menu-tour.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const ler=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8").replace(/\r\n/g,"\n");
const html=ler("index.html"), ui=ler("js/ui.js"), css=ler("css/app.css"), state=ler("js/state.js"), pomo=ler("js/pomodoro.js");
const menu=html.slice(html.indexOf('<aside class="sidebar"'),html.indexOf("</aside>")), topo=html.slice(html.indexOf('<header class="topbar">'),html.indexOf("</header>"));
const TOUR=ui.slice(ui.indexOf("const TOUR_STEPS=["),ui.indexOf("];\n",ui.indexOf("const TOUR_STEPS=["))+3);
const passos=vm.runInNewContext(TOUR.replace("const TOUR_STEPS=","TOUR_STEPS="));
test("o menu começa em Hoje e tem cinco lugares",()=>{
  assert.deepEqual([...menu.matchAll(/id="nav-(\w+)" data-action="navTo"/g)].map(m=>m[1]).slice(0,5),["hoje","cronograma","questoes","materias","dashboard"]);
});
test("todo item do menu leva a uma página que existe",()=>{
  for(const m of menu.matchAll(/data-page="(\w+)"/g)) assert.ok(html.includes(`id="page-${m[1]}"`),m[1]);
});
test("Material de Estudos saiu inteiro",()=>{ assert.doesNotMatch(html+ui,/page-loja|nav-loja|"loja"|Material de Estudos/); });
test("nada no topo e no menu parece botão sem fazer nada, e nada usa emoji",()=>{
  for(const t of (topo+menu).match(/<[a-z]+ [^>]*role="button"[^>]*>|<button[^>]*>/g)) assert.match(t,/data-action=/,t);
  assert.doesNotMatch(topo+menu,/\p{Extended_Pictographic}|topbarNotif/u);
  assert.doesNotMatch(state.slice(state.indexOf("function _syncStatus"),state.indexOf("AVISO VISIVEL")),/☁|⟳|⚠/); assert.doesNotMatch(pomo.slice(pomo.indexOf("function _pomoRender"),pomo.indexOf("Painel flutuante")),/⏱/);
});
test("Sair fica escrito dentro da conta, e só ali",()=>{
  assert.equal((html.match(/data-action="fazerLogout"/g)||[]).length,1); assert.match(menu.slice(menu.indexOf("nav-mais-lista")),/data-action="fazerLogout"[\s\S]*?>Sair</);
});
test("cada passo do tour aponta para algo que existe",()=>{
  assert.ok(passos.length>=5);
  for(const p of passos) for(const s of p.alvo.split(",").map(x=>x.trim())){
    const id=s.match(/^#([\w-]+)$/), cls=[...s.matchAll(/\.([\w-]+)/g)].map(m=>m[1]);
    if(id) assert.ok(html.includes(`id="${id[1]}"`)||pomo.includes(`"${id[1]}"`),s); else assert.ok(cls.length&&cls.every(c=>(html+ui).includes(c)),s);
    if(p.menu) assert.ok(menu.includes(id?`id="${id[1]}"`:cls[0]),s+" precisa estar no menu");
  }
});
test("o tour conta só os passos que vai mostrar, e termina marcando que foi visto",()=>{
  const els={}, el=id=>els[id]=els[id]||{id,style:{},textContent:"",innerHTML:"",classList:{contains:()=>false,toggle(){},add(){},remove(){}},focus(){},getClientRects:()=>[1],getBoundingClientRect:()=>({top:10,left:10,right:60,bottom:60}),scrollIntoView(){},offsetWidth:300,offsetHeight:150};
  let visto=0; const some=".hj-coach";
  const c=vm.createContext({STATE:{pagina:"hoje"},navTo(){},closeSidebarMobile(){},markOnboardDone(){visto++;},window:{innerWidth:1366,innerHeight:768,addEventListener(){},removeEventListener(){},scrollTo(){}},
    document:{activeElement:null,body:{classList:{add(){},remove(){}}},getElementById:el,querySelectorAll:s=>s===some?[]:[el(s)],addEventListener(){},removeEventListener(){}}});
  vm.runInContext(ui.slice(ui.indexOf("const TOUR_STEPS=["),ui.indexOf("function reverTour")),c);
  c.startTour(); const n=passos.length-1; assert.equal(els.tourStepLabel.textContent,"1 de "+n); assert.equal(els.tourPrevBtn.style.display,"none");
  for(let i=1;i<n;i++) c.tourNext(); assert.equal(els.tourStepLabel.textContent,n+" de "+n); assert.equal(els.tourNextBtn.textContent,"Começar"); assert.equal(visto,0);
  c.tourNext(); assert.equal(visto,1); assert.equal(els.tourCard.style.display,"none");
});
test("nenhum texto do tour ou do menu usa travessão",()=>{ assert.doesNotMatch(TOUR+menu+topo,/—/); });
test("o cronômetro é laranja e os avisos do menu também, com letra legível",()=>{
  assert.match(css,/\.pomo-pill\{[^}]*background:#E8943A; color:#2A1B06/); assert.match(css,/\.nav-badge\{[^}]*background:#FF5E3A; color:#2B1409/);
});
test("a barra do topo tem o mesmo verde do menu lateral",()=>{
  assert.match(css,/\.topbar\{[^}]*background:var\(--g-800\) \}/); assert.match(css,/\.sidebar\{[^}]*background:var\(--g-800\)/); assert.doesNotMatch(css,/\.sidebar-brand\{[^}]*background/);
});
test("tela nova começa do alto",()=>{ assert.match(ui,/if\(STATE\.pagina!==pg\) window\.scrollTo\(\{top:0,behavior:"instant"\}\);/); });
