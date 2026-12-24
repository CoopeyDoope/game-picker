'use strict';
const KEY='gamepicker2', OLD='gamepicker', MIN=20*60e3, MAX=8;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(q,el=document)=>el.querySelector(q), $$=(q,el=document)=>[...el.querySelectorAll(q)];
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');

/* ---------- dates ---------- */
const dstr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dstr(new Date());
const monday=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return dstr(d)};
const asDate=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const ago=s=>{const n=Math.round((asDate(today())-asDate(s))/864e5);return n<=0?'today':n===1?'yesterday':n<14?n+' days ago':asDate(s).toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
const mins=m=>m<60?m+' min':(m/60).toFixed(m<600&&m%60?1:0)+' h';

/* ---------- colours: case, dark, highlight, text, room ---------- */
const PAL=[
  ['#e4472f','#8e1f2b','#ffc24b','#fff4e2','#6b1822'],['#2f59dc','#142a7a','#7fd4f5','#f4f7ff','#152766'],
  ['#f0a51e','#a94e17','#fff0b8','#331606','#743a0e'],['#f07ba8','#a82c63','#ffe0a8','#3c0a24','#761c47'],
  ['#3fb98c','#10594b','#f4e38a','#06251f','#0d4a3f'],['#7a55d6','#3a2385','#ff9fb0','#fcf7ff','#341f75'],
  ['#5db9e8','#1f5f93','#fff3c4','#08263f','#174a75'],['#d08f60','#5e3324','#f5ddb5','#2a120a','#502d1d'],
  ['#a9bc3b','#4c5e1a','#fff4c2','#1e2806','#415118']];
const vars=g=>{const p=PAL[g.pal]||PAL[0];return `--c:${p[0]};--m:${p[1]};--h:${p[2]};--k:${p[3]};--room:${p[4]}`};

/* ---------- saved data ---------- */
const fresh=()=>({v:2,games:[],done:[],log:[],cur:null,main:null,swapWeek:'',filter:'any',sound:true,url:'',steam:[]});
const str=(v,n=200)=>typeof v==='string'?v.slice(0,n):'', num=(v,d=0)=>Number.isFinite(+v)&&v!==null&&v!==''?+v:d;
const list=v=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'):[];
const FEELS=['yes','ok','no'];
function cleanGame(g,i){return{id:str(String(g.id??''),40)||uid(),name:str(g.name,60)||'Untitled',pal:Math.abs(Math.trunc(num(g.pal,i)))%PAL.length,
  len:['quick','long'].includes(g.len)?g.len:'any',appid:Math.trunc(num(g.appid))||0,note:str(g.note,300),target:Math.max(0,num(g.target)),
  picked:num(g.picked),swapped:num(g.swapped),mins:num(g.mins),last:str(g.last,10),added:str(g.added,10)||today(),
  feels:list(g.feels).filter(f=>FEELS.includes(f.f)).map(f=>({d:str(f.d,10),f:f.f})),ach:g.ach&&num(g.ach.total)?{done:num(g.ach.done),total:num(g.ach.total)}:null,
  ended:str(g.ended,10)}}
function clean(o){
  const n=fresh();
  n.games=list(o.games).map(cleanGame).slice(0,MAX);n.done=list(o.done).map(cleanGame);
  n.log=list(o.log).map(l=>({id:str(l.id,40)||uid(),gid:str(l.gid,40),name:str(l.name,60),pal:Math.abs(Math.trunc(num(l.pal)))%PAL.length,appid:Math.trunc(num(l.appid)),day:/^\d{4}-\d\d-\d\d$/.test(l.day)?l.day:today(),min:num(l.min),feel:FEELS.includes(l.feel)?l.feel:'',note:str(l.note,300)}));
  const has=id=>n.games.some(g=>g.id===id);
  if(o.cur&&has(o.cur.id))n.cur={id:o.cur.id,day:str(o.cur.day,10),feel:FEELS.includes(o.cur.feel)?o.cur.feel:'',start:num(o.cur.start),base:o.cur.base==null?null:num(o.cur.base),rang:!!o.cur.rang};
  n.main=has(o.main)?o.main:null;n.swapWeek=str(o.swapWeek,10);n.filter=['any','quick','long'].includes(o.filter)?o.filter:'any';
  n.sound=o.sound!==false;n.url=/^https:\/\//.test(o.url||'')?str(o.url,300):'';
  n.steam=list(o.steam).map(x=>({name:str(x.name,120),minutes:num(x.minutes),appid:Math.trunc(num(x.appid)),last:num(x.last)}));
  return n;
}
function load(){
  try{const a=JSON.parse(localStorage.getItem(KEY));if(a)return clean(a)}catch(e){}
  // Carry the shelf over from version 1. The old data is left alone.
  try{const o=JSON.parse(localStorage.getItem(OLD));
    if(o)return clean({games:list(o.games).map(g=>({id:String(g.id),name:g.name,picked:g.picked,swapped:g.rerolled})),url:o.url})}catch(e){}
  return fresh();
}
let s=load(), saveFailed=false;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){if(!saveFailed){saveFailed=true;toast('This browser is not letting the app save')}}};
const game=id=>s.games.find(g=>g.id===id);
const swapUsed=()=>s.swapWeek===monday();
save();

/* ---------- sound ---------- */
let ac;
const wake=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume()}catch(e){}};
function tone(f,len=.08,type='triangle',vol=.16,delay=0){
  if(!s.sound||!ac)return;
  const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len);
}
const SCALE=[262,294,330,392,440,523,587,659];
const chord=(ns,gap=.07)=>ns.forEach((n,i)=>tone(n,.5,'triangle',.13,i*gap));
const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- artwork ---------- */
function rng(name){let h=2166136261;for(const c of name)h=Math.imul(h^c.codePointAt(0),16777619);
  return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}}
const ART=[
  (r,[c,m,h])=>{let o=`<circle cx="${50+r()*100}" cy="${60+r()*30}" r="${26+r()*16}" fill="${h}"/>`;
    for(let l=0;l<3;l++){let y=100+l*34,p=`M0 210V${y}`;for(let x=0;x<=200;x+=25)p+=`L${x} ${y-r()*46+12}`;o+=`<path d="${p}V210Z" fill="${m}" opacity="${.45+l*.27}"/>`}return o},
  (r,[c,m,h])=>{const x=40+r()*120,y=60+r()*80;let o='';for(let i=9;i>0;i--)o+=`<circle cx="${x}" cy="${y}" r="${i*20}" fill="${i%2?m:c}"/>`;return o+`<circle cx="${x}" cy="${y}" r="13" fill="${h}"/>`},
  (r,[c,m,h])=>{let o=`<circle cx="100" cy="98" r="56" fill="${h}"/><path d="M0 104H200V210H0Z" fill="${m}"/>`;
    for(let i=-9;i<10;i++)o+=`<path d="M${100+i*9} 104L${100+i*46} 210" stroke="${c}" stroke-width="2"/>`;
    for(let i=1;i<7;i++)o+=`<path d="M0 ${104+i*i*2.9}H200" stroke="${c}" stroke-width="2"/>`;return o},
  (r,[c,m,h])=>{let o='';for(let l=0;l<6;l++){const y=36+l*30,a=10+r()*12,f=r()*50;let p=`M-60 ${y}`;for(let x=-60;x<260;x+=50)p+=`q12.5 ${-a} 25 0t25 0`;
    o+=`<path d="${p}V230H-60Z" transform="translate(${f} 0)" fill="${l===2?h:l%2?m:c}"/>`}return o},
  (r,[c,m,h])=>{let o=`<circle cx="${40+r()*120}" cy="46" r="20" fill="${h}"/>`;for(let x=0;x<200;){const w=22+r()*20,t=60+r()*90;o+=`<path d="M${x} 210V${t}h${w-3}V210Z" fill="${m}"/>`;
    for(let y=t+10;y<200;y+=15)for(let k=x+5;k<x+w-9;k+=10)if(r()>.45)o+=`<path d="M${k} ${y}h5v7h-5Z" fill="${h}"/>`;x+=w}return o},
  (r,[c,m,h])=>{let o='';for(let y=0;y<6;y++)for(let x=0;x<5;x++){const X=x*40,Y=y*40,f=r()>.5;
    o+=f?`<path d="M${X+20} ${Y}a20 20 0 0 1-20 20M${X+40} ${Y+20}a20 20 0 0 0-20 20"/>`:`<path d="M${X+20} ${Y}a20 20 0 0 0 20 20M${X} ${Y+20}a20 20 0 0 1 20 20"/>`}
    return `<g fill="none" stroke="${m}" stroke-width="13">${o}</g><circle cx="${40*(1+Math.floor(r()*4))}" cy="${40*(1+Math.floor(r()*3))}" r="12" fill="${h}"/>`},
  (r,[c,m,h])=>{const x=60+r()*80,n=12+2*Math.floor(r()*4);let o='';for(let i=0;i<n;i+=1){const a=i/n*6.283,b=(i+.5)/n*6.283;
    o+=`<path d="M${x} 110L${x+300*Math.cos(a)} ${110+300*Math.sin(a)}L${x+300*Math.cos(b)} ${110+300*Math.sin(b)}Z" fill="${m}"/>`}
    return o+`<circle cx="${x}" cy="110" r="42" fill="${c}"/><circle cx="${x}" cy="110" r="30" fill="${h}"/>`},
  (r,[c,m,h,k])=>{let o='';for(let y=0;y<6;y++)for(let x=0;x<5;x++){const X=x*50+(y%2?25:0)-10,Y=y*42-6;if(r()<.16)continue;
    o+=`<path d="M${X} ${Y}l25-14 25 14-25 14Z" fill="${r()>.8?'#fff':h}"/><path d="M${X} ${Y}v28l25 14v-28Z" fill="${m}"/><path d="M${X+50} ${Y}v28l-25 14v-28Z" fill="${m}" opacity=".6"/>`}return o}];
function titleScale(name){
  const w=name.split(/\s+/),long=Math.max(...w.map(x=>x.length));
  let k=Math.min(.25,.86/(long*.5));
  for(;k>.07;k-=.01){let lines=1,at=0;for(const x of w){const l=x.length*.49*k;if(at&&at+l+.2*k>.86){lines++;at=0}at+=l+.2*k}if(lines*k*1.06<=.43)break}
  return k;
}
function cover(g,img=true){
  const r=rng(g.name),p=PAL[g.pal]||PAL[0];
  return `<div class="cover" style="${vars(g)}"><svg class="art" viewBox="0 0 200 204" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[Math.floor(r()*ART.length)](r,p)}</svg>`+
    `<div class="t" style="font-size:calc(var(--W)*${titleScale(g.name).toFixed(3)})"><span>${esc(g.name)}</span></div>`+
    (img&&g.appid?`<img alt="" loading="lazy" src="https://cdn.cloudflare.steamstatic.com/steam/apps/${g.appid}/library_600x900.jpg">`:'')+`</div>`;
}
// If Steam has no art for a game, drop the image and show the drawn cover
document.addEventListener('error',e=>{if(e.target.matches&&e.target.matches('.cover img'))e.target.remove()},true);
const spineText=(name,h=200)=>Math.min(21,(h-50)/(name.length*.47)).toFixed(1);
const MOUTH={yes:'M13 26q9 12 18 0Z',ok:'M14 29h16',no:'M13 33q9-10 18 0'};
const NAMES={yes:'Buzzing',ok:'Fine',no:'Groaned'};
const face=f=>`<svg class="face" viewBox="0 0 44 44" role="img" aria-label="${NAMES[f]}"><circle cx="22" cy="22" r="20" fill="${{yes:'#ffce5c',ok:'#b5cbbd',no:'#f2846b'}[f]}"/><g stroke="#1c1a12" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="${f==='yes'?'#1c1a12':'none'}"><path d="${MOUTH[f]}"/><path d="M15 17v${f==='ok'?1:3}M29 17v${f==='ok'?1:3}"/>${f==='no'?'<path d="M11 12l7 2M33 12l-7 2"/>':''}</g></svg>`;

/* ---------- Steam ---------- */
const nkey=n=>n.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const onSteam=g=>s.steam.find(x=>g.appid?x.appid===g.appid:nkey(x.name)===nkey(g.name));
const total=g=>{const x=onSteam(g);return x?x.minutes:g.mins};
// Written every half hour by the GitHub job. A Worker address in Settings is used instead if there is one.
const DATA='https://raw.githubusercontent.com/CoopeyDoope/game-picker/data/steam.json';
let steamState='';
async function sync(){
  steamState='Checking Steam…';
  try{
    const r=await fetch(s.url||DATA,{cache:'no-store'});
    if(r.status===404&&!s.url){steamState='Not connected yet. Run the Steam job on GitHub first.';return false}if(!r.ok)throw 0;
    const d=await r.json(),l=Array.isArray(d)?d:d.games;if(!Array.isArray(l))throw 0;
    if(!l.length){steamState='Steam sent no games. Set Game details to Public in your Steam privacy settings.';return false}
    s.steam=clean({steam:l}).steam;
    s.games.forEach(g=>{const x=onSteam(g);if(x&&x.appid)g.appid=x.appid;
      const a=x&&(l.find(y=>y.appid===x.appid)||{}).ach;if(a&&num(a.total))g.ach={done:num(a.done),total:num(a.total)}});
    if(s.cur&&s.cur.start&&s.cur.base===null){const x=onSteam(game(s.cur.id));if(x)s.cur.base=x.minutes}
    steamState=plural(l.length,'game')+' found on Steam'+(d.updated?`, updated ${new Date(num(d.updated)).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}`:'')+(s.steam[0].appid?'':'. Update your Worker code to get covers and achievements.');
    save();return true;
  }catch(e){steamState=s.url?'Could not reach Steam. Check the Worker address.':'Could not load the Steam data. Try again in a minute.';return false}
}
async function achievements(g){
  if(!s.url||!g.appid)return;
  try{const u=new URL(s.url);u.searchParams.set('achievements',g.appid);const a=await(await fetch(u)).json();
    if(a&&a.total>0){g.ach={done:num(a.done),total:num(a.total)};save()}}catch(e){}
}

/* ---------- small UI ---------- */
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('show'),2800)}
const sheet=$('#sheet');
function openSheet(title,html,close='Close'){
  sheet.innerHTML=`<div class="head"><h2>${esc(title)}</h2>${close?`<button class="x" data-close>${close}</button>`:''}</div>${html}`;
  sheet.dataset.stay=close?'':'1';if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
}
sheet.addEventListener('click',e=>{if(e.target.closest('[data-close]')||(e.target===sheet&&!sheet.dataset.stay))sheet.close()});
sheet.addEventListener('cancel',e=>{if(sheet.dataset.stay)e.preventDefault()});
const seg=(id,opts,val)=>`<div class="pickrow" id="${id}">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${v===val}">${t}</button>`).join('')}</div>`;
function onSeg(id,fn){$$('#'+id+' button').forEach(b=>b.onclick=()=>{$$('#'+id+' button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset.v)})}

/* ---------- shelf ---------- */
const fits=g=>s.filter==='any'||g.len==='any'||g.len===s.filter;
function headline(){
  const n=s.games.length,m=game(s.main),t=s.log.filter(l=>l.day===today());
  if(!n)return['Your shelf is empty.','Add up to eight games you actually want to play. The app picks, you play.'];
  if(n===1)return['One game down, one more to go.','It takes at least two to make a draw.'];
  if(m)return[`Sticking with ${m.name}.`,m.note?`You left off here: ${m.note}`:'No draw until it is finished, or you take the bookmark off.'];
  if(t.length)return[`${mins(t.reduce((a,l)=>a+l.min,0))} played today.`,'Fancy another? The shelf is ready.'];
  return[`${n} games. One gets played.`,swapUsed()?'This week\'s swap is used, so what comes out is what you play.':'You have one swap this week. Spend it wisely.'];
}
function renderHome(){
  const [h,l]=headline(),ok=s.games.filter(fits),m=game(s.main);
  $('#home').innerHTML=`<h1>${esc(h)}</h1><p class="lede">${esc(l)}</p>
  <div class="shelf"><div class="row">${s.games.map(g=>{
    const tall=208+Math.floor(rng(g.name+'h')()*36),grow=1+Math.min(total(g)/60/60,1)*.55;
    return `<button class="spine${g.id===s.main?' main':''}${fits(g)||m?'':' dim'}" data-id="${esc(g.id)}" aria-label="${esc(g.name)}, open details" style="${vars(g)};flex:${grow.toFixed(2)} 1 0;height:${(tall/252*100).toFixed(1)}%"><i></i><b style="font-size:${spineText(g.name,innerHeight<=700?tall*.85:tall)}px">${esc(g.name)}</b></button>`}).join('')}
    ${s.games.length<MAX?'<button class="slot" id="add" aria-label="Add a game">+</button>':''}</div><div class="plank"></div></div>
  ${s.games.length>1&&!m?seg('filter',[['any','Any time'],['quick','Quick go'],['long','Long sit-down']],s.filter):'<div style="height:46px"></div>'}
  ${s.games.length<2?`<button class="go" id="add2">${s.games.length?'Add another game':'Add your first game'}</button>`
    :`<button class="go" id="draw" ${ok.length||m?'':'disabled'}>${m?'Get it off the shelf':'Pull one out'}</button>`}
  <p class="hint">${s.games.length>1&&!ok.length&&!m?'Nothing on the shelf suits that. Tap a game to change its session length.':s.games.length?'Tap a spine to see or change a game.':''}</p>
  ${s.done.length?`<section class="done"><h2>Finished</h2><div class="trophies">${s.done.map(g=>`<button data-done="${esc(g.id)}" aria-label="${esc(g.name)}, finished">${cover(g)}</button>`).join('')}</div><div class="plank"></div></section>`:''}`;
  $$('#home .spine').forEach(b=>b.onclick=()=>gameSheet(game(b.dataset.id)));
  $$('#home [data-done]').forEach(b=>b.onclick=()=>doneSheet(s.done.find(g=>g.id===b.dataset.done)));
  $$('#add,#add2').forEach(b=>b.onclick=addSheet);
  if($('#filter'))onSeg('filter',v=>{s.filter=v;save();renderHome()});
  if($('#draw'))$('#draw').onclick=()=>{wake();draw()};
}

/* ---------- the draw ---------- */
let busy=false;
// Games you have not touched for a while get slightly better odds
function choose(pool){
  const w=pool.map(g=>1+Math.min(g.last?(asDate(today())-asDate(g.last))/864e5:14,14)/7);
  let r=Math.random()*w.reduce((a,b)=>a+b,0);
  return pool[Math.max(0,w.findIndex(x=>(r-=x)<0))];
}
async function draw(not){
  if(busy)return;busy=true;
  const m=!not&&game(s.main);
  let pool=s.games.filter(g=>g.id!==not&&fits(g));if(!pool.length)pool=s.games.filter(g=>g.id!==not);
  const g=m||choose(pool);
  scrollTo({top:0,behavior:calm?'auto':'smooth'});
  $$('#home button,#nav button').forEach(b=>b.disabled=true);
  const spines=$$('#home .spine'),order=spines.filter(b=>m?b.dataset.id===g.id:pool.some(p=>p.id===b.dataset.id));
  const end=order.findIndex(b=>b.dataset.id===g.id),n=order.length;
  if(!m&&!calm&&n>1){
    // Run a finger back and forth along the spines, slowing to a stop on the pick
    const path=[];let i=0,d=1;while(path.length<22||i!==end){path.push(i);if(i+d<0||i+d>=n)d=-d;i+=d}path.push(end);
    for(let k=0;k<path.length;k++){
      const left=path.length-1-k,ms=42+260*Math.pow(1-Math.min(left,14)/14,2.6),el=order[path[k]];
      el.animate([{transform:'none'},{transform:'translateY(-20px) rotate(-2.5deg)',offset:.25},{transform:'none'}],{duration:Math.max(240,ms*1.7),easing:'ease-out'});
      tone(SCALE[Math.round(path[k]/Math.max(1,n-1)*7)],.09);buzz(6);await wait(ms);
    }
    await wait(180);
  }
  g.picked++;s.cur={id:g.id,day:today(),feel:'',start:0,base:null,rang:false};save();
  await showCase(g,spines.find(b=>b.dataset.id===g.id));
  busy=false;reveal();achievements(g).then(()=>refreshBack(g));
}

/* ---------- the case ---------- */
let rot={x:0,y:-18},W=200;
const pose=()=>{const b=$('#box');if(b)b.style.transform=`perspective(1100px) rotateX(${rot.x}deg) rotateY(${rot.y}deg)`};
function tween(ms,fn,ease=t=>1-Math.pow(1-t,3)){
  if(calm){fn(1);return Promise.resolve()}
  return new Promise(res=>{const t0=performance.now();const f=t=>{const p=Math.min(1,Math.max(0,(t-t0)/ms));fn(ease(p));p<1?requestAnimationFrame(f):res()};requestAnimationFrame(f)});
}
function backHTML(g){
  const c=f=>g.feels.filter(x=>x.f===f).length,t=total(g);
  return `<h3>${esc(g.name)}</h3><dl><dt>Played</dt><dd>${t?mins(t):'Not yet'}</dd><dt>Pulled out</dt><dd>${g.picked===1?'Once':g.picked+' times'}</dd>
  <dt>Buzzing</dt><dd>${c('yes')}</dd><dt>Groaned</dt><dd>${c('no')}</dd>${g.target?`<dt>To finish</dt><dd>${Math.min(100,Math.round(t/60/g.target*100))}% there</dd>`:''}
  ${g.ach?`<dt>Achievements</dt><dd>${g.ach.done} of ${g.ach.total}</dd>`:''}</dl>${g.note?`<p>${esc(g.note)}</p>`:''}`;
}
const refreshBack=g=>{const b=$('#box .back');if(b&&s.cur&&s.cur.id===g.id)b.innerHTML=backHTML(g)};
async function showCase(g,from){
  const stage=$('#stage'),spot=$('#spot');
  $('#panel').innerHTML='';stage.hidden=false;document.body.classList.add('locked');
  stage.style.cssText=vars(g)+`;--glow:${PAL[g.pal][1]}`;
  W=Math.round(Math.min(260,innerWidth*.62,innerHeight*.45/1.5));const H=W*1.5;
  const r=from&&from.getBoundingClientRect(),D=Math.round(Math.min(W*.2,r?H*r.width/r.height:W*.16));
  spot.style.cssText=`--W:${W}px;width:${W}px;height:${H}px;margin-left:${-W/2}px`;
  const z=`translateZ(${D/2}px)`,side=(a)=>`<div class="side" style="width:${D}px;margin-left:${-D/2}px;transform:rotateY(${a}deg) translateZ(${W/2}px)">`;
  spot.innerHTML=`<div id="ground"></div><div id="box"><div class="front" style="transform:${z}">${cover(g)}<div class="veil" hidden></div><div class="shade"></div></div>
  <div class="back" style="transform:rotateY(180deg) ${z}">${backHTML(g)}</div>
  ${side(-90)}<div class="spine" style="${vars(g)}"><i></i><b style="font-size:${spineText(g.name,H)}px">${esc(g.name)}</b></div></div>
  ${side(90)}<div style="height:100%;background:var(--m)"></div></div></div>`;
  $$('#box img').forEach(i=>i.loading='eager');
  const flood=$('#flood');
  if(!r||calm){rot={x:0,y:-18};pose();return}
  // Start exactly where the spine sits on the shelf, then lift, travel and turn
  const t=spot.getBoundingClientRect(),dx=r.left+r.width/2-t.left-t.width/2,dy=r.top+r.height/2-t.top-t.height/2,s0=r.height/H*(1100-W/2)/1100;
  const put=(x,y,k)=>spot.style.transform=`translate(${x}px,${y}px) scale(${k})`;
  flood.style.clipPath='circle(0px at 50% 50%)';$('#ground').style.opacity=0;
  rot={x:0,y:90};pose();put(dx,dy,s0);from.style.visibility='hidden';
  tone(196,.25,'sine',.2);
  await tween(340,p=>put(dx,dy-54*p,s0));
  const ox=r.left+r.width/2,oy=r.top+r.height/2,R=Math.hypot(innerWidth,innerHeight);
  setTimeout(()=>{chord([392,523,659,784]);buzz([20,40,40])},420);
  await tween(900,p=>{put(dx*(1-p),(dy-54)*(1-p),s0+(1-s0)*p);rot.y=90-108*p;rot.x=Math.sin(p*Math.PI)*9;pose();
    flood.style.clipPath=`circle(${R*Math.min(1,p*1.15)}px at ${ox}px ${oy}px)`;$('#ground').style.opacity=p},t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2);
  spot.style.transform='';flood.style.clipPath='';
}
function closeStage(){
  $('#stage').hidden=true;$('#panel').innerHTML='';$('#spot').innerHTML='';document.body.classList.remove('locked');clearInterval(tick);
  $$('#nav button').forEach(b=>b.disabled=false);tab('home');
}
// Drag to turn the case, tap to flip it
{let d=null;const spot=$('#spot');
  spot.addEventListener('pointerdown',e=>{if(busy)return;d={x:e.clientX,y:e.clientY,ry:rot.y,rx:rot.x,moved:false};spot.setPointerCapture(e.pointerId)});
  spot.addEventListener('pointermove',e=>{if(!d)return;const x=e.clientX-d.x,y=e.clientY-d.y;if(Math.hypot(x,y)>6)d.moved=true;rot.y=d.ry+x*.75;rot.x=Math.max(-28,Math.min(28,d.rx-y*.3));pose()});
  const up=()=>{if(!d)return;const flip=!d.moved,from={...rot};d=null;
    const turn=Math.round((from.y+18)/180)+(flip?1:0),to=turn*180-(turn%2?-10:18);
    if(flip)tone(330,.07);tween(520,p=>{if(d)return;rot.y=from.y+(to-from.y)*p;rot.x=from.x*(1-p);pose()})};
  spot.addEventListener('pointerup',up);spot.addEventListener('pointercancel',up)}

/* ---------- gut check, then play ---------- */
const panel=h=>{$('#panel').innerHTML=`<div class="enter">${h}</div>`};
function reveal(){
  const g=game(s.cur.id);
  if(s.cur.feel)return decided();
  panel(`<h1>${esc(g.name)}</h1><p class="say">${g.note?'Last time: '+esc(g.note):'First reaction, no thinking.'}</p>
    <div class="faces">${FEELS.map(f=>`<button data-f="${f}">${face(f)}${NAMES[f]}</button>`).join('')}</div>`);
  $$('#panel [data-f]').forEach(b=>b.onclick=()=>{wake();const f=b.dataset.f;s.cur.feel=f;g.feels.push({d:today(),f});save();
    f==='yes'?chord([523,659,784],.05):f==='no'?chord([294,220],.12):tone(392,.2);decided()});
}
function decided(){
  const g=game(s.cur.id),f=s.cur.feel,no=g.feels.filter(x=>x.f==='no').length,sour=f==='no'&&no>=3&&no>g.feels.length/2,can=f!=='yes'&&!swapUsed()&&s.games.length>1&&g.id!==s.main;
  const say=f==='yes'?'That is your answer. Go and play it.':f==='ok'?'Give it 20 minutes. Fine often turns into good.'
    :sour?`You have groaned at this ${no} times out of ${g.feels.length}. Is it only here out of guilt?`
    :can?'Good to know. Swap it, or give it 20 minutes and see.':'Good to know. Give it 20 minutes, then you are free.';
  panel(`<h1>${esc(g.name)}</h1><p class="say">${say}</p><button class="go" id="play">${f==='no'?'Give it 20 minutes':'Start playing'}</button>
    ${can?'<button class="quiet" id="swap">Use this week\'s swap</button>':''}${sour?'<button class="quiet" id="drop">Take it off the shelf</button>':''}`);
  $('#play').onclick=()=>{wake();const x=onSteam(g);s.cur.start=Date.now();s.cur.base=x?x.minutes:null;save();chord([262,392,523]);session();sync()};
  if(can)$('#swap').onclick=()=>{wake();s.swapWeek=monday();g.swapped++;s.cur=null;save();closeStage();draw(g.id)};
  if(sour)$('#drop').onclick=()=>{if(confirm(`Take ${g.name} off the shelf?`)){s.games=s.games.filter(x=>x!==g);s.cur=null;save();closeStage();toast(`${g.name} is off the shelf`)}};
}
let tick;
function session(){
  const g=game(s.cur.id);clearInterval(tick);
  panel(`<div class="big clock" id="clock"></div><p class="say" id="csay"></p><div id="cbtn"></div>`);
  let mode='';
  const step=()=>{
    if(!s.cur||!s.cur.start)return clearInterval(tick);
    const el=Date.now()-s.cur.start,left=MIN-el,t=left>0?Math.ceil(left/1000):Math.floor(el/1000),h=Math.floor(t/3600);
    $('#clock').textContent=(h?h+':':'')+String(Math.floor(t/60)%60).padStart(h?2:1,'0')+':'+String(t%60).padStart(2,'0');
    const v=$('#box .veil');v.hidden=left<=0;v.style.height=Math.max(0,left/MIN*100)+'%';
    const m=left>0?'lock':'free';if(m===mode)return;mode=m;
    $('#csay').textContent=m==='lock'?'Locked in. Put the phone down and play.':'Your 20 minutes are up. Carry on as long as you like.';
    $('#cbtn').innerHTML=m==='lock'?'<button class="quiet">Something came up</button>':'<button class="go">Finish for now</button>';
    $('#cbtn button').onclick=()=>wrapSheet(g);
    if(m==='free'&&!s.cur.rang){s.cur.rang=true;save();chord([523,659,784,1047],.12);buzz([80,60,80])}
  };
  step();tick=setInterval(step,500);
}
async function wrapSheet(g){
  const el=Math.max(1,Math.round((Date.now()-s.cur.start)/6e4)),long=el>360;let m=long?60:el,touched=false;
  const c=s.cur;
  openSheet('How far did you get?',`<p class="sub" id="wsub">${long?'The clock was left running, so check the time is right.':'Your note comes back next time this game is pulled out.'}</p>
    <div class="lab">Minutes played</div><div class="step"><button type="button" data-d="-5" aria-label="5 minutes less">−</button><output id="wm">${m}</output><button type="button" data-d="5" aria-label="5 minutes more">+</button></div>
    <label for="wn">Where did you leave off?</label><textarea id="wn" maxlength="300" placeholder="Just reached the second boss"></textarea>
    <button type="button" class="toggle" role="switch" aria-checked="false" id="wf">I finished the game<span></span></button>
    <button class="go" id="ws">Save</button>`,'Keep playing');
  const show=()=>$('#wm').textContent=m;
  $$('.step button',sheet).forEach(b=>b.onclick=()=>{touched=true;m=Math.max(1,Math.min(1440,m+ +b.dataset.d));show()});
  $('#wf').onclick=e=>{const b=e.currentTarget;b.setAttribute('aria-checked',b.getAttribute('aria-checked')!=='true')};
  $('#ws').onclick=()=>{
    const note=$('#wn').value.trim(),fin=$('#wf').getAttribute('aria-checked')==='true';
    s.log.push({id:uid(),gid:g.id,name:g.name,pal:g.pal,appid:g.appid,day:dstr(new Date(c.start)),min:m,feel:c.feel,note});
    g.mins+=m;g.last=today();if(note)g.note=note;s.cur=null;save();sheet.close();clearInterval(tick);
    fin?finish(g):(closeStage(),toast(`${mins(m)} of ${g.name} saved`));
  };
  if(await sync()&&s.url&&c.base!==null&&!touched&&sheet.open&&$('#wm')){const x=onSteam(g),d=x?x.minutes-c.base:0;if(d>0){m=d;show();$('#wsub').textContent=`Steam counted ${plural(d,'minute')} since you started.`}}
}
async function finish(g){
  s.games=s.games.filter(x=>x!==g);if(s.main===g.id)s.main=null;g.ended=today();s.done.unshift(g);save();
  if($('#stage').hidden)await showCase(g);
  const l=s.log.filter(x=>x.gid===g.id),t=total(g);
  const v=$('#box .veil');if(v)v.hidden=true;
  panel(`<h1>${esc(g.name)}, finished.</h1><p class="say">${t?mins(t)+' played in total'+(l.length?`, ${plural(l.length,'session')} logged here`:'')+'. ':''}That is one you saw through to the end.</p><button class="go" id="up">Put it on the finished shelf</button>`);
  $('#up').onclick=()=>{closeStage();toast('There is a free space on your shelf')};
  chord([392,523,659,784,1047],.11);buzz([60,40,60,40,120]);
  const y=rot.y;tween(1700,p=>{rot.y=y+(342-y)*p;pose()}).then(()=>{rot.y=-18;pose()});
}

/* ---------- sheets ---------- */
const LEN=[['any','Either'],['quick','Quick go'],['long','Long sit-down']];
function newGame(name,appid=0){
  const used=PAL.map((_,i)=>s.games.filter(g=>g.pal===i).length),low=Math.min(...used),opts=used.flatMap((u,i)=>u===low?[i]:[]);
  return cleanGame({name,appid,pal:opts[Math.floor(rng(name)()*opts.length)]},0);
}
function addSheet(){
  let len='any';
  openSheet('Add a game',`<label for="an" style="margin-top:0">Name</label><input id="an" maxlength="60" autocomplete="off" autocapitalize="words" enterkeyhint="done">
    <div class="lab">Best for</div>${seg('al',LEN,'any')}<button class="go" id="as">Add to shelf</button>
    ${s.steam.length?'<div class="lab" style="margin-top:28px">Or pick from your Steam library</div><ul class="lib" id="lib"></ul>':''}`);
  onSeg('al',v=>len=v);
  const put=(name,appid)=>{
    if(s.games.length>=MAX)return toast('The shelf is full. Finish or remove a game first.');
    if(s.games.some(g=>nkey(g.name)===nkey(name)))return toast(`${name} is already on the shelf`);
    const g=newGame(name,appid);g.len=len;s.games.push(g);const x=onSteam(g);if(x&&x.appid)g.appid=x.appid;save();sheet.close();renderHome();
    const el=$$('#home .spine').pop();if(!calm)el.animate([{transform:'translateY(-260px) rotate(5deg)'},{transform:'none',offset:.6},{transform:'translateY(-9px)',offset:.78},{transform:'none'}],{duration:620,easing:'ease-in'});
    wake();setTimeout(()=>tone(130,.14,'sine',.3),370);
  };
  $('#as').onclick=()=>{const n=$('#an').value.trim();n?put(n,0):$('#an').focus()};
  const lib=()=>{if(!$('#lib'))return;const q=nkey($('#an').value);
    const l=s.steam.filter(x=>x.name&&(!q||nkey(x.name).includes(q))&&!s.games.some(g=>nkey(g.name)===nkey(x.name))).sort((a,b)=>b.last-a.last||b.minutes-a.minutes).slice(0,25);
    $('#lib').innerHTML=l.map((x,i)=>`<li><button data-i="${i}">${cover({name:x.name,pal:i%PAL.length,appid:x.appid})}<span><strong>${esc(x.name)}</strong><span class="sub">${x.minutes?mins(x.minutes)+' played':'Never played'}</span></span></button></li>`).join('');
    $$('#lib button').forEach(b=>b.onclick=()=>put(l[b.dataset.i].name.slice(0,60),l[b.dataset.i].appid))};
  $('#an').oninput=lib;$('#an').onkeydown=e=>{if(e.key==='Enter')$('#as').click()};lib();
}
function gameSheet(g){
  const t=total(g),done=()=>{const n=$('#gn').value.trim();if(n)g.name=n;g.note=$('#gt').value.trim();g.target=Math.max(0,num($('#gh').value));save();renderHome()};
  const pct=g.target?Math.min(100,Math.round(t/60/g.target*100)):0;
  openSheet(g.name,`<p class="sub">${t?mins(t)+' played'+(onSteam(g)?' on Steam':''):'Not played yet'}${g.last?', last '+ago(g.last):''}${g.ach?`. ${g.ach.done} of ${g.ach.total} achievements`:''}</p>
    ${g.target?`<div class="bar" role="img" aria-label="${pct}% there"><i style="width:${pct}%"></i></div>`:''}
    <div class="two"><button class="btn" id="gm">${s.main===g.id?'Take bookmark off':'Stick with this one'}</button><button class="btn" id="gf">I finished it</button></div>
    <label for="gt">Where you left off</label><textarea id="gt" maxlength="300">${esc(g.note)}</textarea>
    <div class="lab">Best for</div>${seg('gl',LEN,g.len)}
    <label for="gh">Hours it takes to finish</label><input id="gh" type="number" inputmode="decimal" min="0" max="999" value="${g.target||''}" placeholder="Optional, shows your progress">
    <label for="gn">Name</label><input id="gn" maxlength="60" value="${esc(g.name)}">
    <div class="lab">Case colour</div><div class="swatches">${PAL.map((p,i)=>`<button type="button" data-p="${i}" aria-label="Colour ${i+1}" aria-pressed="${i===g.pal}" style="background:${p[0]};--m:${p[1]}"></button>`).join('')}</div>
    <button class="go" id="gs">Save changes</button><button class="quiet danger" id="gr">Remove from shelf</button>`);
  let len=g.len,pal=g.pal;onSeg('gl',v=>len=v);
  $$('.swatches button',sheet).forEach(b=>b.onclick=()=>{pal=+b.dataset.p;$$('.swatches button',sheet).forEach(x=>x.setAttribute('aria-pressed',x===b))});
  const keep=()=>{g.len=len;g.pal=pal;done()};
  $('#gs').onclick=()=>{keep();sheet.close();toast('Changes saved')};
  $('#gm').onclick=()=>{s.main=s.main===g.id?null:g.id;keep();sheet.close()};
  $('#gf').onclick=()=>{if(!confirm(`Move ${g.name} to the finished shelf?`))return;keep();sheet.close();wake();finish(g)};
  $('#gr').onclick=()=>{if(!confirm(`Remove ${g.name} from the shelf?`))return;s.games=s.games.filter(x=>x!==g);if(s.main===g.id)s.main=null;save();sheet.close();renderHome()};
}
function doneSheet(g){
  openSheet(g.name,`<p class="sub">Finished ${ago(g.ended)}${total(g)?', '+mins(total(g))+' played':''}.</p>
    <button class="go" id="db">Put it back on the shelf</button><button class="quiet danger" id="dx">Delete it</button>`);
  $('#db').onclick=()=>{if(s.games.length>=MAX)return toast('The shelf is full. Finish or remove a game first.');s.done=s.done.filter(x=>x!==g);g.ended='';s.games.push(g);save();sheet.close();renderHome()};
  $('#dx').onclick=()=>{if(confirm(`Delete ${g.name}? Its diary entries stay.`)){s.done=s.done.filter(x=>x!==g);save();sheet.close();renderHome()}};
}
function settings(){
  openSheet('Settings',`<button class="toggle" role="switch" aria-checked="${s.sound}" id="so">Sound<span></span></button>
    <div class="lab">Steam</div><p class="sub" id="ss">${esc(steamState||'Not connected')}</p>
    <details${s.url?' open':''}><summary>Use a Cloudflare Worker instead</summary><label for="su">Worker address</label><input id="su" type="url" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="https://" value="${esc(s.url)}"></details>
    <button class="btn" style="width:100%;margin-top:12px" id="sc">Check Steam now</button>
    <div class="lab" style="margin-top:28px">Backup</div><p class="sub">Everything lives on this phone. Save a copy now and then.</p>
    <div class="two"><button class="btn" id="sx">Save a backup</button><button class="btn" id="si">Load a backup</button></div><input type="file" id="sf" accept=".json,application/json" hidden>`);
  $('#so').onclick=e=>{s.sound=!s.sound;e.currentTarget.setAttribute('aria-checked',s.sound);save();wake();tone(523,.15)};
  $('#sc').onclick=async()=>{const u=$('#su').value.trim();if(u&&!/^https:\/\//.test(u)){$('#ss').textContent='The address needs to start with https://';return}
    s.url=u;save();$('#ss').textContent='Checking Steam…';await sync();if($('#ss'))$('#ss').textContent=steamState;if(!busy)renderHome()};
  $('#sx').onclick=async()=>{
    const f=new File([JSON.stringify(s)],`game-picker-${today()}.json`,{type:'application/json'});
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)};
  $('#si').onclick=()=>$('#sf').click();
  $('#sf').onchange=async e=>{const f=e.target.files[0];if(!f)return;let o;
    try{o=JSON.parse(await f.text());if(!o||!Array.isArray(o.games)||!Array.isArray(o.log))throw 0}catch(x){return toast('That file is not a Game Picker backup')}
    if(!confirm('Replace everything on this phone with the backup?'))return;s=clean(o);save();sheet.close();resume();toast('Backup loaded')};
}

/* ---------- diary ---------- */
function insight(){
  const gs=[...s.games,...s.done].filter(g=>g.feels.length>=2),rate=(g,f)=>g.feels.filter(x=>x.f===f).length/g.feels.length;
  const bad=[...s.games].filter(g=>g.feels.length>=2).sort((a,b)=>rate(b,'no')-rate(a,'no'))[0],good=gs.sort((a,b)=>rate(b,'yes')-rate(a,'yes'))[0];
  if(bad&&rate(bad,'no')>.5)return`You keep groaning at ${bad.name}. It might be time to let it go.`;
  if(good&&rate(good,'yes')>.5)return`${good.name} gets you every time. Consider sticking with it until it is done.`;
  return'Your gut has not made its mind up yet. A few more draws will tell.';
}
function renderDiary(){
  const el=$('#diary');
  if(!s.log.length&&!s.games.some(g=>g.feels.length)){el.innerHTML='<h1>Nothing in the diary yet.</h1><p class="lede">Pull out a game and play it. Your sessions, notes and gut reactions collect here.</p>';return}
  const week=s.log.filter(l=>l.day>=monday()),wm=week.reduce((a,l)=>a+l.min,0),by={};
  s.log.forEach(l=>{if(!by[l.day]||l.min>by[l.day].min)by[l.day]=l});
  const st=asDate(monday());st.setDate(st.getDate()-28);let cal='MTWTFSS'.split('').map(d=>`<span class="dow">${d}</span>`).join('');
  for(let i=0;i<35;i++){const d=new Date(st);d.setDate(st.getDate()+i);const k=dstr(d),l=by[k];
    cal+=`<span class="${l?'on':''}${k===today()?' now':''}${k>today()?' off':''}" ${l?`style="${vars(l)}"`:''} aria-label="${d.toLocaleDateString('en-GB',{day:'numeric',month:'long'})}${l?', '+esc(l.name):''}">${d.getDate()}</span>`}
  const guts=[...s.games,...s.done].filter(g=>g.feels.length);
  el.innerHTML=`<h1>${wm?mins(wm)+' played this week.':'A quiet week so far.'}</h1><div class="insight">${esc(insight())}</div>
  <section class="block"><h2>Last five weeks</h2><p class="lede" style="margin-top:4px">Each day takes the colour of the game you played most.</p><div class="cal">${cal}</div></section>
  ${guts.length?`<section class="block"><h2>Gut reactions</h2>${guts.map(g=>`<div class="gut"><strong>${esc(g.name)}</strong><div>${g.feels.slice(-6).map(f=>face(f.f)).join('')}</div></div>`).join('')}</section>`:''}
  ${s.log.length?`<section class="block"><h2>Sessions</h2>${s.log.slice(-30).reverse().map(l=>`<div class="log">${cover(l)}<div><strong>${esc(l.name)}</strong><p>${mins(l.min)}, ${ago(l.day)}</p>${l.note?`<q>${esc(l.note)}</q>`:''}</div></div>`).join('')}</section>`:''}`;
}

/* ---------- start-up ---------- */
function tab(t){
  if(t==='settings')return settings();
  $('#home').hidden=t!=='home';$('#diary').hidden=t!=='diary';t==='home'?renderHome():renderDiary();
  $$('#nav button').forEach(b=>b.dataset.tab===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));scrollTo(0,0);
}
$$('#nav button').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
async function resume(){
  // A pick you never started does not carry over to the next day
  if(s.cur&&!s.cur.start&&s.cur.day!==today()){s.cur=null;save()}
  if(!s.cur){if(!$('#stage').hidden)closeStage();else tab('home');return}
  tab('home');await showCase(game(s.cur.id));s.cur.start?session():reveal();
}
resume();
sync().then(ok=>{if(ok&&!busy&&!sheet.open&&!$('#home').hidden&&$('#stage').hidden)renderHome()});
let seen=today();
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||busy)return;
  if(seen!==today()&&!sheet.open){seen=today();resume()}
  sync().then(ok=>{if(ok&&!busy&&!sheet.open&&!$('#home').hidden&&$('#stage').hidden)renderHome()});
});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
