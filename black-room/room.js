'use strict';
const $=id=>document.getElementById(id);
const canvas=$('world'), look=$('look'), play=$('play'), params=new URLSearchParams(location.search);
let en=params.get('lang')==='en', ready=false, started=false, failed=false, last=null, loaded=0, changing=false;
const t=(a,b)=>en?b:a;
Object.assign(window,{roomCrawler:params.get('target')==='crawler',stopped:true,resetRoom:false,savedLamp:false,soundOn:true,zoom:false});
const touchControls=matchMedia('(pointer:coarse)'), victoryReset=$('victoryReset');
const keys=new Set(), touches=new Map();
const curtain=$('curtain'),guide=$('guide');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
let resetWatch=0;
let dx=0,dy=0,queue='',stickX=0,stickY=0,grip=null,noticeTimer=0;
function text(){
 document.documentElement.lang=t('zh-Hans','en');
 $('language').textContent=t('EN','中文');
 document.querySelectorAll('[data-en]').forEach(el=>{el.dataset.zh??=el.textContent;el.textContent=t(el.dataset.zh,el.dataset.en)});
 $('back').href='../?lang='+t('zh','en')+'&v=13';
 $('pause').setAttribute('aria-label',t('暂停','Pause'));
 $('title').textContent=last?.dead?t('你已死亡','You died'):started?t('暂停','Paused'):t('黑屋','Black Room');
 $('sound').textContent=t('声音 ','Audio ')+(window.soundOn?t('开','on'):t('关','off'));
 $('sound').setAttribute('aria-pressed',window.soundOn);
 $('mad').setAttribute('aria-pressed',!window.roomCrawler);
 $('crawl').setAttribute('aria-pressed',window.roomCrawler);
 $('hint').textContent=last?.dead?t('按 T 或点下方按钮重新开始。','Press T or use the button below to try again.'):window.roomCrawler?t('绕到铁柜后躲开视线。打断后腿可以减缓它的移动速度。','Break sight behind the cabinets. Sever a hind leg to slow the Fool.'):t('按 E 打开手电，在黑暗中找到愚者。打断手臂可以减缓它的移动速度。','Press E to find the Fool in the dark. Sever an arm to slow it down.');
 $('action').textContent=failed?t('重新加载','Retry'):ready?(last?.dead?t('重新开始','Restart'):started?t('继续','Resume'):t('进入黑屋','Enter the room')):changing?t('重置场景','Resetting'):loaded>=100?t('准备场景','Preparing scene'):t('加载三维场景','Loading 3D scene');
 $('num').textContent=ready||failed?'↗':loaded+'%';
 play.disabled=!ready&&!failed;
 $('mad').disabled=$('crawl').disabled=changing||failed;
 const url=new URL(location.href);url.searchParams.set('lang',t('zh','en'));url.searchParams.set('target',window.roomCrawler?'crawler':'mad');history.replaceState(null,'',url);
 if(last)showState(last);
}
function showState(s){
 victoryReset.hidden=s.hp>0||s.dead||changing||failed;
 $('who').textContent=(window.roomCrawler?t('愚者（爬行）','Fool (Crawling)'):t('愚者（步行）','Fool (Walking)'))+'  /  '+(s.hp<=0?t('已倒下','Down'):s.locked?t('追击','Alert'):t('游荡','Roaming'));
 $('vital').firstElementChild.style.width=Math.max(0,s.hp*100/(window.roomCrawler?150:60))+'%';
 const label=window.roomCrawler?t('后腿','Hind legs'):t('手臂','Arms');
 $('parts').textContent=label+'  '+Math.max(0,s.l)+'  /  '+Math.max(0,s.r);
 $('gun').textContent=s.weapon==='pistol'?'2':'1';
}
function say(s){
 clearTimeout(noticeTimer);$('feedback').textContent=s;
 noticeTimer=setTimeout(()=>$('feedback').textContent='',2800);
}
window.roomState=(hp,l,r,locked,health,ammo,weapon,lamp,reloading,dead,x,z,yaw,pitch,stamina,exhausted)=>{
 const s={hp:+hp,l:+l,r:+r,locked,health:+health,ammo:+ammo,weapon,lamp,reloading,dead,x:+x,z:+z,yaw:+yaw,pitch:+pitch,stamina:+stamina,exhausted};
 if(last&&s.hp<=0&&last.hp>0)say(touchControls.matches?'':t('目标倒下  ·  T 重置   /   Esc 换目标','Target down  ·  T reset   /   Esc change target'));
 last=s; showState(s);
 if(dead&&!window.stopped&&!changing)pause();
};
window.frameInput=()=>{
 const k=n=>Number(keys.has(n));
 const sample=[k('KeyD')-k('KeyA')+stickX,k('KeyS')-k('KeyW')+stickY,k('KeyC'),k('ShiftLeft')||k('ShiftRight'),dx,dy,queue].join(',');
 dx=dy=0;queue='';return sample;
};
function resetInput(){
 keys.clear();touches.clear();window.zoom=false;dx=dy=stickX=stickY=0;grip=null;queue='';
 $('stick').firstElementChild.style.transform='';say('');
}
async function fade(to){
 const from=1-to;
 curtain.style.opacity=String(to);
 if(curtain.animate){
  const duration=reducedMotion.matches?100:to?460:580;
  await curtain.animate([{opacity:from},{opacity:to}],{duration,easing:'ease-in-out'}).finished;
 }
}
function watchReset(){
 resetWatch=setTimeout(()=>{
  // Background tabs can suspend the engine entirely.
  if(document.hidden)watchReset();
  else problem('Scene reset timed out');
 },25000);
}
async function switchRoom(crawler){
 if(!ready||changing||failed)return;
 ready=false;changing=true;window.stopped=true;started=$('veil').hidden;
 victoryReset.hidden=true;
 resetInput();curtain.hidden=false;
 try{
  await fade(1);
  // Paint one fully black frame before replacing any scene or HUD data.
  await nextFrame();await nextFrame();
  if(failed)return;
  last=null;window.roomCrawler=crawler;text();
  watchReset();
  window.resetRoom=true;
 }catch(err){problem(err)}
}
window.sceneReady=async()=>{
 if(failed||ready)return;
 if(changing){
  if(!resetWatch)return;
  clearTimeout(resetWatch);resetWatch=0;
  try{
   // The Godot callback runs before that frame reaches the compositor.
   await nextFrame();await nextFrame();
   if(failed)return;
   await fade(0);
  }catch(err){problem(err);return}
  if(failed)return;
  resetInput();curtain.hidden=true;
  window.stopped=!$('veil').hidden;
 }
 ready=true;changing=false;text();
 if(document.hasFocus())(window.stopped?play:canvas).focus({preventScroll:true});
};
// The guide freezes the simulation while retaining the player's mouse lock.
// The pause menu releases it and leaves normal browser Tab navigation intact.
function showGuide(open){
 if(open&&(!ready||changing||!$('veil').hidden))return;
 resetInput();
 window.stopped=open;
 guide.inert=!open;
 $('help').setAttribute('aria-expanded',String(open));
 canvas.focus({preventScroll:true});
}
const menu=$('veil');
let menuFx, escapeReleaseAt=-Infinity;
function fadeMenu(entering){
 menuFx?.cancel();
 menu.inert=!entering;
 menu.hidden=!entering;
 menu.classList.toggle('leaving',!entering);
 if(!menu.animate||reducedMotion.matches){menu.classList.remove('leaving');return}
 menuFx=menu.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{
  duration:entering?420:280,direction:entering?'normal':'reverse',easing:'ease-in-out'
 });
 menuFx.onfinish=()=>menu.classList.remove('leaving');
}
function pause(){
 if(!$('veil').hidden)return;
 if(!guide.inert)showGuide(false);
 window.stopped=true;resetInput();fadeMenu(true);$('game').hidden=true;
 if(document.pointerLockElement===look)document.exitPointerLock();
 text();
 if(document.hasFocus())play.focus({preventScroll:true});
}
function resume(){
 if(failed){location.reload();return}
 if(!ready||!window.stopped)return;
 resetInput();window.stopped=false;fadeMenu(false);started=true;$('game').hidden=false;
 canvas.focus({preventScroll:true});
 if(last?.dead)switchRoom(window.roomCrawler);
 if(window.soundOn)wake();
 if(!window.roomCrawler&&!last?.lamp)say(matchMedia('(pointer: coarse)').matches?t('轻触 ☼ 打开手电','Tap ☼ for light'):t('E  ·  打开手电','E  ·  Flashlight'));
 if(!matchMedia('(pointer: coarse)').matches){
   const drag=()=>say(t('E 手电  ·  按住拖动转向，轻点射击','E for light  ·  Drag to look, tap to fire'));
   try{if(look.requestPointerLock)look.requestPointerLock()?.catch(drag);else drag()}catch{drag()}
 }
}
const contexts=new Set();
if(window.AudioContext){
 const Base=window.AudioContext;
 window.AudioContext=class extends Base{constructor(...args){super(...args);contexts.add(this)}};
}
function wake(){for(const ctx of contexts)if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
$('sound').onclick=()=>{window.soundOn=!window.soundOn;if(window.soundOn)wake();text()};
$('language').onclick=()=>{en=!en;text()};
victoryReset.onclick=()=>{
 if(!window.stopped&&last?.hp<=0&&!last.dead)switchRoom(window.roomCrawler);
};
$('pause').onclick=pause;
$('help').onclick=()=>showGuide(true);
$('close-guide').onclick=()=>showGuide(false);
play.onclick=resume;
$('mad').onclick=()=>{if(window.roomCrawler)switchRoom(false)};
$('crawl').onclick=()=>{if(!window.roomCrawler)switchRoom(true)};
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==look && menu.hidden){
  // Chromium can consume the first Esc, or send it just after the lock loss.
  escapeReleaseAt=performance.now();
  pause();
 }});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
const map={KeyR:'R',KeyE:'E',Digit1:'1',Digit2:'2',Digit3:'3',Space:'J'};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Escape'&&ready&&started&&!changing&&!failed){
  e.preventDefault();e.stopPropagation();
  if(e.repeat)return;
  if(menu.hidden)pause();
  else if(!last?.dead&&performance.now()-escapeReleaseAt>90)resume();
  return;
 }
 if(!menu.hidden){
  if(last?.dead&&e.code==='KeyT'&&ready&&!changing&&!e.repeat){e.preventDefault();resume()}
  return;
 }
 if(e.code==='Tab'){
  e.preventDefault();
  e.stopPropagation();
  if(!e.repeat&&ready)showGuide(guide.inert);
  return;
 }
 if(window.stopped||changing)return;
 if(!(e.code in map)&&!['KeyW','KeyA','KeyS','KeyD','KeyC','KeyT','ShiftLeft','ShiftRight'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;
 keys.add(e.code);
 if(e.code==='KeyT')switchRoom(window.roomCrawler);
 if(map[e.code])queue+=map[e.code];
},true);
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Escape')escapeReleaseAt=-Infinity},true);
look.oncontextmenu=e=>e.preventDefault();
document.addEventListener('mousemove',e=>{
 if(!window.stopped&&document.pointerLockElement===look){dx+=e.movementX;dy+=e.movementY}
});
look.onpointerdown=e=>{
 if(window.stopped)return;
 if(e.button===2){window.zoom=true;return}
 if(e.button!==0)return;
 if(document.pointerLockElement===look){queue+='F';return}
 look.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,d:0});
};
look.onpointermove=e=>{
 const a=touches.get(e.pointerId);if(!a)return;
 const x=e.clientX-a.x,y=e.clientY-a.y;
 a.x=e.clientX;a.y=e.clientY;a.d+=Math.hypot(x,y);dx+=x*2;dy+=y*2;
};
window.addEventListener('pointerup',e=>{
 if(e.button===2)window.zoom=false;
 const a=touches.get(e.pointerId);if(a&&a.d<8)queue+='F';touches.delete(e.pointerId);
});
look.onpointercancel=e=>{window.zoom=false;touches.delete(e.pointerId)};
const stick=$('stick');
stick.onpointerdown=e=>{if(window.stopped)return;grip=e.pointerId;stick.setPointerCapture(grip);stick.onpointermove(e)};
stick.onpointermove=e=>{
 if(e.pointerId!==grip)return;
 const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5;
 const r=Math.max(b.width*.34,Math.hypot(x,y));stickX=x/r;stickY=y/r;
 stick.firstElementChild.style.transform='translate('+stickX*32+'px,'+stickY*32+'px)';
};
stick.onlostpointercapture=()=>{stickX=stickY=0;grip=null;stick.firstElementChild.style.transform=''};
document.querySelectorAll('[data-act]').forEach(b=>b.onpointerdown=()=>{if(!window.stopped)queue+=b.dataset.act});
$('gun').onpointerdown=()=>{if(!window.stopped)queue+=$('gun').textContent};
function resize(){
 const mobile=matchMedia('(pointer:coarse)').matches;
 const limited=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
 const budget=mobile?(limited?1200000:1800000):limited?2073600:3840000;
 const scale=Math.min(mobile?1.5:2,devicePixelRatio,Math.sqrt(budget/Math.max(1,innerWidth*innerHeight)));
 const w=Math.max(1,Math.floor(innerWidth*scale)),h=Math.max(1,Math.floor(innerHeight*scale));
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
}
resize();window.addEventListener('resize',resize);
function problem(err){
 if(failed)return;
 console.error(err);failed=true;changing=false;ready=false;
 clearTimeout(resetWatch);resetWatch=0;window.resetRoom=false;
 curtain.hidden=true;pause();
 $('err').textContent=t('场景加载失败。请启用 WebGL 2，检查网络后重试。','Could not load the room. Enable WebGL 2 and check your connection.');text();
}
async function boot(){
 text();
 try{
  const mainPack='core.pck?v=12';
  const fileSizes={...window.ROOM_BYTES,[mainPack]:window.ROOM_BYTES['core.pck']};
  const engine=new Engine({executable:'core',canvas,canvasResizePolicy:0,focusCanvas:false,fileSizes,ensureCrossOriginIsolationHeaders:false});
  await engine.startGame({mainPack,onProgress:(n,total)=>{
   if(!total||ready)return;
   loaded=Math.min(100,Math.floor(n/total*100));play.style.setProperty('--done',loaded+'%');$('num').textContent=loaded+'%';
   if(loaded===100)text();
  },onExit:code=>problem('Game exited: '+code)});
 }catch(e){problem(e)}
}
boot();
