// Real-world chemistry and physics found by the all-pairs audit: nitric acid never gives H₂ (dilute → NO, concentrated → NO₂,
// Fe/Al passivated), amphoteric metals need strong alkali, Be, Cl₂ and F₂ chemistry, reaction heat from ΔfH°, and a heat balance
// that gives classroom timings for heating, cooling and boiling down.
const assert=require('node:assert/strict'),E=require('./bwan-static/engine.js');global.window=global;global.ChemEngine=E;const O=require('./bwan-static/lab-ops.js');
let n=0;const ok=(c,m)=>{assert.ok(c,m);n++};
const run=(v,s)=>{for(let i=0;i<s/.25;i++)E.react(v,{temperature:v.temperature??25,dt:.25})};
const sol=(id,ml,M)=>{const v=E.create(id,ml,M);v.cap=500;v.temperature=25;return v};
const drop=(v,metal,s=5)=>{const ev=E.addSolid(E.create(metal),v);run(v,s);return ev};
// nitric acid
{const v=sol('silverNitrate',20,.5);drop(v,'metalCopper');ok(v.solid.silver>1.99&&!(v.gas.NO>0),'Cu in neutral AgNO₃ displaces Ag; no nitric-acid NO without real acid');}
for(const[m,no]of [['zinc',2/3],['magnesium',2/3],['iron',1],['aluminium',1],['beryllium',2/3]]){const v=sol('nitricAcid',20,1);drop(v,m);
 ok(!(v.gas.H2>0)&&Math.abs(v.gas.NO-no)<1e-6&&!(v.solid[m]>0),m+' + dilute HNO₃ → NO (no H₂)');}
{const v=sol('nitricAcid',20,1);drop(v,'iron');ok(v.ions.Fe3>.99&&!(v.ions.Fe2>1e-6),'Fe in dilute HNO₃ goes to Fe³⁺');}
{const v=sol('nitricAcid',20,15);drop(v,'zinc');ok(Math.abs(v.gas.NO2-2)<1e-6,'Zn + concentrated HNO₃ → NO₂');}
for(const m of ['iron','aluminium']){const v=sol('nitricAcid',20,15),ev=drop(v,m);ok(v.solid[m]>.99&&ev.some(e=>e.id==='nitric-passive'),m+' is passivated by concentrated HNO₃');}
// amphoteric metals only in strong alkali, at a finite rate
for(const[s,M]of [['sodiumCarbonate',.5],['sodiumBicarbonate',.5],['calciumHydroxide',.01]])for(const m of ['aluminium','zinc']){const v=sol(s,20,M);drop(v,m,60);ok(!(v.gas.H2>1e-6),m+' gives no H₂ in '+s);}
{const v=sol('base',20,.5);drop(v,'aluminium',10);const early=v.gas.H2;run(v,60);ok(early>.05&&early<1.4&&Math.abs(v.gas.H2-1.5)<1e-6,'Al + 0.5 M NaOH: H₂ over about a minute, not at once');
 const z=sol('base',20,.5);drop(z,'zinc',60);ok(z.gas.H2>.02&&z.gas.H2<.5,'Zn dissolves in NaOH far more slowly than Al');}
// beryllium
{const a=sol('acid',20,.5);drop(a,'beryllium');ok(Math.abs(a.gas.H2-1)<1e-6,'Be + HCl → H₂');const b=sol('base',20,.5);drop(b,'beryllium',300);ok(Math.abs(b.gas.H2-1)<1e-6,'Be + NaOH → H₂');
 const w=sol('water',20);drop(w,'beryllium',30);ok(!(w.gas.H2>0),'Be does not react with water');}
// chlorine and fluorine
{const v=sol('base',20,.5);v.gas.Cl2=4;run(v,5);ok(!(v.gas.Cl2>1e-6)&&Math.abs(v.ions.ClO-4)<1e-6,'Cl₂ + NaOH → Cl⁻ + ClO⁻ (bleach)');
 v.gas={};E.transfer(sol('acid',20,1),v,20);run(v,5);ok(v.gas.Cl2>1,'bleach + acid gives Cl₂ back');
 const w=sol('water',20);w.gas.Cl2=4;run(w,5);ok(E.ph(w)<3&&w.ions.HClO>.1&&w.ions.HClO<1,'chlorine water is acidic and holds HClO (≈ 0.03 M)');}
{const w=sol('water',20);w.gas.F2=4;run(w,5);const p=E.ph(w);ok(!(w.gas.F2>1e-6)&&Math.abs(w.gas.O2-2)<1e-6&&p>1.6&&p<2.4,'F₂ + water → HF (a weak acid, pH ≈ 2) + O₂');}
ok(E.rules.find(r=>r.id==='ferric-iron').equation==='Fe + 2Fe³⁺ → 3Fe²⁺','Fe + 2Fe³⁺ → 3Fe²⁺ printed balanced');
// reaction heat (ΔfH°), with the vessel's ≈ 60 J/K
{const a=sol('acid',20,1);E.transfer(Object.assign(E.create('base',20,1),{temperature:25}),a,20);ok(a.temperature>29&&a.temperature<31.5,'HCl + NaOH (1 M, 20 + 20 mL) warms ≈ 5 K');
 const m=sol('acid',20,1);drop(m,'magnesium',0);ok(m.temperature>27.5&&m.temperature<29,'1 mmol Mg in 20 mL HCl warms ≈ 3 K (−467 kJ/mol)');
 const c=sol('copper',20,.5);drop(c,'zinc',0);ok(c.temperature>26&&c.temperature<27,'Zn + CuSO₄ warms ≈ 1.5 K');}
// heat balance timings
{const timeTo=(v,src,stop)=>{let t=0;while(!stop(v)&&t<7200){O.thermal(v,src,1);t++}return t},plate={type:'hotplate',power:true,setpoint:300};
 const w=sol('water',100);const tb=timeTo(w,plate,v=>v.temperature>=99.5);ok(tb>90&&tb<180,'100 mL boils in ≈ 2 min on a hotplate ('+tb+' s)');
 const big=sol('water',250);ok(timeTo(big,plate,v=>v.temperature>=99.5)>tb*2,'more water takes longer to heat');
 const c=sol('water',200);c.temperature=80;const tc=timeTo(c,null,v=>v.temperature<=60);ok(tc>480&&tc<900,'200 mL cools 80 → 60 °C in ≈ 10 min ('+(tc/60).toFixed(1)+' min)');
 const b=sol('salt',100,.1);b.temperature=100;const r=O.evaporation(b,plate).rate;ok(100/r>480&&100/r<1000,'100 mL boils down in ≈ 11 min at ≈ 300 W');
 const t=sol('water',10);for(let i=0;i<900;i++)O.thermal(t,{type:'bath',power:true,setpoint:95},1);ok(t.temperature>92&&t.temperature<95,'a tube in a 95 °C bath settles just below it');}
console.log(`PASS: ${n} real-world checks (nitric acid, amphoteric metals, Be, Cl₂/F₂, reaction heat, heating/cooling/boiling timings).`);
