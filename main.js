"use strict";
const initialParams=new URLSearchParams(location.search);
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const lang = $(".language"), film = $("#film"), cinema = $("#cinema"), arcade = $("#arcade");
const isEN = () => document.documentElement.lang === "en";
const say = (zh,en) => isEN() ? en : zh;
const storage = {
  get(key){ try { return localStorage.getItem("walter."+key); } catch { return null; } },
  put(key,value){ try { localStorage.setItem("walter."+key,value); } catch {} }
};
const scenes = [$(".primary"), ...all(".clip")];
// The canteen is a tour stop without a separate highlight tile.
scenes.splice(4,0,{dataset:{time:101},label:["学生饭堂","Student canteen"]});
const buttons = scenes.map(link => {
  const el = document.createElement("button");
  el.type = "button";
  el.dataset.time = link.dataset.time;
  el.addEventListener("click", () => watch(+link.dataset.time));
  $(".scene-list").appendChild(el);
  return el;
});
function setLanguage(english){
  document.documentElement.lang = english ? "en" : "zh-Hans";
  document.title = say("Walter · 游戏设计与开发","Walter · Game Design & Development");
  lang.textContent = say("EN","中文");
  lang.setAttribute("aria-label",say("Switch to English","切换至中文"));
  for (const el of all("[data-en]")){
    if (!el.dataset.zh) el.dataset.zh = el.innerHTML;
    if (english) el.textContent = el.dataset.en;
    else el.innerHTML = el.dataset.zh;
  }
  for (const el of all("[data-label]")){
    if (!el.dataset.labelZh) el.dataset.labelZh = el.getAttribute("aria-label");
    el.setAttribute("aria-label",english ? el.dataset.label : el.dataset.labelZh);
  }
  $(".buddy svg").setAttribute("aria-label",say("机器人","Robot"));
  $("#pdf").href = "assets/Walter-Portfolio-"+say("ZH","EN")+".pdf";
  const home=shareUrl();
  const printLink=$(".print-link a");
  printLink.href=home;
  printLink.textContent=home.replace("https://","");
  $(".top .brand").href="./?lang="+say("zh","en");
  $(".foot .brand").href="./?lang="+say("zh","en")+"#main";
  buttons.forEach((button,i) => {
    if(!i) button.textContent=say("从头看","Start");
    else if(scenes[i].label) button.textContent=say(...scenes[i].label);
    else button.textContent=scenes[i].querySelector("h3 span").textContent;
  });
  if (!running) updateGameButton();
}
lang.addEventListener("click",()=>{
  setLanguage(!isEN());
  storage.put("language",document.documentElement.lang);
  const current=new URL(location.href);
  current.searchParams.set("lang",say("zh","en"));
  history.replaceState(null,"",current);
});
function openDialog(box){
  if (!box.open) box.showModal();
  $("#intro").pause();
}
for (const box of all("dialog")){
  box.querySelector(".close").addEventListener("click",()=>box.close());
  box.addEventListener("click", event=>{
    if (event.target !== box) return;
    const {left,top,right,bottom} = box.getBoundingClientRect();
    if (event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) box.close();
  });
}
function watch(time){
  openDialog(cinema);
  $("#filmError").hidden = true;
  film.currentTime = time;
  film.play().catch(error=>{
    if (error.name!=="AbortError" && error.name!=="NotAllowedError") $("#filmError").hidden = false;
  });
  updateScene(time);
}
function updateScene(time){
  const index = buttons.reduce((id,btn,i)=>+btn.dataset.time<=time ? i : id,0);
  buttons.forEach((btn,i)=>btn.setAttribute("aria-current", i === index ? "true" : "false"));
}
film.addEventListener("timeupdate",()=>updateScene(film.currentTime));
film.addEventListener("error",()=>$("#filmError").hidden=false);
// A loaded frame can stall if the OS audio device is unavailable. Never
// change volume on arrival. Offer a way forward only after a sustained stall.
let monitor, previousTime = -1, stuck = 0;
function stopMonitor(){
  clearInterval(monitor);
  $("#stalled").hidden=true;
  previousTime=-1;
  stuck=0;
}
film.addEventListener("playing",()=>{
  stopMonitor();
  monitor=setInterval(()=>{
    if (!film.paused && !film.muted && film.readyState >= 3 && !document.hidden &&
        !film.seeking && Math.abs(film.currentTime-previousTime)<.01) stuck++;
    else stuck=0;
    previousTime=film.currentTime;
    $("#stalled").hidden=stuck<4;
  },550);
});
film.addEventListener("pause",stopMonitor);
$("#silent").addEventListener("click",()=>{
  film.muted=true;
  $("#stalled").hidden=true;
  film.play().catch(()=>$("#filmError").hidden=false);
});
cinema.addEventListener("close",()=>{
  film.pause();stopMonitor();
  const current=new URL(location.href);
  if(current.searchParams.has("t")){
    current.searchParams.delete("t");
    history.replaceState(null,"",current);
  }
});
for (const anchor of all("a[data-time]")){
  anchor.addEventListener("click",event=>{
    if(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !cinema.showModal) return;
    event.preventDefault();
    watch(+anchor.dataset.time);
  });
}
const shareTimers=new Map();
function shareUrl(time){
  const link=new URL($('link[rel="canonical"]').href);
  link.searchParams.set("lang",say("zh","en"));
  if(time!==undefined) link.searchParams.set("t",String(time));
  return link.href;
}
async function share(time){
  const address=shareUrl(time);
  try{
    await navigator.clipboard.writeText(address);
    const status=time===undefined ? $("#toast") : $("#copied-at");
    status.textContent=say("已复制链接","Link copied");
    clearTimeout(shareTimers.get(status));
    shareTimers.set(status,setTimeout(()=>status.textContent="",2200));
  }catch{
    $("#copybox input").value=address;
    openDialog($("#copybox"));
    $("#copybox input").select();
  }
}
$("[data-share]").addEventListener("click",()=>share());
$("#share-clip").addEventListener("click",()=>share(Math.min(174,Math.floor(film.currentTime))));
const requestedTime=initialParams.get("t");
if(requestedTime!==null && /^\d{1,3}$/.test(requestedTime) && Number(requestedTime)<175 && cinema.showModal){
  const at=Number(requestedTime);
  openDialog(cinema);
  film.removeAttribute("poster");
  film.preload="metadata";
  film.addEventListener("loadedmetadata",()=>{
    film.currentTime=at;
    updateScene(at);
  },{once:true});
  film.load();
}
let printState;
window.addEventListener("beforeprint",()=>{
  printState = all("details").map(el=>el.open);
  for (const clip of all(".clip")) clip.href = $('link[rel="canonical"]').href + "assets/campus-film.mp4#t=" + clip.dataset.time;
  all("details").forEach(el=>el.open=true);
});
window.addEventListener("afterprint",()=>{
  if (printState) all("details").forEach((el,i)=>el.open=printState[i]);
  for (const clip of all(".clip")) clip.href = "assets/campus-film.mp4#t=" + clip.dataset.time;
  printState = null;
});

// A tiny, self-contained bonus round. Animation only runs while playing.
const game = $("#game"), ctx = game.getContext("2d"), start = $("#begin");
let running = false, played = false, points = 0, best = Number(storage.get("stars")) || 0;
let frame, previous, time, next, items = [], x = 340, targetX = x;
const keys = new Set();
function star(px,py,r,angle){
  ctx.save();ctx.translate(px,py);ctx.rotate(angle);
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const radius = i%2 ? r*.48 : r;
    const rad = i * Math.PI/5 - Math.PI/2;
    ctx.lineTo(Math.cos(rad)*radius, Math.sin(rad)*radius);
  }
  ctx.closePath();ctx.fillStyle="#ffdc63";ctx.fill();ctx.lineWidth=2;ctx.strokeStyle="#ff9224";ctx.stroke();ctx.restore();
}
function rect(x,y,w,h,color,radius=0){
  ctx.fillStyle=color;
  if(radius && ctx.roundRect){
    ctx.beginPath();ctx.roundRect(x,y,w,h,radius);ctx.fill();
  } else ctx.fillRect(x,y,w,h);
}
function scene(){
  rect(0,0,680,340,"#274ae7");
  ctx.fillStyle="#ffecbf";ctx.beginPath();ctx.arc(551,86,36,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#4966ee";
  for(let i=0;i<22;i++) ctx.fillRect(i*32,206-45*Math.cos(i*17.5),31,130);
  rect(0,234,680,90,"#1831a7");
  for(let i=0;i<15;i++) rect(i*48,246,29,17,"#354fc8");
  rect(0,316,680,24,"#122071");
  rect(x-23,304,18,12,"#ff7c41",5);rect(x+5,304,18,12,"#ff7c41",5);
  rect(x-19,282,38,24,"#b5c8ff",8);
  rect(x-34,263,68,20,"#ff7c41",10);
  rect(x-29,251,58,40,"white",19);rect(x-23,257,46,28,"#111423",14);
  rect(x-14,265,6,12,"#a1ffdd",3);rect(x+8,265,6,12,"#a1ffdd",3);
  for(const item of items) star(item.x,item.y,16,item.y/70);
  if(!running) for(let i=0;i<4;i++) star(101+i*130,111+56*Math.sin(i*10),17,i);
}
function updateScore(){
  $("#round").textContent = Math.max(0,15-time).toFixed(1)+" s";
  $("#score").textContent = "★ "+points;
  $("#best").textContent = "BEST "+best;
}
function updateGameButton(){
  start.textContent = played ? say("再来一次","Play again") : say("开始挑战","Start");
  $("#result").textContent = played ? say("接到了 "+points+" 颗星星！","You caught "+points+" stars!") : "";
}
function tick(now){
  if (!running || !arcade.open) return;
  const dt = previous ? Math.min((now-previous)/1000,.08) : 0;
  previous=now; time+=dt;
  if(time>=next && time<13.9){
    items.push({x:22+Math.random()*636,y:-16,speed:160+time*7});
    next=time+.78-.018*time;
  }
  const dir = Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft"));
  if(dir) targetX=x+dir*535*dt;
  x = Math.max(34,Math.min(646,x+Math.max(-885*dt,Math.min(885*dt,targetX-x))));
  items = items.filter(item=>{
    item.y+=dt*item.speed;
    if (Math.abs(item.x-x)<43 && item.y>=240 && item.y<283){ points++; return false; }
    return item.y<355;
  });
  updateScore();
  if(time>=15){
    running=false;played=true;items=[];
    if(points>best){ best=points;storage.put("stars",String(best)); }
    updateScore();updateGameButton();start.hidden=false;start.focus();
  }
  scene();
  if (running) frame=requestAnimationFrame(tick);
}
start.addEventListener("click",()=>{
  if (running) return;
  running=true;points=time=next=previous=0;items=[];
  $("#result").textContent="";start.hidden=true;arcade.querySelector(".close").focus();
  frame=requestAnimationFrame(tick);
});
arcade.addEventListener("keydown",e=>{
  if (["ArrowLeft","ArrowRight"].includes(e.key)){ keys.add(e.key);e.preventDefault(); }
});
window.addEventListener("keyup",e=>keys.delete(e.key));
window.addEventListener("blur",()=>keys.clear());
function move(e){
  const bounds=game.getBoundingClientRect();
  targetX=(e.clientX-bounds.left)*game.width/bounds.width;
}
game.addEventListener("pointermove",move);
game.addEventListener("pointerdown",move);
for(const el of all("[data-game]")) el.addEventListener("click",()=>{
  openDialog(arcade);
  played=false;points=time=0;x=targetX=340;items=[];start.hidden=false;
  updateScore();updateGameButton();scene();start.focus();
});
arcade.addEventListener("close",()=>{
  running=false;cancelAnimationFrame(frame);keys.clear();
});
setLanguage(initialParams.has("lang") ? initialParams.get("lang")==="en" : storage.get("language")==="en");

// Each stop carries a field note and a matching point in the full film.
const tour = [
  {
    name:["红磡天桥","Hung Hom footbridge"], photo:"campus", time:0,
    note:["我想先让你踩上红磡站的天桥，再把镜头拉远。从脚下这条路认出整座校园，比从一张地图开始亲切。",
      "I start with your feet on the bridge at Hung Hom Station. When the camera pulls back, you recognise the campus from one familiar walk."]
  },
  {
    name:["赛马会创新楼","Innovation Tower"], photo:"tower", time:28,
    note:["把终点放在哪儿？我选了天台。你一路盯着绳子，翻过最后一道边沿才抬头。正好，维港的日落就放在这一眼里。",
      "I put the finish on the roof. You spend the climb looking at the rope. When you finally look up, I want you to see the sunset over Victoria Harbour."]
  },
  {
    name:["文康大楼","Communal Building"], photo:"stairs", time:82,
    note:["我总在意下到第几级台阶才看得见球场。让楼梯边的玻璃露出一点球网，打球的人自己就知道该往哪走。",
      "Which step gives you your first glimpse of the court? I left the net in view through the glass so it could guide you downstairs."]
  },
  {
    name:["学生饭堂","Student canteen"], photo:"canteen", time:101,
    note:["饭堂里已经有一屋子餐椅，为什么还要在过道摆一张公园长椅？我撤了它，换成活动牌。出餐游戏就用眼前这排窗口。",
      "Why put a park bench in a room full of chairs? I swapped it for an activity sign. You serve orders at the same counters you see on your way in."]
  },
  {
    name:["室外泳池","Outdoor pool"], photo:"pool", time:137,
    note:["套鸭时，我的视线应该跟着鸭子走。我把提示缩短、往下挪，又把向导挪到长椅旁。它可以给我加油，别挡我的准星。",
      "I want my eyes on the duck. I trimmed the prompts, moved them down and put the guide beside the bench. Cheer me on, just stay out of my sights."]
  }
];
const stops = all(".route button"), screenLink = $(".screen"), cover = $(".panorama img");
let stopIndex = 0;
function chooseStop(index,refreshView=true){
  const stop = tour[index];
  stops.forEach((button,i) => button.setAttribute("aria-pressed",String(i===index)));
  $("#stop-index").textContent = "0"+(index+1)+" / 0"+tour.length;
  $("#memo").textContent = say(...stop.note);
  $("#station").textContent = say(...stop.name);
  const timing = [Math.floor(stop.time/60),stop.time%60].map(x=>String(x).padStart(2,"0")).join(":");
  $(".duration").textContent = index ? timing : "02:55";
  screenLink.dataset.time=stop.time;
  screenLink.href="assets/campus-film.mp4"+(index ? "#t="+stop.time : "");
  screenLink.setAttribute("aria-label",index ? say("播放"+stop.name[0]+"片段","Play from "+stop.name[1]) : say("播放完整演示片","Play the full film"));
  if(refreshView) setView(stop.photo);
  stopIndex=index;
}
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
$(".itinerary").hidden=false;
stops.forEach((button,index)=>button.addEventListener("click",()=>chooseStop(index)));

const intro=$("#intro"), pano=$(".panorama"), views=all(".season button");
let shot="campus", inView=!location.hash || location.hash==="#work";
function allowReel(){
  return !motion.matches && !navigator.connection?.saveData &&
    !["slow-2g","2g"].includes(navigator.connection?.effectiveType);
}
function syncReel(){
  if(shot!=="campus" || !allowReel()){
    intro.pause();
    intro.classList.remove("ready");
    return;
  }
  if(!inView || document.hidden || document.querySelector("dialog[open]")){
    intro.pause();
    return;
  }
  if(!intro.getAttribute("src")){
    intro.muted=true;
    intro.src="assets/aerial-intro.mp4";
  }
  if(!intro.ended && intro.paused) intro.play().catch(()=>{});
}
intro.addEventListener("playing",()=>{
  if(shot==="campus" && allowReel()) intro.classList.add("ready");
});
motion.addEventListener("change",syncReel);
document.addEventListener("visibilitychange",syncReel);
window.addEventListener("blur",()=>intro.pause());
window.addEventListener("focus",syncReel);
if("IntersectionObserver" in window){
  const observer=new IntersectionObserver(entries=>{
    inView=entries[0].isIntersecting;
    syncReel();
  });
  observer.observe(pano);
}
for (const box of all("dialog")) box.addEventListener("close",syncReel);

function setView(scene){
  const changed=shot!==scene;
  shot=scene;
  views.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.view===shot)));
  pano.dataset.view=shot;
  if(changed){
    cover.src="assets/"+shot+".jpg";
    if(!motion.matches && cover.animate) cover.animate([{opacity:.3},{opacity:1}],{duration:410});
  }
  if(scene==="campus" && intro.readyState>0) intro.currentTime=0;
  syncReel();
}
$(".season").hidden=false;
views.forEach(button=>button.addEventListener("click",()=>{
  if(stopIndex!==0) chooseStop(0,false);
  setView(button.dataset.view);
}));
chooseStop(0);

// The guide follows a nearby pointer. Touch users can tap to talk.
const buddy = $(".buddy"), speech = $("#speech");
const greetings = [
  ["嗨，我是小圆！去文康吗？","Hi, I’m Yuan! Court next?"],
  ["记得还拍，我还要借呢。","My turn with the racket!"],
  ["等一下，你手里是水枪吗？","Wait. Is that a water gun?"]
];
let greeting = 0, speechTimer, gazeFrame;
buddy.addEventListener("click",()=>{
  speech.textContent = say(...greetings[greeting]);
  greeting=(greeting+1)%greetings.length;
  clearTimeout(speechTimer);
  speechTimer=setTimeout(()=>speech.textContent="",4200);
});
function resetLook(){
  cancelAnimationFrame(gazeFrame);
  gazeFrame=0;
  buddy.style.removeProperty("--gaze");
}
document.addEventListener("pointermove",event=>{
  if(event.pointerType!=="mouse" || motion.matches || gazeFrame || window.scrollY>640) return;
  gazeFrame=requestAnimationFrame(()=>{
    gazeFrame=0;
    const r=buddy.getBoundingClientRect();
    const dx=event.clientX-r.left-r.width/2,dy=event.clientY-r.top-r.height/2;
    const len=Math.max(80,Math.hypot(dx,dy));
    buddy.style.setProperty("--gaze","translate("+dx*4/len+"px,"+dy*3/len+"px)");
  });
},{passive:true});
document.addEventListener("pointerleave",resetLook);
motion.addEventListener("change",resetLook);
lang.addEventListener("click",()=>{
  speech.textContent="";
  chooseStop(stopIndex,false);
});

// Compare event-triggered recoil with per-hit feedback. Render only while used.
$("#lab").hidden=false;
const nozzle=$("#sprayer"), shell=$("#flinch"), surface=shell.querySelector("use");
const variants=all(".options button");
let single=true, spraying=null, timer, aim, hits=0, shakes=0, recoil;
function readout(){
  $("#drops").textContent=hits;
  $("#flinches").textContent=shakes;
}
function stopSpray(){
  if(spraying===null) return;
  clearInterval(timer);
  spraying=null;
  $("#summary").textContent=say("命中 "+hits+" 次，轻抖 "+shakes+" 次。",hits+" hits and "+shakes+" flinches.");
}
function resetSpray(){
  stopSpray();
  if(recoil) recoil.cancel();
  $("#splashes").replaceChildren();
  $("#droplets").replaceChildren();
  hits=shakes=0;
  readout();
}
function drawDrop(parent,x,y,r,life){
  const mark=document.createElementNS("http://www.w3.org/2000/svg","circle");
  mark.setAttribute("cx",x);
  mark.setAttribute("cy",y);
  mark.setAttribute("r",r);
  mark.style.animationDuration=life+"ms";
  parent.appendChild(mark);
  setTimeout(()=>mark.remove(),life);
}
function spray(){
  let pos=new DOMPoint(54,70);
  if(aim){
    if(document.elementFromPoint(aim.x,aim.y)!==surface) return;
    pos=aim.matrixTransform(shell.getScreenCTM().inverse());
  }
  hits++;
  if(!single || hits===1){
    shakes++;
    if(!motion.matches && shell.animate){
      if(recoil) recoil.cancel();
      recoil=shell.animate([{transform:"rotate(0deg)"},{transform:"rotate(-4deg)"},
        {transform:"rotate(2deg)"},{transform:"rotate(0deg)"}],{duration:190,easing:"ease-out"});
    }
  }
  readout();
  const x=pos.x, y=pos.y;
  drawDrop($("#splashes"),x,y,5+Math.random()*2,3700);
  for(let i=0;i<4;i++){
    const angle=(i+Math.random())*Math.PI/2, radius=7+Math.random()*4;
    drawDrop($("#splashes"),x+radius*Math.cos(angle),y+radius*Math.sin(angle),1+Math.random()*1.2,2800);
    if(!motion.matches) drawDrop($("#droplets"),x+radius*Math.cos(angle),y+radius*Math.sin(angle),1.35,340);
  }
}
function startSpray(id,point){
  if(spraying!==null) return;
  spraying=id;
  aim=point;
  hits=shakes=0;
  readout();
  spray();
  timer=setInterval(spray,205);
}
variants.forEach((button,index)=>button.addEventListener("click",()=>{
  resetSpray();
  single=index===1;
  variants.forEach(btn=>btn.setAttribute("aria-pressed",String(btn===button)));
}));
nozzle.addEventListener("pointerdown",e=>{
  if(e.isPrimary && e.button===0) startSpray(e.pointerId,new DOMPoint(e.clientX,e.clientY));
});
window.addEventListener("pointermove",e=>{
  if(spraying===e.pointerId) aim=new DOMPoint(e.clientX,e.clientY);
},{passive:true});
for(const type of ["pointerup","pointercancel"]) window.addEventListener(type,e=>{
  if(spraying===e.pointerId) stopSpray();
});
nozzle.addEventListener("keydown",e=>{
  if(e.key===" " || e.key==="Enter"){
    e.preventDefault();
    if(!e.repeat) startSpray("keyboard",null);
  }
});
nozzle.addEventListener("keyup",e=>{
  if(spraying==="keyboard" && (e.key===" " || e.key==="Enter")) stopSpray();
});
nozzle.addEventListener("click",e=>{
  if(e.detail===0 && spraying===null){ startSpray("assistive",null);stopSpray(); }
});
nozzle.addEventListener("blur",stopSpray);
window.addEventListener("blur",stopSpray);
document.addEventListener("visibilitychange",()=>{ if(document.hidden) stopSpray(); });
