"use strict";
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
  $(".screen img").alt = say("从天桥上空俯瞰游戏中的理大校园","Aerial view of the PolyU campus in the game");
  $(".buddy svg").setAttribute("aria-label",say("机器人","Robot"));
  $("#pdf").href = "assets/Walter-Portfolio-"+say("ZH","EN")+".pdf";
  buttons.forEach((button,i) => button.textContent = i ? scenes[i].querySelector("h3 span").textContent : say("从头看","Start"));
  if (!running) updateGameButton();
}
lang.addEventListener("click",()=>{
  setLanguage(!isEN());
  storage.put("language",document.documentElement.lang);
});
function openDialog(box){
  if (!box.open) box.showModal();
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
cinema.addEventListener("close",()=>{ film.pause();stopMonitor(); });
for (const anchor of all("a[data-time]")){
  anchor.addEventListener("click",event=>{
    if(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !cinema.showModal) return;
    event.preventDefault();
    watch(+anchor.dataset.time);
  });
}
let toastId;
$("[data-share]").addEventListener("click",async()=>{
  const address = $('link[rel="canonical"]').href;
  try{
    await navigator.clipboard.writeText(address);
    $("#toast").textContent = say("已复制作品链接","Portfolio link copied");
    clearTimeout(toastId);
    toastId = setTimeout(()=>$("#toast").textContent="",2200);
  }catch{
    openDialog($("#copybox"));
    $("#copybox input").select();
  }
});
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
setLanguage(storage.get("language")==="en");
