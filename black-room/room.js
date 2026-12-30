'use strict';
const $=id=>document.getElementById(id);
const canvas=$('world'), look=$('look'), play=$('play'), params=new URLSearchParams(location.search);
let en=params.get('lang')==='en', ready=false, started=false, failed=false, last=null, loaded=0, changing=false;
const t=(a,b)=>en?b:a;
Object.assign(window,{roomCrawler:params.get('target')==='crawler',stopped:true,resetRoom:false,soundOn:false,zoom:false});
const keys=new Set(), touches=new Map();
let dx=0,dy=0,queue='',stickX=0,stickY=0,grip=null,noticeTimer=0;
function text(){
 document.documentElement.lang=t('zh-Hans','en');
 $('language').textContent=t('EN','中文');
 document.querySelectorAll('[data-en]').forEach(el=>{el.dataset.zh??=el.textContent;el.textContent=t(el.dataset.zh,el.dataset.en)});
 $('back').href='../?lang='+t('zh','en')+'&v=7';
 $('pause').setAttribute('aria-label',t('暂停','Pause'));
 $('title').textContent=last?.dead?t('失联','Signal lost'):started?t('暂停','Paused'):t('黑屋','Black Room');
 $('sound').textContent=t('声音 ','Audio ')+(window.soundOn?t('开','on'):t('关','off'));
 $('sound').setAttribute('aria-pressed',window.soundOn);
 $('mad').setAttribute('aria-pressed',!window.roomCrawler);
 $('crawl').setAttribute('aria-pressed',window.roomCrawler);
 $('hint').textContent=window.roomCrawler?t('听地面。瞄准同一条后腿，观察它怎么继续爬。','Listen to the floor. Target one hind leg and watch how it crawls.'):t('它听得见脚步。朝同一条手臂开两枪，观察它的反应。','It hears your footsteps. Hit the same arm twice and watch it react.');
 $('action').textContent=failed?t('重新加载','Retry'):ready?(last?.dead?t('重新开始','Restart'):started?t('继续','Resume'):t('进入黑屋','Enter the room')):changing?t('重置场景','Resetting'):loaded>=100?t('准备场景','Preparing scene'):t('加载三维场景','Loading 3D scene');
 $('num').textContent=ready||failed?'↗':loaded+'%';
 play.disabled=!ready&&!failed;
 const url=new URL(location.href);url.searchParams.set('lang',t('zh','en'));url.searchParams.set('target',window.roomCrawler?'crawler':'mad');history.replaceState(null,'',url);
 if(last)showState(last);
}
function showState(s){
 $('who').textContent=(window.roomCrawler?t('爬行者','Crawler'):t('疯子','Mad Fool'))+'  /  '+(s.hp<=0?t('已倒下','Down'):s.locked?t('追击','Alert'):t('游荡','Roaming'));
 $('vital').firstElementChild.style.width=Math.max(0,s.hp*100/(window.roomCrawler?150:60))+'%';
 const label=window.roomCrawler?t('后腿','Hind legs'):t('手臂','Arms');
 $('parts').textContent=label+'  '+Math.max(0,s.l)+'  /  '+Math.max(0,s.r);
 $('gun').textContent=s.weapon==='pistol'?'2':'1';
}
function say(s){
 clearTimeout(noticeTimer);$('feedback').textContent=s;
 noticeTimer=setTimeout(()=>$('feedback').textContent='',2800);
}
window.roomState=(hp,l,r,locked,health,ammo,weapon,lamp,reloading,dead,x,z,yaw,pitch)=>{
 const s={hp:+hp,l:+l,r:+r,locked,health:+health,ammo:+ammo,weapon,lamp,reloading,dead,x:+x,z:+z,yaw:+yaw,pitch:+pitch};
 if(last&&s.hp<=0&&last.hp>0)say(t('目标倒下  ·  T 重置   /   Esc 换目标','Target down  ·  T reset   /   Esc change target'));
 last=s; showState(s);
 if(dead&&!window.stopped)pause();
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
function switchRoom(crawler){
 if(!ready)return;
 resetInput();last=null;ready=false;changing=true;started=!window.stopped;window.roomCrawler=crawler;window.resetRoom=true;text();
}
window.sceneReady=()=>{
 ready=true;changing=false;text();
 if(window.stopped)play.focus({preventScroll:true});
};
// The guide freezes the simulation while retaining the player's mouse lock.
// The pause menu releases it and leaves normal browser Tab navigation intact.
function showGuide(open){
 resetInput();
 window.stopped=open;
 $('guide').hidden=!open;
 $('help').setAttribute('aria-expanded',String(open));
 canvas.focus({preventScroll:true});
}
function pause(){
 if(!$('veil').hidden)return;
 if(!$('guide').hidden)showGuide(false);
 window.stopped=true;resetInput();$('veil').hidden=false;$('game').hidden=true;
 if(document.pointerLockElement===look)document.exitPointerLock();
 text();
 if(document.hasFocus())play.focus({preventScroll:true});
}
function resume(){
 if(failed){location.reload();return}
 if(!ready||!window.stopped)return;
 resetInput();window.stopped=false;started=true;$('veil').hidden=true;$('game').hidden=false;
 canvas.focus({preventScroll:true});
 if(last?.dead)switchRoom(window.roomCrawler);
 if(window.soundOn)wake();
 if(!matchMedia('(pointer: coarse)').matches){
   const drag=()=>say(t('按住拖动转向，轻点射击','Drag to look, tap to fire'));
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
$('pause').onclick=pause;
$('help').onclick=()=>showGuide(true);
$('close-guide').onclick=()=>showGuide(false);
play.onclick=resume;
$('mad').onclick=()=>{if(window.roomCrawler)switchRoom(false)};
$('crawl').onclick=()=>{if(!window.roomCrawler)switchRoom(true)};
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==look)pause()});
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('pagehide',pause);
const map={KeyR:'R',KeyE:'E',Digit1:'1',Digit2:'2',Digit3:'3',Space:'J'};
window.addEventListener('keydown',e=>{
 if(!$('veil').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Escape'){pause();return}
 if(e.code==='Tab'){
  e.preventDefault();
  e.stopPropagation();
  if(!e.repeat&&ready)showGuide($('guide').hidden);
  return;
 }
 if(window.stopped)return;
 if(!(e.code in map)&&!['KeyW','KeyA','KeyS','KeyD','KeyC','KeyT','ShiftLeft','ShiftRight'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;
 keys.add(e.code);
 if(e.code==='KeyT')switchRoom(window.roomCrawler);
 if(map[e.code])queue+=map[e.code];
},true);
window.addEventListener('keyup',e=>keys.delete(e.code),true);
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
stick.onpointerdown=e=>{grip=e.pointerId;stick.setPointerCapture(grip);stick.onpointermove(e)};
stick.onpointermove=e=>{
 if(e.pointerId!==grip)return;
 const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5;
 const r=Math.max(b.width*.34,Math.hypot(x,y));stickX=x/r;stickY=y/r;
 stick.firstElementChild.style.transform='translate('+stickX*32+'px,'+stickY*32+'px)';
};
stick.onlostpointercapture=()=>{stickX=stickY=0;grip=null;stick.firstElementChild.style.transform=''};
document.querySelectorAll('[data-act]').forEach(b=>b.onpointerdown=()=>{queue+=b.dataset.act});
$('gun').onpointerdown=()=>{queue+=$('gun').textContent};
function resize(){
 const scale=Math.min(1.5,devicePixelRatio,Math.sqrt(1400000/(innerWidth*innerHeight)));
 canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
}
resize();window.addEventListener('resize',resize);
function problem(err){
 console.error(err);failed=true;pause();
 $('err').textContent=t('场景加载失败。请启用 WebGL 2，检查网络后重试。','Could not load the room. Enable WebGL 2 and check your connection.');text();
}
async function boot(){
 text();
 try{
  const engine=new Engine({executable:'core',canvas,canvasResizePolicy:0,focusCanvas:false,fileSizes:window.ROOM_BYTES,ensureCrossOriginIsolationHeaders:false});
  await engine.startGame({onProgress:(n,total)=>{
   if(!total||ready)return;
   loaded=Math.min(100,Math.floor(n/total*100));play.style.setProperty('--done',loaded+'%');$('num').textContent=loaded+'%';
   if(loaded===100)text();
  },onExit:code=>problem('Game exited: '+code)});
 }catch(e){problem(e)}
}
boot();
