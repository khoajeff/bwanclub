// Regression tests covering core chemistry, solver stability, physical ops, workbench, quant-lab, and UI fixes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const E=require('./bwan-static/engine.js');
const O=require('./bwan-static/lab-ops.js');
const S=require('./bwan-static/lab-state.js');
const Geo=require('./bwan-static/geochem.js');
const Sci=require('./bwan-static/science.js');
const Cryst=require('./bwan-static/crystallizer.js');
const {discard}=require('./bwan-static/trash.js');
const {setup}=require('./workbench-tests.cjs');

let n=0;
function check(fn){fn();n++;}
function invTotal(vs){
 const out={elements:{},charge:0,vol:0};
 for(const v of vs){
  const t=E.inventory(v);out.charge+=t.charge;out.vol+=v.vol||0;
  for(const[k,a]of Object.entries(t.elements))out.elements[k]=(out.elements[k]||0)+a;
 }
 return out;
}
function sameMatter(a,vs,label){
 const b=invTotal(vs);
 assert.ok(Math.abs(a.charge-b.charge)<1e-6,label+': charge');
 assert.ok(Math.abs(a.vol-b.vol)<1e-6,label+': vol');
 for(const k of new Set([...Object.keys(a.elements),...Object.keys(b.elements)]))
  assert.ok(Math.abs((a.elements[k]||0)-(b.elements[k]||0))<1e-5,label+': atom '+k+' ('+(a.elements[k]||0)+' vs '+(b.elements[k]||0)+')');
}

// 1. ClO- / Be2+ fallback & science.js pH accuracy
check(()=>{
 const v=E.create('base',40,0.5);v.cap=250;
 E.transfer(E.create('chlorineGas',100),v,100);
 assert.ok((v.ions.ClO||0)>1,'Cl2 + NaOH produces ClO-');
 E.transfer(E.create('silverNitrate',20,0.5),v,20);
 assert.ok((v.solid.agCl||0)>1,'AgNO3 precipitates AgCl even in presence of ClO-');
 assert.equal(v.geoNote,'ion');
 assert.equal(E.unknownStatus(v).level,'partial');

 const v2=E.create('base',40,0.5);v2.cap=250;
 E.transfer(E.create('chlorineGas',100),v2,100);
 E.transfer(E.create('copper',20,0.1),v2,20);
 assert.ok((v2.solid.cuOH2||0)>1.5,'CuSO4 precipitates Cu(OH)2 in bleach solution');

 const vBe=E.create('acid',20,0.1);vBe.cap=250;
 E.addSolid(E.create('beryllium'),vBe);
 const pHBe=E.ph(vBe);
 assert.ok(pHBe>2.5&&pHBe<5.5,'BeCl2 pH is realistic hydrolysis ('+pHBe+')');
 E.transfer(E.create('copper',10,0.1),vBe,10);
 E.transfer(E.create('base',40,0.2),vBe,40);
 assert.ok((vBe.solid.cuOH2||0)>0.9,'Be2+ does not block Cu(OH)2 precipitation');

 const pHHClO=Sci.solvePH({hypochlorous:0.1}).pH;
 assert.ok(Math.abs(pHHClO-4.26)<0.15,'0.1 M HClO pH ≈ 4.26, got '+pHHClO);
 const pHHF=Sci.solvePH({hydrofluoric:0.1}).pH;
 assert.ok(Math.abs(pHHF-2.1)<0.15,'0.1 M HF pH ≈ 2.1, got '+pHHF);
});

// 2. geochem.js singular Jacobian / duplicate polymorph & hydrate deduplication / NaN guard
check(()=>{
 const v=E.create('water',20);v.cap=250;
 const mgO=E.create('mgO');
 const before=invTotal([v,mgO]);
 E.addSolid(mgO,v);
 assert.ok((v.solid.mgOH2||0)>0.99,'MgO hydrates to Brucite cleanly');
 assert.ok(!v.solid.mgO,'Periclase fully converts to Brucite');
 assert.notEqual(v.geoNote,'failed');
 sameMatter(before,[v],'MgO hydration conservation');

 const eq1=Geo.equilibrate({totals:Geo.recipe('Periclase',0.05).totals,W:0.05,tC:25,candidates:['Periclase','Brucite'],initial:['Periclase']});
 assert.equal(eq1.converged,true,'Periclase+Brucite converges cleanly');
 assert.ok(Number.isFinite(eq1.pH));
 assert.ok((eq1.n.Brucite||0)>0.04&&!eq1.n.Periclase,'Brucite replaces Periclase');

 const eq2=Geo.equilibrate({totals:Geo.recipe('Anhydrite',0.05).totals,W:0.05,tC:25,candidates:['Anhydrite','Gypsum'],initial:['Anhydrite']});
 assert.equal(eq2.converged,true,'Anhydrite+Gypsum converges cleanly');
 assert.ok(Number.isFinite(eq2.pH));
 assert.ok((eq2.n.Gypsum||0)>0.04&&!eq2.n.Anhydrite,'Gypsum replaces Anhydrite');

 const sing=Geo.speciate({totals:Geo.recipe('Periclase',0.05).totals,W:0.05,tC:25,assemblage:['Periclase','Brucite']});
 assert.equal(sing.converged,false,'singular assemblage must never falsely report converged:true');

 const bad=Geo.speciate({totals:{'Na+':NaN},W:0.1,tC:25});
 assert.equal(bad.converged,false,'NaN totals must never falsely report converged:true');
});

// 3. 0 °C temperature preservation across LabOps
check(()=>{
 const a=E.create('water',20);a.temperature=0;a.cap=100;
 const b=E.create('water',20);b.temperature=0;b.cap=100;
 O.move(a,b,10);
 assert.equal(b.temperature,0,'mixing two 0 C liquids stays at 0 C');

 const cold=E.create('water',10);cold.temperature=0;cold.cap=100;
 const kno3=O.blank(0);kno3.solid.kno3Crystal=8000/101.103;
 O.solid(kno3,cold);
 assert.ok(Math.abs(E.crystalState(cold,0).dissolvedGrams-1.33)<0.05,'LabOps.solid equilibrates KNO3 at 0 C');

 const recv=O.blank(100);recv.temperature=0;
 const paper=O.blank(0);
 O.filter(cold,recv,paper,10);
 assert.equal(recv.temperature,0,'LabOps.filter preserves 0 C filtrate');
});

// 4. Volatile evaporation exclusion for EtOH, Acetone, HClO, F
check(()=>{
 for(const id of ['ethanol','acetone']){
  const v=E.create(id,20);v.closed=false;
  const sink=O.blank();
  assert.equal(O.evaporation(v).enabled,false,id+' evaporation must be disabled');
  assert.equal(O.evaporation(v).reason,'unsupported',id+' reason unsupported');
  assert.equal(O.evaporate(v,sink,5),0,id+' evaporate moves 0');
 }
 const bleach=O.blank(100);bleach.vol=10;bleach.ions={Na:1,ClO:1};
 assert.equal(O.evaporation(bleach).reason,'unsupported');
 assert.equal(O.evaporate(bleach,O.blank(),2),0);
 const fl=O.blank(100);fl.vol=10;fl.ions={Na:1,F:1};
 assert.equal(O.evaporation(fl).reason,'unsupported');
 assert.equal(O.evaporate(fl,O.blank(),2),0);
});

// 5. Ignition: closed H2 refused, open H2 pops, unmodelled fuels distinct from no-fuel
check(()=>{
 const sealed=E.create('hydrogenGas',100);sealed.closed=true;
 const r1=E.ignite(sealed);
 assert.equal(r1.result,'closed','sealed H2 must not pop');
 assert.ok((sealed.gas.H2||0)>4,'sealed H2 stays unburned');

 sealed.closed=false;
 const r2=E.ignite(sealed);
 assert.equal(r2.result,'pop','open H2 pops');
 assert.ok(!(sealed.gas.H2>1e-9)&&(sealed.gas.waterVapor||0)>4);

 for(const id of ['methaneGas','ethyleneGas','acetone','magnesium','sulfur']){
  const v=E.create(id,100);v.closed=false;
  assert.equal(E.ignite(v).result,'unmodelled',id+' must report unmodelled, not no-fuel');
 }
 const water=E.create('water',50);water.closed=false;
 assert.equal(E.ignite(water).result,'no-fuel');
});

// 6. Crystallizer hydrate stability (Epsomite at 25 C, 60% RH)
check(()=>{
 const st=Cryst.create({solutes:[{phase:'Epsomite',grams:10}],waterG:0.1});
 st.T=25;st.RH=0.6;st.mode='natural';
 for(let i=0;i<60;i++)Cryst.step(st,60);
 assert.ok((st.solids.Epsomite?.n||0)>0.03,'Epsomite remains hydrated at 25 C / 60% RH');
 assert.ok(!((st.solids.MgSO4?.n||0)>1e-6),'Epsomite does not spuriously dehydrate to anhydrous MgSO4 at 25 C');
});

// 7. Workbench: closed Al+NaOH, open CO2aq outgassing, releaseHCl dw, stopper detach vent, solid rinse, pourStep water
check(()=>{
 // 7a. Closed flask Al + NaOH + tubing -> gasjar
 const q=setup();
 q.run(`
  const f={...ChemEngine.create('base',50,1),uid:1,type:'flask',name:'Flask',cap:250,x:400,y:450,closed:true,temperature:25};
  f.solid.aluminium=1;
  const g={...LabOps.blank(100),uid:2,type:'gasjar',name:'Jar',cap:100,x:550,y:450,closed:false,temperature:25};
  const tb={...LabOps.blank(0),uid:3,type:'tubing',name:'Tube',x:475,y:450,sourceUid:1,receiverUid:2};
  items=[f,g,tb];
  for(let i=0;i<160;i++)audit.advance(0.25);
 `);
 assert.ok(q.run('items[0].solid.aluminium||0')<0.5,'Al + NaOH progresses in closed flask');
 assert.ok(q.run('items[1].gas.H2||0')>0.5,'H2 collected into gasjar from closed Al+NaOH flask');

 // 7b. Open beaker CO2aq outgassing
 const q2=setup();
 q2.run(`
  const c={...ChemEngine.create('sodiumCarbonate',20,0.1),uid:1,type:'beaker',name:'Cup',cap:250,x:400,y:450,closed:false,temperature:25};
  const a={...ChemEngine.create('acid',50,0.1),uid:2,type:'bottle',name:'HCl',cap:100,x:500,y:450,closed:false,temperature:25};
  items=[c,a];
  audit.moveLiquid(a,c,45);
  globalThis.co2Start=c.ions.CO2aq||0;
  for(let i=0;i<800;i++)audit.advance(0.5);
  globalThis.co2End=c.ions.CO2aq||0;
 `);
 assert.ok(q2.context.co2Start>0.5,'CO2aq formed');
 assert.ok(q2.context.co2End<q2.context.co2Start*0.3,'CO2aq outgasses in open beaker during advance');
 assert.ok((q2.run('Workbench.persist().env.gas.CO2')||0)>q2.context.co2Start*0.7,'outgassed CO2 transferred to env');

 // 7c. Detaching stopper vents trapped gas
 const q3=setup();
 q3.run(`
  const f={...LabOps.blank(100),uid:1,type:'flask',name:'Flask',vol:10,x:400,y:450,closed:true,gas:{CO2:0.2}};
  const st={...LabOps.blank(0),uid:2,type:'stopper',name:'Stopper',x:400,y:370,attachedTo:1};
  items=[f,st];
  audit.detach(st);
 `);
 assert.equal(q3.run('items[0].closed'),false);
 assert.equal(q3.run('items[0].gas.CO2||0'),0,'detaching stopper vents gas');
 assert.ok(Math.abs(q3.run('Workbench.persist().env.gas.CO2')-0.2)<1e-9,'vented gas goes to env');

 // 7d. Rinsing solid weighboat cleans it into waste and conserves atoms
 const q4=setup();
 q4.run(`
  const wb={...LabOps.blank(0),uid:1,type:'weighboat',name:'Boat',x:400,y:450,solid:{cuOH2:0.5}};
  const w={...ChemEngine.create('water',50),uid:2,type:'bottle',def:'water',name:'Water',cap:100,x:450,y:450,closed:false};
  const ws={...LabOps.blank(500),uid:3,type:'waste',name:'Waste',cap:500,x:500,y:450,closed:false};
  items=[wb,w,ws];
  audit.rinse(wb);
 `);
 assert.equal(q4.run('items[0].solid.cuOH2||0'),0,'weighboat solid rinsed out');
 assert.equal(q4.run('items[2].solid.cuOH2||0'),0.5,'solid arrived in waste');
 assert.equal(q4.run('items[2].vol'),1,'1 mL water used to rinse weighboat');

 // 7e. releaseHCl conserves water ledger
 const q5=setup();
 q5.run(`
  const h={...LabOps.blank(0),uid:1,type:'hotplate',name:'Hotplate',x:400,y:460,power:true,setpoint:100,temperature:95};
  const c={...ChemEngine.create('acid',100,12),uid:2,type:'beaker',name:'Conc',cap:250,x:400,y:450,attachedTo:1,temperature:95,closed:false};
  items=[h,c];
  globalThis.before=ChemEngine.inventory(c);
  for(let i=0;i<20;i++)audit.advance(1);
 `);
 const q5After=invTotal(q5.run('[items[1],Workbench.persist().env]'));
 assert.ok(Math.abs(q5After.elements.Cl-q5.context.before.elements.Cl)<1e-5,'HCl Cl conserved');
 assert.ok(Math.abs(q5After.elements.H-q5.context.before.elements.H)<1e-4,'HCl H conserved');
 assert.ok(Math.abs(q5After.elements.O-q5.context.before.elements.O)<1e-4,'HCl O/water conserved');

 // 7f. pourStep does not wipe water when residual ions remain
 const q6=setup();
 q6.run(`
  const b={...LabOps.blank(100),uid:1,type:'bottle',name:'B',cap:100,x:400,y:450,closed:false,vol:5e-5,water:0.002,ions:{Na:0.01,Cl:0.01}};
  items=[b];
  audit.pourStep({o:b,total:0},b,1.2,0.05,null);
 `);
 assert.equal(q6.run('items[0].water'),0.002,'water preserved when ions remain');
});

// 8. Exact solid mass, LabState.normalize strips legacy massG, and app.js formatMass / sample cap=0
check(()=>{
 const ice=E.create('ice');
 const w=E.create('water',50);w.cap=100;
 assert.ok(Math.abs(O.mass(ice)-5)<1e-3,'ice mass is 5 g');
 const mBefore=O.mass(ice)+O.mass(w);
 O.solid(ice,w);
 assert.ok(Math.abs(O.mass(w)-mBefore)<1e-3,'mass conserved when ice melts in water');

 const norm=S.normalize({items:[{...E.create('zinc'),uid:1,type:'sample',massG:100}]});
 assert.equal(norm.items[0].massG,undefined,'normalize strips legacy fake massG');
 assert.ok(Math.abs(O.mass(norm.items[0])-0.06538)<1e-4,'real Zn mass is 65.38 mg');

 const appSrc=fs.readFileSync('bwan-static/app.js','utf8');
 const fmtSrc=appSrc.slice(appSrc.indexOf('function formatMass('),appSrc.indexOf('\n',appSrc.indexOf('function formatMass(')));
 const fnCtx=vm.createContext({});vm.runInContext(fmtSrc,fnCtx);
 assert.equal(fnCtx.formatMass(0.06538),'65.4 mg');
 assert.equal(fnCtx.formatMass(5),'5.00 g');
 assert.equal(fnCtx.formatMass(0),'0 g');
 assert.ok(appSrc.includes("o.cap=o.type==='sample'?0:Math.max(100,o.vol)"),'recovered solid sample gets cap 0');
 assert.ok(appSrc.includes('o.airO2=0;o.airCO2=0;o.burning=false;'),'storing sample resets airO2/airCO2/burning');
});

// 9. Trash discard conserves airCO2 and airO2
check(()=>{
 const lime=E.create('calciumHydroxide',50);lime.uid=1;lime.type='beaker';lime.cap=250;
 E.absorbCO2(lime,500);
 E.react(lime,{temperature:25});
 assert.ok(lime.airCO2>1e-4);
 const env=O.blank();
 const before=invTotal([lime,env]);
 const res=discard(lime,[lime],env);
 sameMatter(before,[...res.items,...res.removed,env],'trash discard conserves airCO2');
 assert.ok(env.airCO2>1e-4);

 const et=E.create('ethanol',20,16.4);et.uid=2;et.type='beaker';et.cap=250;
 E.ignite(et);E.react(et,{temperature:25,dt:1});
 assert.ok(et.airO2>1e-4);
 const env2=O.blank(),before2=invTotal([et,env2]);
 const res2=discard(et,[et],env2);
 sameMatter(before2,[...res2.items,...res2.removed,env2],'trash discard conserves airO2');
});

// 10. quant-lab.js: electrorefining Cu constancy, inert Cu exhaustion, galvanic LCM n, titr addDrop cap, gas.reset popped
check(()=>{
 const nodes=new Map();
 class El{
  constructor(tag='div'){this.tagName=tag;this.nodeType=1;this.children=[];this.style={};this.dataset={};this.open=false;this.hidden=false;}
  append(...xs){for(const x of xs)if(x!=null)this.children.push(x);}
  replaceChildren(...xs){this.children=[];this.append(...xs);}
  setAttribute(k,v){if(k==='id')nodes.set(v,this);}
  showModal(){this.open=true;}close(){this.open=false;}
  getContext(){return new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:10}):()=>{}});}
 }
 const doc={body:new El('body'),createElement:t=>new El(t),getElementById:id=>nodes.get(id)||null};
 const qCtx=vm.createContext({
  console,Math,Number,Set,Map,JSON,Date,Object,Array,String,
  Science:Sci,ChemEngine:E,Crystallizer:Cryst,Geochem:Geo,
  I18n:{language:'vi'},document:doc,devicePixelRatio:1,
  getComputedStyle:()=>({color:'#fff'}),requestAnimationFrame:()=>1,
  setTimeout:()=>{},clearTimeout:()=>{},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:class{}
 });
 vm.runInContext('window=globalThis;window.addEventListener=()=>{};',qCtx);
 vm.runInContext(fs.readFileSync('bwan-static/quant-lab.js','utf8'),qCtx);
 const {experiments,lab}=qCtx.QuantLab;
 lab.mode='free';

 // 10a. Cu electrorefining keeps [Cu2+] = 0.5 M constant
 const el=experiments.elec;
 el.mode='electrolysis';el.electrolyte='CuSO4';el.electrodes='Cu';el.volt=3;el.reset();
 for(let i=0;i<200;i++)el.step(1);
 assert.equal(el.state().cu,0.5,'Cu electrorefining keeps [Cu2+] constant at 0.5 M');
 assert.ok(el.nCat>0.35&&Math.abs(el.nCat-el.q/(2*Sci.D.constants.F)*1000)<1e-6,'Cu plated matches Faraday law');

 // 10b. Inert graphite anode depletes Cu2+ and does not overshoot 25 mmol
 el.electrodes='C';el.volt=6;el.reset();
 for(let i=0;i<1500;i++)el.step(10);
 assert.ok(el.nCat<=25+1e-6,'Cu plated cannot exceed 25 mmol in 50 mL 0.5 M CuSO4');
 assert.ok(el.H2>0,'once Cu2+ exhausts, cathode produces H2');

 // 10c. Galvanic Zn || Ag uses n = 2 for ΔG
 el.mode='galvanic';el.anode='Zn';el.cathode='Ag';el.cAn=1;el.cCat=1;el.reset();
 const box=new El('section');el.ui(box);
 const textOf=node=>typeof node==='string'?node:(node?.children||[]).map(textOf).join(' ');
 const uiText=textOf(box);
 const expectedDG=(-2*Sci.D.constants.F*(Sci.D.E0.Ag-Sci.D.E0.Zn)/1000).toFixed(1);
 assert.ok(uiText.includes(expectedDG),'Zn||Ag ΔG uses n=2 ('+expectedDG+' kJ/mol)');

 // 10d. Titration addDrop stops at 50 mL
 const tr=experiments.titr;tr.reset();
 tr.added=49.95-tr.r0;
 tr.addDrop(10);
 assert.ok(tr.r0+tr.added<=50+1e-9,'addDrop cannot exceed 50 mL buret capacity');

 // 10e. gas.reset clears popped
 const gs=experiments.gas;gs.reset();gs.popped=true;gs.reset();
 assert.equal(gs.popped,false,'gas.reset clears popped flag');
});

// 11. room-scenes bright daytime window, phase-ui non-overlapping offset, bench3d resource disposal & formula
check(()=>{
 // 11a. room-scenes bright theme draws daytime sun & dispatches bwan-themechange
 const events=[];
 const rsCtx=vm.createContext({
  console,Math,Array,
  performance:{now:()=>0},localStorage:{getItem:()=>null,setItem(){}},
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail;}},
 });
 vm.runInContext('window=globalThis;window.matchMedia=()=>({matches:false});window.dispatchEvent=e=>events.push(e);',rsCtx);
 rsCtx.events=events;
 vm.runInContext(fs.readFileSync('bwan-static/room-scenes.js','utf8'),rsCtx);
 const fills=[];
 const fakeCtx=new Proxy({},{get:(t,k)=>k==='fillStyle'?t.fillStyle:k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='fillRect'?(x,y,w,h)=>fills.push(t.fillStyle):()=>{},set:(t,k,v)=>{t[k]=v;return true;}});
 rsCtx.CuteScene.background(fakeCtx,{theme:'bright',time:0});
 assert.ok(fills.includes('#fffef0'),'bright theme renders daytime sun');
 assert.ok(!fills.includes('#dbe7bd'),'bright theme does not fall through to night moon');
 rsCtx.CuteScene.setTheme('bright');
 assert.equal(events.length,1);assert.equal(events[0].type,'bwan-themechange');assert.equal(events[0].detail.theme,'bright');

 // 11b. phase-ui shifts second lesson horizontally so hotplates do not stack
 const q=setup();q.context.CHEMS=E.catalogue;
 const app=fs.readFileSync('bwan-static/app.js','utf8');
 q.run(app.slice(app.indexOf('function make('),app.indexOf('function initial(')));
 q.run("TOOLS.push({id:'beaker',name:'Cup',cap:250});function nameSample(){}function renderBook(){}");
 q.run(fs.readFileSync('bwan-static/phase-ui.js','utf8'));
 q.run("PhaseUI.prepareLesson('cooling');PhaseUI.prepareLesson('evaporating');");
 const hps=q.run("items.filter(i=>i.type==='hotplate').map(i=>i.x)");
 assert.equal(hps.length,2);assert.notEqual(hps[0],hps[1],'second guided setup shifts to avoid stacking');

 // 11c. bench3d.js includes formula in solidList and proper material/texture disposal
 const b3d=fs.readFileSync('bwan-static/bench3d.js','utf8');
 assert.ok(b3d.includes('const plates=new Set()'),'plates uses Set for cleanup');
 assert.ok(b3d.includes('formula:sp?.formula||'),'solidList includes formula for AgCl curdy flocs');
 assert.ok(b3d.includes('ticksCache.has(n)'),'ticksTex is cached');
 assert.ok(b3d.includes('r.label?.dispose?.();r.disp?.dispose?.()'),'dispose cleans textPlate textures');
 assert.ok(b3d.includes('disposeMat(m.material)'),'dispose and solids clean non-shared materials');
});

// 12. Package 1: Crystallizer boil-dry conservation & NaN guard, density-aware GHS wt%, K 766.5 nm red emission, latentVap & mp
check(()=>{
 const st=Cryst.create({solutes:[{phase:'Chalcanthite',grams:15},{phase:'Halite',grams:10}],waterG:60});
 st.mode='boil';st.power=600;
 for(let i=0;i<1800;i++)Cryst.step(st,2);
 assert.ok(Number.isFinite(st.T)&&st.T<=225,'boil-dry T stays finite and capped <= 225 C ('+st.T+')');
 assert.ok(Number.isFinite(st.W)&&st.W>=0,'boil-dry W stays finite');
 const cuIn=15/249.685,naIn=10/58.443;
 let cuOut=st.residue?.['Cu+2']||0,naOut=st.residue?.['Na+']||0;
 for(const[p,s]of Object.entries(st.solids)){const ph=Geo.PHASE[p];cuOut+=(ph?.comp?.['Cu+2']||0)*s.n;naOut+=(ph?.comp?.['Na+']||0)*s.n;}
 assert.ok(Math.abs(cuOut-cuIn)<1e-4,'100% Cu conserved on boil-dry ('+cuOut+' vs '+cuIn+')');
 assert.ok(Math.abs(naOut-naIn)<1e-4,'100% Na conserved on boil-dry ('+naOut+' vs '+naIn+')');
 for(const c of Cryst.crystals(st))assert.ok(Number.isFinite(c.grams)&&c.grams>0,'crystal mass finite');

 const h2so4=Sci.ghs('H2SO4',18);
 assert.ok(h2so4.wt>90&&h2so4.wt<99,'18 M H2SO4 wt% is density-aware ('+h2so4.wt+')');
 const hcl=Sci.ghs('HCl',12);
 assert.ok(hcl.wt>34&&hcl.wt<42,'12 M HCl wt% is density-aware ('+hcl.wt+')');

 const cmfK=Sci.cmf(766.5);
 assert.ok(cmfK[0]>0&&cmfK[1]<=cmfK[0]*0.37,'766.5 nm K CMF stays deep red (y/x <= 0.37), got '+cmfK);
 assert.ok(Number.isFinite(Sci.latentVap(380))&&Sci.latentVap(380)>0,'latentVap never returns NaN above Tc');
 const phIce={ice:100,water:0,vapor:0,T:-10};
 Sci.phaseHeat(phIce,5000,100,-5);
 assert.ok(phIce.T<=-4.9,'phaseHeat respects depressed melting point -5 C (got '+phIce.T+')');
});

// 13. Package 1: Quant Lab Tab 2/8/9, water stockM=null, engine gas describe & no duplicate crystal prefix
check(()=>{
 const nodes=new Map();
 class El{
  constructor(tag='div'){this.tagName=tag;this.nodeType=1;this.children=[];this.style={};this.dataset={};this.open=false;this.hidden=false;}
  append(...xs){for(const x of xs)if(x!=null)this.children.push(x);}
  replaceChildren(...xs){this.children=[];this.append(...xs);}
  setAttribute(k,v){if(k==='id')nodes.set(v,this);}
  showModal(){this.open=true;}close(){this.open=false;}
  getContext(){return new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:10}):()=>{}});}
 }
 const doc={body:new El('body'),createElement:t=>new El(t),getElementById:id=>nodes.get(id)||null};
 doc.body.classList={contains:()=>false,toggle:()=>{}};
 const qCtx=vm.createContext({
  console,Math,Number,Set,Map,JSON,Date,Object,Array,String,
  Science:Sci,ChemEngine:E,Crystallizer:Cryst,Geochem:Geo,
  I18n:{language:'vi',t:s=>s},document:doc,devicePixelRatio:1,
  getComputedStyle:()=>({color:'#fff'}),requestAnimationFrame:()=>1,
  setTimeout:()=>{},clearTimeout:()=>{},URL:{createObjectURL:()=>'',revokeObjectURL:()=>{}},Blob:class{}
 });
 vm.runInContext('window=globalThis;window.addEventListener=()=>{};',qCtx);
 vm.runInContext(fs.readFileSync('bwan-static/quant-lab.js','utf8'),qCtx);
 const {experiments}=qCtx.QuantLab;

 // Tab 2 Cu + HCl -> 0 mL H2
 const g=experiments.gas;g.metal='Cu';g.reset();g.started=true;g.massTrue=0.05;g.left=0.05;g.nAcid=50;g.step(10);
 const gBox=new El('section');g.ui(gBox);
 const txtOf=nd=>typeof nd==='string'?nd:(nd?.children||[]).map(txtOf).join(' ');
 assert.equal(g.nH2,0,'Cu + HCl produces 0 mmol H2');
 assert.ok(txtOf(gBox).includes('0.0 mL')&&!txtOf(gBox).includes('Ea ≈ 0'),'Cu + HCl UI shows 0.0 mL and no Ea ≈ 0');
 assert.ok(!g.chems().some(c=>c?.name==='Khí hiđro'),'Cu + HCl omits H2 GHS card');

 // Tab 8 boiling & freezing bounds
 const p=experiments.phase;p.molal=3;p.reset();
 assert.ok(p.mp()<-5&&p.mp()>-15,'3 mol/kg NaCl depresses freezing point ('+p.mp()+')');
 p.water=0.001;
 assert.ok(p.bp()<115,'near-dry brine bp stays bounded ('+p.bp()+')');

 // Tab 9 boiled catalase
 const ct=experiments.cat;ct.catalyst='catalase';ct.boiled=true;ct.reset();
 assert.equal(ct.active,0,'boiled catalase starts with 0 active enzyme');

 // water stockM === null, gas description, no duplicate 'Tinh thể Tinh thể'
 const q=setup();q.context.CHEMS=E.catalogue;
 const app=fs.readFileSync('bwan-static/app.js','utf8');
 q.run(app.slice(app.indexOf('function make('),app.indexOf('function initial(')));
 assert.equal(q.run("make(CHEMS.find(d=>d.id==='water'),400,450).stockM"),null,'water stockM must be null');
 const h2Jar=E.create('hydrogenGas',100);
 assert.ok(E.describe(h2Jar).includes('H₂')&&!E.describe(h2Jar).includes('Bình rỗng'),'gasjar describe lists H2');
 const saltCryst=E.create('naclCrystal');
 assert.ok(!E.describe(saltCryst).includes('Tinh thể Tinh thể'),'no duplicate Tinh thể prefix');
});

// 14. Package 2: open H2 pop vents vapor, reactionBalance skips ambient O2, icebath respects 5 C, funnel & 3D realism
check(()=>{
 const q=setup();
 q.run(`
  const jar={...ChemEngine.create('hydrogenGas',100),uid:1,type:'gasjar',name:'H2',cap:100,x:400,y:450,closed:false,temperature:25};
  items=[jar];
  const r=ChemEngine.ignite(jar);
  handleReactions(jar,r.events);
 `);
 assert.ok(q.run('items[0].popAt>0&&items[0].naExplodeAt>0'),'open H2 pop triggers visual pop/flash timestamps');
 assert.equal(q.run('items[0].gas.waterVapor||0'),0,'open H2 pop vents waterVapor');
 assert.ok(q.run('Workbench.persist().env.gas.waterVapor')>3,'vented waterVapor conserved in env');

 const q2=setup();
 q2.run(`
  const ib={...LabOps.blank(0),uid:1,type:'icebath',name:'Ice',x:400,y:460,power:true,setpoint:5,temperature:5};
  const cup={...ChemEngine.create('water',30),uid:2,type:'beaker',name:'Cup',cap:250,x:400,y:450,attachedTo:1,temperature:25};
  items=[ib,cup];
  for(let i=0;i<1200;i++)audit.advance(0.5);
 `);
 const tIce=q2.run('items[1].temperature');
 assert.ok(tIce>=4.5&&tIce<=6.0,'icebath holds vessel near 5 C setpoint, got '+tIce);

 const q3=setup();
 q3.run(`
  const rec={...LabOps.blank(250),uid:1,type:'beaker',name:'Cup',cap:250,x:520,y:460};
  const fun={...LabOps.blank(30),uid:2,type:'funnel',name:'Funnel',cap:30,x:300,y:460,receiverUid:1};
  items=[rec,fun];
  audit.advance(0.05);
 `);
 assert.equal(q3.run('items[1].x'),520,'funnel auto-seats over receiver x');

 const b3d=fs.readFileSync('bwan-static/bench3d.js','utf8');
 for(const marker of ['r.tubeBase','r.dynTube','r.cake','valveDrip',"toFixed(3)+' g'","+'°C'",'FLOC_MAX=160'])
  assert.ok(b3d.includes(marker),'bench3d.js includes '+marker);
});

// 15. Package 3: Light Mode body class sync, EN i18n completeness for GHS/SDS/reactionBook titles, UI polish
check(()=>{
 const classes=new Set();
 const rsCtx=vm.createContext({
  console,Math,Array,
  performance:{now:()=>0},localStorage:{getItem:()=>null,setItem(){}},
  document:{body:{classList:{toggle:(c,on)=>on?classes.add(c):classes.delete(c)}},querySelector:()=>({setAttribute(){}})},
  CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail;}}
 });
 vm.runInContext('window=globalThis;window.matchMedia=()=>({matches:false});window.dispatchEvent=()=>{};',rsCtx);
 vm.runInContext(fs.readFileSync('bwan-static/room-scenes.js','utf8'),rsCtx);
 assert.equal(classes.has('theme-light'),false,'cosmic default is dark');
 rsCtx.CuteScene.setTheme('bright');
 assert.equal(classes.has('theme-light'),true,'bright theme sets body.theme-light');
 rsCtx.CuteScene.setTheme('cosmic');
 assert.equal(classes.has('theme-light'),false,'cosmic theme removes body.theme-light');

 // i18n EN completeness for GHS, SDS, pictograms, and reactionBook titles
 const iCtx=vm.createContext({console,Math,Object,Array,Number,String,Map,Set,JSON,Date,localStorage:{getItem:()=>null},ChemEngine:E});
 iCtx.window=iCtx;
 const iSrc=fs.readFileSync('bwan-static/i18n.js','utf8').split('const records=')[0]+'root.I18n={t:translate,dictionary:dict};})(window);';
 vm.runInContext(iSrc,iCtx);
 const tr=s=>iCtx.I18n.t(s,'en');
 const vi=/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;
 for(const [k,v] of Object.entries(Sci.D.pictograms))assert.ok(!vi.test(tr(v)),'untranslated pictogram '+k+': '+tr(v));
 for(const [k,v] of Object.entries(Sci.D.hazardText))assert.ok(!vi.test(tr(v)),'untranslated hazardText '+k+': '+tr(v));
 for(const [k,v] of Object.entries(Sci.D.sdsByHazard))assert.ok(!vi.test(tr(v.text)),'untranslated SDS '+k+': '+tr(v.text));
 for(const [k,v] of Object.entries(Sci.D.ghs)){
  assert.ok(!vi.test(tr(v.name)),'untranslated GHS name '+k+': '+tr(v.name));
  assert.ok(!vi.test(tr(v.waste)),'untranslated GHS waste '+k+': '+tr(v.waste));
 }
 for(const r of E.reactionBook)assert.ok(!vi.test(tr(r.title||'')),'untranslated reactionBook title: '+r.title+' -> '+tr(r.title));

 // UI polish checks
 const appSrc=fs.readFileSync('bwan-static/app.js','utf8');
 const wbSrc=fs.readFileSync('bwan-static/workbench.js','utf8');
 const cssSrc=fs.readFileSync('bwan-static/cosmic.css','utf8')+fs.readFileSync('bwan-static/workbench.css','utf8')+fs.readFileSync('bwan-static/quant-lab.css','utf8');
 assert.ok(appSrc.includes('cs.copper<=1e-10||cs.chloride<=1e-6'),'copperReadout hides when Cl=0');
 assert.ok(appSrc.includes('isClickPlace'),'click-to-place enabled in app.js');
 assert.ok(wbSrc.includes('pan.moved'),'pan keeps selection until tap');
 assert.ok(cssSrc.includes('body.theme-light #quantLab')&&cssSrc.includes('body.theme-light #benchDock')&&cssSrc.includes('body.theme-light #quickBar'),'Light Mode CSS covers all chrome');
});

console.log(`PASS: ${n} regression checks (ClO-/Be2+ fallback, geochem stability, 0°C, volatile evap, ignite, Epsomite hydrate, workbench dynamics, exact mass, trash air-ledger, quant-lab, room/phase/3D, boil-dry/GHS/K-red, 3D rigs, Light Mode & i18n).`);
