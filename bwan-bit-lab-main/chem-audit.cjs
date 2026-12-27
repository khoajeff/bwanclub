// Chemistry audit: mixes every pair of catalogue chemicals the way the bench would (pour, drop a solid in, bubble a gas in), runs
// 30 s at 25 °C, checks invariants (no NaN or negative amounts, atoms conserved), then compares the outcome with textbook chemistry
// (activity series, solubility rules, nitric acid, amphoteric metals, Cl2/F2). Slow (~2 min). Run: node chem-audit.cjs
const E=require("./bwan-static/engine.js");

const cat=E.catalogue,EPS=1e-9;
const kind=d=>d.category==='gas'||(d.gas&&!d.ions)?'gas':(d.category==='solution'||(d.category==='organic'&&d.ions))?'liq':'solid';
const conc=d=>{const o=d.options||[];if(!o.length)return d.defaultM;return o.reduce((b,x)=>Math.abs(Math.log(x/.5))<Math.abs(Math.log(b/.5))?x:b,o[0])};
const make=d=>{const k=kind(d);return k==='liq'?E.create(d.id,20,conc(d)):E.create(d.id,k==='gas'?100:0)};
const tot=vs=>{const t={};for(const v of vs){const a=E.inventory(v);for(const[k,x]of Object.entries(a.elements||{}))t[k]=(t[k]||0)+x}return t};
const run=(v,s=30)=>{const ev=[];for(let i=0;i<s/.25;i++)for(const e of E.react(v,{temperature:v.temperature??25,dt:.25})||[])ev.push(e);return ev};
function mix(a,b){const ka=kind(a),kb=kind(b);let host,guest,mode;
 // host = the liquid when there is one; a gas bubbles into it, a solid is dropped in
 if(ka==='liq'){host=make(a);guest=b}else if(kb==='liq'){host=make(b);guest=a}else{host=E.create('water',0);host.vol=0;guest=null}
 host.cap=1e4;const parts=[host];
 const first=[],add=d=>{const v=make(d);parts.push(v);const k=kind(d);if(k==='liq'){first.push(...(E.transfer(v,host,v.vol)?.events||[]));mode=(mode||'')+'pour '}else if(k==='solid'){first.push(...(E.addSolid(v,host)||[]));mode=(mode||'')+'drop '}else{for(const[g,n]of Object.entries(v.gas))host.gas[g]=(host.gas[g]||0)+n;v.gas={};mode=(mode||'')+'gas '}};
 const b0=tot([host,...(guest?[make(guest)]:[make(a),make(b)])]);
 if(guest)add(guest);else{add(a);add(b)}
 const ev=[...first,...run(host)];const b1=tot(parts);
 const bad=[];for(const m of ['ions','solid','gas'])for(const[k,x]of Object.entries(host[m]||{}))if(!Number.isFinite(x)||x<-1e-7)bad.push(m+'.'+k+'='+x);
 if(!Number.isFinite(host.vol)||host.vol<-1e-9)bad.push('vol='+host.vol);
 const T=host.temperature??25;if(!Number.isFinite(T)||T<-40||T>400)bad.push('T='+T);
 let ph=null;try{ph=E.ph(host)}catch(e){bad.push('ph '+e.message)}if(ph!=null&&(!Number.isFinite(ph)||ph<-1.5||ph>15.5))bad.push('pH='+ph);
 let color=null;try{color=E.appearance(host).color}catch(e){bad.push('appearance '+e.message)}
 const cons=[];for(const k of new Set([...Object.keys(b0),...Object.keys(b1)]))if(Math.abs((b0[k]||0)-(b1[k]||0))>1e-6*Math.max(1,Math.abs(b0[k]||0)))cons.push(k+':'+(b0[k]||0).toFixed(4)+'→'+(b1[k]||0).toFixed(4));
 const ids=[...new Set(ev.map(e=>e.id))];
 const solids=Object.fromEntries(Object.entries(host.solid).filter(([,n])=>n>1e-6).map(([k,n])=>[k,+n.toFixed(4)]));
 const gas=Object.fromEntries(Object.entries(host.gas).filter(([,n])=>n>1e-6).map(([k,n])=>[k,+n.toFixed(4)]));
 return{a:a.id,b:b.id,mode:(mode||'').trim(),ids,solids,gas,ph:ph==null?null:+ph.toFixed(2),T:+T.toFixed(1),vol:+host.vol.toFixed(2),color,bad,cons}}
const out=[];for(let i=0;i<cat.length;i++)for(let j=i;j<cat.length;j++){try{out.push(mix(cat[i],cat[j]))}catch(e){out.push({a:cat[i].id,b:cat[j].id,throw:String(e&&e.stack||e).split('\n').slice(0,2).join(' | ')})}}
const thrown=out.filter(r=>r.throw),bad=out.filter(r=>r.bad?.length),cons=out.filter(r=>r.cons?.length),reacting=out.filter(r=>r.ids?.length);
console.log('pairs',out.length,'| threw',thrown.length,'| bad state',bad.length,'| not conserved',cons.length,'| with reactions',reacting.length);
for(const r of thrown.slice(0,15))console.log('THROW',r.a,'+',r.b,r.throw.slice(0,200));
for(const r of bad.slice(0,25))console.log('BAD',r.a,'+',r.b,r.bad.join(', '));
for(const r of cons.slice(0,25))console.log('CONS',r.a,'+',r.b,r.cons.join(', '),r.ids.join(','));

const pairs=out;
const catById=Object.fromEntries(E.catalogue.map(c=>[c.id,c]));
// metals: E° (V) of M^n+/M; water: reacts with cold water; passive: oxide film stops slow reactions
const METAL={lithium:['Li',-3.04,'water'],potassium:['K',-2.93,'water'],calcium:['Ca',-2.87,'water'],sodium:['Na',-2.71,'water'],magnesium:['Mg',-2.37],
 beryllium:['Be',-1.85],aluminium:['Al',-1.66],zinc:['Zn',-.76],iron:['Fe',-.44],metalCopper:['Cu',.34],silver:['Ag',.80]};
const CATION_E={Zn:-.76,Fe2:-.44,Cu:.34,Ag:.80,Fe3:.77,Al:-1.66,Mg:-2.37}; // reducible aqueous cations (Fe3: to Fe2+)
const amphoteric={aluminium:1,zinc:1,beryllium:1,silicon:1};
// insoluble pairs at the scan's mixed concentrations (≈0.25 M each); value = expected solid label
const INSOL={Ag:{Cl:'AgCl',Br:'AgBr',I:'AgI',CO3:'Ag2CO3',OH:'Ag2O',SO4:'Ag2SO4'},Ba:{SO4:'BaSO4',CO3:'BaCO3'},Sr:{SO4:'SrSO4',CO3:'SrCO3'},
 Ca:{SO4:'CaSO4',CO3:'CaCO3',OH:'Ca(OH)2'},Mg:{CO3:'MgCO3/Mg(OH)2',OH:'Mg(OH)2'},Zn:{CO3:'ZnCO3/Zn(OH)2',OH:'Zn(OH)2'},Fe2:{CO3:'FeCO3/Fe(OH)2',OH:'Fe(OH)2'},
 Fe3:{OH:'Fe(OH)3',CO3:'Fe(OH)3'},Cu:{OH:'Cu(OH)2',CO3:'CuCO3/Cu(OH)2',I:'CuI'},Al:{OH:'Al(OH)3',CO3:'Al(OH)3'},Li:{CO3:'Li2CO3'}};
const ionsOf=c=>c.ions||({na2CO3:{Na:2,CO3:1},bicarb:{Na:1,HCO3:1},naclCrystal:{Na:1,Cl:1},kno3Crystal:{K:1,NO3:1}})[c.id]||{};
const isAcid=c=>c&&['acid','nitricAcid','aceticAcid'].includes(c.id),strongBase=c=>c&&['base','potassiumHydroxide'].includes(c.id);
const issues=[];const say=(r,s)=>issues.push((r.a+' + '+r.b).padEnd(38)+s+'   [sim: '+(r.ids.join(',')||'none')+' | S '+Object.keys(r.solids).join(',')+' | G '+Object.keys(r.gas).join(',')+' | pH '+r.ph+']');
for(const r of pairs){if(r.throw)continue;const A=catById[r.a],B=catById[r.b];const gasH2=(r.gas.H2||0)>.01,ids=r.ids.join(' ');
 for(const[m,o]of [[A,B],[B,A]]){const M=METAL[m.id];if(!M)continue;const[el,e0,water]=M;
  // metal + acid
  if(isAcid(o)){const nitric=o.id==='nitricAcid';
   if(nitric){if(gasH2&&!water)say(r,'✗ '+el+' + HNO3 gives H2 — nitric acid oxidises metals to NO/NO2 (no H2)');
    if(e0>0&&!/nitric/.test(ids))say(r,'✗ '+el+' should dissolve in HNO3 giving NO');
    if(e0<0&&!water&&!/nitric/.test(ids)&&!gasH2)say(r,'✗ '+el+' + dilute HNO3 should react (metal nitrate + NO)')}
   else if(e0<0&&!water&&!gasH2)say(r,'✗ '+el+' + '+o.formula+' should give H2');
   else if(e0>0&&gasH2)say(r,'✗ '+el+' is below H and must not give H2 with '+o.formula)}
  // metal + strong base
  if(strongBase(o)&&!water){if(amphoteric[m.id]&&!gasH2)say(r,'✗ '+el+' + '+o.formula+' should give H2 (amphoteric)');if(!amphoteric[m.id]&&gasH2)say(r,'✗ '+el+' does not react with '+o.formula)}
  // metal in neutral/weakly basic salt solutions: no H2 from Zn/Al/Fe/Mg (cold)
  if(o.category==='solution'&&!isAcid(o)&&!strongBase(o)&&!water&&gasH2){const acidic=r.ph!=null&&r.ph<4;if(!acidic)say(r,'✗ '+el+' gives H2 in '+o.formula+' (pH '+r.ph+') — needs acid or strong base')}
  // displacement
  for(const[cat_,n]of Object.entries(ionsOf(o))){if(!(cat_ in CATION_E)||n<=0)continue;const e=CATION_E[cat_];const should=e0<e&&!water&&cat_!==el&&!(cat_==='Al'||cat_==='Mg');
   const did=new RegExp('displace-'+m.id+'-'+cat_+'|ferric-'+m.id).test(ids)||(cat_==='Fe3'&&/ferric-/.test(ids));
   if(should&&!did)say(r,'✗ '+el+' should displace '+cat_+' (E° '+e0+' < '+e+')');if(!should&&new RegExp('displace-'+m.id+'-'+cat_).test(ids))say(r,'✗ '+el+' cannot displace '+cat_)}}
 // precipitation from mixing ions (liquid + liquid or soluble solid)
 const ia=ionsOf(A),ib=ionsOf(B);if(Object.keys(ia).length&&Object.keys(ib).length&&A.id!==B.id){
  for(const[x,y]of [[ia,ib],[ib,ia]])for(const c in x)for(const an in y){const lab=INSOL[c]?.[an];if(!lab)continue;if(!Object.keys(r.solids).length)say(r,'✗ expected precipitate '+lab+' ('+c+' + '+an+') — none formed')}}
 // nitric acid on Ag in neutral solution
 if(/nitric-/.test(ids)&&!(isAcid(A)&&A.id==='nitricAcid'||isAcid(B)&&B.id==='nitricAcid'))say(r,'✗ nitric-acid oxidation fired without nitric acid present');
 // gases that should react with water/base
 for(const[g,o]of [[A,B],[B,A]]){if(g.id==='chlorineGas'&&strongBase(o)&&!/cl2/.test(ids))say(r,'✗ Cl2 + '+o.formula+' should give Cl⁻ + ClO⁻ (bleach)');
  if(g.id==='fluorineGas'&&o.category==='solution'&&!r.ids.length)say(r,'✗ F2 reacts violently with water (HF + O2) — shown as no reaction')}
}
// Reviewed and accepted (see SCIENCE.md, real-world audit): hydroxides stay dissolved while the solution is still strongly acidic or
// as hydroxo complexes; Ca(OH)₂/CaSO₄ sit at the edge at high ionic strength; BeO passivation makes Be displacement negligible;
// Li₂CO₃ has no phase in the llnl data yet.
const KNOWN=/Fe\(OH\)3|Al\(OH\)3|Ca\(OH\)2 \(Ca|CaSO4|Be should displace|Li2CO3/;
const fresh=issues.filter(s=>!KNOWN.test(s));console.log(fresh.length+' new issues ('+(issues.length-fresh.length)+' reviewed limitations hidden)');for(const s of fresh)console.log(s);process.exitCode=fresh.length?1:0;
