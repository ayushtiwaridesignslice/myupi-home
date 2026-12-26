/* ---------- playable app ---------- */
const TINT={slice:['#FAF3F8','#130611'],paytm:['#F1F8FC','#00101A'],navi:['#F6F3F8','#0D0612'],phonepe:['#F6F2FA','#0D0618'],bhim:['#FCF5EE','#140A03']};
const CTA={slice:['#D30AD7','#D30AD7'],paytm:['#00B9F1','#00B9F1'],navi:['#7A2E9E','#C08AD8'],phonepe:['#5F259F','#A77BE0'],bhim:['#F47920','#F47920']};
const OK={h:HOSTS.map(x=>x.k),v:['v1','v2'],m:['light','dark']};
const KEY='myupi-home-state';
const root=document.documentElement;
const stage=document.getElementById('stage');
const sheet=document.getElementById('sheet');
const themeMeta=document.querySelector('meta[name=theme-color]');

function valid(s){return s&&OK.h.includes(s.h)&&OK.v.includes(s.v)&&OK.m.includes(s.m)}
function readState(){
  const [h,v,m]=location.hash.slice(1).split('/'); if(valid({h,v,m})) return {h,v,m};
  try{const s=JSON.parse(localStorage.getItem(KEY)); if(valid(s)) return s;}catch(e){}
  return {h:'slice',v:'v1',m:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'};
}
let st=readState();
if(!document.querySelector('.gbar')) document.body.insertAdjacentHTML('beforeend','<div class="gbar" aria-hidden="true"></div>');
/* installed full screen (as in fingerprint-pay): Android hides its bars, so the bottom shows the app's own white/black;
   the mock's status bar stands in for the phone's, with the real time */
const FS=matchMedia('(display-mode: fullscreen)').matches||/[?&]ownbar\b/.test(location.search);
root.classList.toggle('fs',FS);
function tickTime(){ if(!FS) return; const d=new Date(), t=d.getHours()%12||12; const el=stage.querySelector('.ph .sb .tm'); if(el) el.textContent=t+':'+String(d.getMinutes()).padStart(2,'0'); }
if(FS) setInterval(tickTime,10000);
const isMob=()=>root.clientWidth<600;

function lum(hex){const c=[1,3,5].map(i=>parseInt(hex.substr(i,2),16)/255).map(x=>x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4));return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function paint(){
  const d=st.m==='dark', mob=isMob();
  root.classList.toggle('mob',mob); root.classList.toggle('desk',!mob);
  root.style.setProperty('--z',mob?root.clientWidth/360:1);
  const tint=TINT[st.h][d?1:0];
  root.style.setProperty('--page',mob?(d?'#090b0c':'#fff'):(d?'#1B1D20':'#E9EBEE'));
  root.style.setProperty('--stint',tint);
  root.style.setProperty('--capc',d?'#fff':'#16181C');
  root.style.setProperty('--pbg',d?'#090b0c':'#fff');
  root.style.colorScheme=d?'dark':'light';
  if(mob){ root.style.backgroundColor=d?'#090b0c':'#fff'; document.body.style.backgroundColor=d?'#090b0c':'#fff'; } else { root.style.backgroundColor=''; document.body.style.backgroundColor=''; }
  themeMeta.setAttribute('content',mob?tint:(d?'#1B1D20':'#E9EBEE'));
  const cta=CTA[st.h][d?1:0];
  sheet.style.setProperty('--dbg',cta); sheet.style.setProperty('--dfg',lum(cta)>.35?'#000000e6':'#fff');
}
function render(){
  stage.querySelector('.ph')?.remove(); stage.querySelector('.foot')?.remove();
  stage.insertAdjacentHTML('beforeend',phone(st.h,st.m,st.v)+'<div class="foot"></div>');
  tickTime();
  const lk=stage.querySelector('.ph .lock');
  lk.setAttribute('role','button'); lk.tabIndex=0;
  lk.setAttribute('aria-label',`${HOSTS.find(x=>x.k===st.h).n} · MyUPI. Switch app, layout or theme`);
  lk.setAttribute('aria-haspopup','dialog');
  paint(); syncSheet();
  try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}
  history.replaceState(null,'',`#${st.h}/${st.v}/${st.m}`);
}

/* sheet */
function syncSheet(){
  sheet.classList.toggle('dk',st.m==='dark');
  sheet.querySelector('.hosts').innerHTML=HOSTS.map(x=>`<button class="hc" data-k="h" data-v="${x.k}" aria-pressed="${x.k===st.h}" aria-label="${x.n}"><span class="lock">${logo(x.k,st.m)}</span></button>`).join('');
  sheet.querySelectorAll('.seg2 button').forEach(b=>b.setAttribute('aria-pressed',st[b.dataset.k]===b.dataset.v));
}
let lastFocus=null;
function openSheet(){ lastFocus=document.activeElement; clearTimeout(sheet._t); sheet.classList.add('shown'); void sheet.offsetWidth; root.classList.add('open'); sheet.setAttribute('aria-hidden','false'); hideHint(true);
  setTimeout(()=>sheet.querySelector('[aria-pressed=true]')?.focus({preventScroll:true}),60); }
function closeSheet(){ root.classList.remove('open'); clearTimeout(sheet._t); sheet._t=setTimeout(()=>sheet.classList.remove('shown'),420); sheet.setAttribute('aria-hidden','true'); sheet.style.transform=''; lastFocus?.focus?.({preventScroll:true}); }
sheet.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.classList.contains('done')) return closeSheet();
  const k=b.dataset.k; if(!k||st[k]===b.dataset.v) return;
  st={...st,[k]:b.dataset.v}; render();
  sheet.querySelector(`[data-k="${k}"][data-v="${b.dataset.v}"]`)?.focus({preventScroll:true});
});
document.getElementById('scrim').addEventListener('click',closeSheet);
addEventListener('keydown',e=>{ if(e.key==='Escape'&&root.classList.contains('open')) closeSheet(); });
stage.addEventListener('click',e=>{ if(e.target.closest('.ph .lock')) openSheet(); });
stage.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.closest('.ph .lock')){e.preventDefault();openSheet();} });

/* drag the sheet down to close */
let y0=null,dy=0,t0=0;
sheet.addEventListener('pointerdown',e=>{ if(e.target.closest('button')) return; y0=e.clientY; dy=0; t0=performance.now(); sheet.classList.add('drag'); sheet.setPointerCapture(e.pointerId); });
sheet.addEventListener('pointermove',e=>{ if(y0===null) return; dy=Math.max(0,e.clientY-y0); sheet.style.transform=`translateY(${dy}px)`; });
const endDrag=()=>{ if(y0===null) return; sheet.classList.remove('drag'); const v=dy/Math.max(1,performance.now()-t0);
  y0=null; if(dy>sheet.offsetHeight*.3||v>.6) closeSheet(); else sheet.style.transform=''; };
sheet.addEventListener('pointerup',endDrag); sheet.addEventListener('pointercancel',endDrag);

/* one-time hint on phones */
const hint=document.getElementById('hint'); let hintT;
function hideHint(seen){ hint.classList.remove('on'); clearTimeout(hintT); if(seen) try{localStorage.setItem(KEY+'-hint','1')}catch(e){} }
function maybeHint(){ let seen=false; try{seen=!!localStorage.getItem(KEY+'-hint')}catch(e){}
  if(seen) return; setTimeout(()=>{hint.classList.add('on'); hintT=setTimeout(()=>hideHint(true),5000)},900); }

addEventListener('resize',paint);
addEventListener('hashchange',()=>{const s=readState(); if(JSON.stringify(s)!==JSON.stringify(st)){st=s;render();}});
render(); maybeHint();

/* warm every image so switching never flashes */
addEventListener('load',()=>setTimeout(()=>ASSETS.forEach(u=>{const i=new Image();i.src=u}),300));
if('serviceWorker' in navigator && location.protocol==='https:') { navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update());
  let had=!!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(had) location.reload(); had=true; }); }

/* ---------- motion ported from v49 ---------- */
const CALM=matchMedia('(prefers-reduced-motion: reduce)');
/* Spends: legend line under the bar rotates through the categories (first line = Figma's 46% Shopping) */
const SPC=[['Shopping',46,'#257de0'],['Entertainment',10,'#f47230'],['Investments',6,'#00b894'],['Travel',1,'#f2a600'],['Others',37,'#c9cdd4']];
let rotT=null,rotI=null;
function spendsLegend(){
  clearTimeout(rotT); clearInterval(rotI);
  const k=stage.querySelector('.ph .bar .k'); if(!k) return;
  k.classList.add('rot'); k.setAttribute('aria-hidden','true');
  k.innerHTML=SPC.map((c,i)=>`<div class="ri${i?'':' on'}"><i style="background:${c[2]}"></i><b>${c[1]}%</b><span>${c[0]}</span></div>`).join('');
  if(CALM.matches) return;
  const items=[...k.children]; let i=0;
  rotT=setTimeout(()=>{ rotI=setInterval(()=>{
    const cur=items[i]; i=(i+1)%items.length; const nx=items[i];
    cur.classList.remove('on'); cur.classList.add('off'); nx.classList.remove('off'); nx.classList.add('on');
    setTimeout(()=>cur.classList.remove('off'),500);
  },2600)},1200);
}
/* Autopay: exact v49 stack-then-fan (CSS keyframes deal33); load delays .45/.5/.55/.6s, tap replays with i*.05s */
function prepDeal(card){
  const tiles=[...card.querySelectorAll('.tile')];
  const cx=t=>t.offsetLeft+t.offsetWidth/2, mid=tiles.reduce((s,t)=>s+cx(t),0)/tiles.length;
  tiles.forEach((t,i)=>{
    const rot=(t.style.transform.match(/-?[\d.]+deg/)||['0deg'])[0];
    t.style.setProperty('--x',(mid-cx(t)).toFixed(1)+'px'); t.style.setProperty('--y','0px'); t.style.setProperty('--r',rot);
    t.style.zIndex=i+1; t.style.transform=''; t.classList.add('dl');
  });
  return tiles;
}
function deal(card,load){
  const tiles=[...card.querySelectorAll('.tile.dl')];
  card.classList.remove('go'); tiles.forEach(t=>{t.style.animation='none'}); void card.offsetWidth;
  tiles.forEach((t,i)=>{t.style.animation=''; t.style.animationDelay=(load?.45+i*.05:i*.05)+'s'});
  card.classList.add('go');
}
function motion(){
  spendsLegend();
  const ap=stage.querySelector('.ph .xc[aria-label^="Autopay"]'); if(!ap) return;
  ap.classList.add('ap'); prepDeal(ap); if(!CALM.matches) deal(ap,true);
  ap.addEventListener('click',()=>{ if(!CALM.matches) deal(ap,false); });
}
const _render=render; render=function(){ _render(); motion(); };
motion();
