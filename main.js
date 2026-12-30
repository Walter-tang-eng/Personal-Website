"use strict";
// The former inline demo is gone. A bookmarked #lab should open the portfolio.
if (location.hash==="#lab"){
  history.replaceState(null,"",location.pathname+location.search);
  window.addEventListener("pageshow",()=>requestAnimationFrame(()=>window.scrollTo({top:0,behavior:"instant"})),{once:true});
}
const initialParams=new URLSearchParams(location.search);
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const lang = $(".language"), film = $("#film"), cinema = $("#cinema");
const isEN = () => document.documentElement.lang === "en";
const say = (zh,en) => isEN() ? en : zh;
const storage = {
  get(key){ try { return localStorage.getItem("walter."+key); } catch { return null; } },
  put(key,value){ try { localStorage.setItem("walter."+key,value); } catch {} }
};
const scenes = [$(".primary"), ...all(".clip")];
scenes.sort((a,b)=>a.dataset.time-b.dataset.time);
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
  $(".lab-tab").href="lab/?lang="+say("zh","en")+"&v=8";
  $(".buddy svg").setAttribute("aria-label",say("机器人","Robot"));
  $("#pdf").href = "assets/Walter-Portfolio-"+say("ZH","EN")+".pdf?v=8";
  const home=isEN()?shareUrl():$('link[rel="canonical"]').href;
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
  for (const clip of all(".clip")) clip.href = shareUrl(clip.dataset.time);
  all("details").forEach(el=>el.open=true);
});
window.addEventListener("afterprint",()=>{
  if (printState) all("details").forEach((el,i)=>el.open=printState[i]);
  for (const clip of all(".clip")) clip.href = "assets/campus-film.mp4?v=8#t=" + clip.dataset.time;
  printState = null;
});

setLanguage(initialParams.has("lang") ? initialParams.get("lang")==="en" : storage.get("language")==="en");

// Weather is independent of the destination. Indoor venues and the night stage have dedicated camera tracks.
const tour = [
  {
    name:["红磡天桥","Hung Hom footbridge"], photo:"campus", time:0, media:["vista-day","vista-gold","vista-rain"],
    note:["每天从红磡站走到理大，我通常只顾着赶路。做游戏时，我第一次停下来，数天桥的柱子，看车从桥下开过。我想让开场也有这个停顿。先让你认出脚下的路，再把镜头升高，看清这座城市把校园围得有多紧。",
      "On the walk from Hung Hom Station I’m usually in a hurry. Building this bridge made me stop, count the columns and watch traffic pass underneath. I wanted the opening to have that pause. Start on a path you recognise, then lift the camera until you can see how tightly the city wraps around the campus."]
  },
  {
    name:["赛马会创新楼","Innovation Tower"], photo:"tower", time:28, media:["spire-day","spire-gold","spire-rain"],
    note:["在楼下看，创新楼最抢眼的是一层层白色曲线。挂上攀绳后，我总盯着眼前那一小截墙。我把最后一次翻身留到屋顶边缘，让视野一下子打开。现在切到日落，再试试雨天，看看哪一道弧线最先接住光。",
      "From the ground, I notice the building’s long white curves. On the rope, I stare at a tiny patch of wall. I saved the last pull for the roof edge so the skyline fills the screen all at once. Try dusk and rain from the same angle and watch which curve catches the light first."]
  },
  {
    name:["玻璃广场舞台","Glass Plaza stage"], photo:"stage", time:65, media:["showtime"],
    note:["白天，从玻璃顶棚下经过，这里只是一段去上课的路。等天黑，走到舞台前的光圈里，选一首歌。短音点一下，长音跟着节拍按住。连击成功时，身边的光柱会扫过整个广场。",
      "By day, the glass canopy shelters a shortcut to class. Come back at night and step into the circle to pick a track. Tap the short notes and hold the long ones. Build a streak and beams of light sweep across the plaza."]
  },
  {
    name:["文康大楼","Communal Building"], photo:"stairs", time:82, media:["hallcourt"],
    note:["我沿着文康的楼梯反复走，找能从玻璃后面看见球网的第一级台阶。进场后，你要从长椅上借拍，打完还得送回原处。中途想重来，对手会慢慢退场，再出现在发球位。这样，球馆里的一局就有了开头和结尾。",
      "I kept walking down these stairs to find the first step where the net comes into view. Inside, you borrow a racket from the bench and return it after the match. Restart a rally and your opponent fades out, then reappears at the service line. Those small routines give a visit to the court a beginning and an end."]
  },
  {
    name:["邵逸夫体育馆","Shaw Sports Hall"], photo:"shaw", time:110, media:["shaw"],
    note:["穿过红白色走廊，刷卡进馆，两副篮架就在眼前。先在篮下试投，再退到三分线外。蓄力条经过绿色区域时松手，听球是碰了篮筐，还是干净地穿过球网。",
      "Follow the red and white corridor and tap in at the gate. Try a shot from under the basket, then step beyond the arc. Release in the green zone and listen for the difference between a rim shot and a clean swish."]
  },
  {
    name:["X 座室内足球","Block X futsal"], photo:"pitch", time:121, media:["pitch"],
    note:["从天桥入口下楼，先到二层看台。隔着栏杆能看清整片球场，到了场上，视线却只剩眼前几米。试着带球把防守队员引到边线，回传给中路的队友，再跑到门前要球。",
      "The stairs from the footbridge open onto a balcony. From there you can read the whole pitch. Down at court level, the nearest defender fills your view. Draw them wide, pass inside and run to the goal to call for the ball."]
  },
  {
    name:["室外泳池","Outdoor pool"], photo:"pool", time:137, media:["lap","lap-gold","lap-rain"],
    note:["我第一次套中小鸭，下一秒就被弹出的文字挡住了视线。后来我把计分和时间收进底部的小条，让向导站到长椅旁。再回到池边，最先抓住眼睛的就是水里晃动的黄色小点。等它游到第六道，再试着出手。",
      "When I landed my first ring, a message popped up right over the action. I moved the score and timer to a small strip at the bottom and gave the guide a spot beside the bench. Now the first thing I notice is a tiny yellow dot bobbing on the water. Wait until it reaches lane six, then throw."]
  }
];
const stops=all(".route button"), screenLink=$(".screen"), cover=$(".panorama img");
const intro=$("#intro"), pano=$(".panorama"), views=all(".season [data-view]");
const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
const twoDigits=n=>String(n).padStart(2,"0");
let stopIndex=0, lightIndex=0, shot="campus", reel="", inView=!location.hash || location.hash==="#work";
let manualMotion=null;
function allowReel(){
  return manualMotion ?? (!motion.matches && !navigator.connection?.saveData &&
    !["slow-2g","2g"].includes(navigator.connection?.effectiveType));
}
function motionLabel(){
  const paused=!allowReel();
  $("#toggleMotion").setAttribute("aria-label", paused?say("播放动态背景","Play background video"):say("暂停动态背景","Pause background video"));
  $("#toggleMotion").classList.toggle("held",paused);
}
function syncReel(){
  motionLabel();
  if(!allowReel() || !inView || document.hidden || document.querySelector("dialog[open]")){
    intro.pause();
    return;
  }
  if(intro.getAttribute("src")!==reel){
    intro.muted=true;
    intro.src=reel;
  }
  if(intro.paused) intro.play().catch(err=>{
    if(err.name==="NotAllowedError" && intro.getAttribute("src")===reel){
      manualMotion=false;
      motionLabel();
    }
  });
}
intro.addEventListener("playing",()=>{
  if(intro.currentSrc===new URL(reel,document.baseURI).href) intro.classList.add("ready");
});
intro.addEventListener("error",()=>intro.classList.remove("ready"));
$("#toggleMotion").addEventListener("click",()=>{manualMotion=!allowReel();syncReel()});
motion.addEventListener("change",()=>{manualMotion=null;syncReel()});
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
for(const box of all("dialog")) box.addEventListener("close",syncReel);
function chooseStop(index){
  stopIndex=(index+tour.length)%tour.length;
  index=stopIndex;
  const strip=$("#stops"),active=stops[index];
  const offset=active.getBoundingClientRect().left-strip.getBoundingClientRect().left;
  strip.scrollTo({left:strip.scrollLeft+offset+(active.offsetWidth-strip.clientWidth)/2,behavior:motion.matches?"instant":"smooth"});
  const stop=tour[index], outdoor=stop.media.length>1;
  const light=outdoor?lightIndex:0;
  const media=stop.media[light];
  shot=light?views[light].dataset.view:stop.photo;
  stops.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===index)));
  $("#stop-index").textContent=twoDigits(index+1)+" / "+twoDigits(tour.length);
  $("#memo").textContent=say(...stop.note);
  $("#station").textContent=say(...stop.name);
  const timing=[Math.floor(stop.time/60),stop.time%60].map(twoDigits).join(":");
  $(".duration").textContent=index?timing:"02:55";
  screenLink.dataset.time=stop.time;
  screenLink.href="assets/campus-film.mp4?v=8"+(index?"#t="+stop.time:"");
  screenLink.setAttribute("aria-label",index?say("播放"+stop.name[0]+"片段","Play from "+stop.name[1]):say("播放完整演示片","Play the full film"));
  views.forEach((button,i)=>{
    button.hidden=!outdoor;
    button.setAttribute("aria-pressed",String(i===light));
  });
  pano.dataset.view=shot;
  const src="assets/"+media+".mp4";
  if(src!==reel){
    intro.pause();
    intro.classList.remove("ready");
    reel=src;
    cover.src="assets/"+media+".jpg";
    if(!allowReel()){
      intro.removeAttribute("src");
      intro.load();
    }
  }
  syncReel();
}
$(".itinerary").hidden=false;
$(".season").hidden=false;
stops.forEach((button,index)=>button.addEventListener("click",()=>chooseStop(index)));
function stepRoute(direction) {
  dismissGuide();
  chooseStop(stopIndex+direction);
}
$("#backStop").addEventListener("click",()=>stepRoute(-1));
$("#nextStop").addEventListener("click",()=>stepRoute(1));
$(".route-picker").addEventListener("keydown",e=>{
  if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
  e.preventDefault();
  stepRoute(e.key==="ArrowLeft"?-1:1);
  if(e.target.closest(".route"))stops[stopIndex].focus({preventScroll:true});
});
views.forEach((button,index)=>button.addEventListener("click",()=>{
  lightIndex=index;
  chooseStop(stopIndex);
}));
chooseStop(0);

// The guide follows a nearby pointer. Touch users can tap to talk.
const buddy = $(".buddy"), speech = $("#speech");
const guideLines = {
  campus:[
    ["嗨，我是小圆。跟紧我，别跟丢了！","I’m Yuan. Stay close!"],
    ["你走天桥，我数红砖。","You lead. I’ll count the bricks."],
    ["数到第几块了？你又点我！","I lost count. You tapped me!"],
    ["从头来。第一块，第二块……","Back to brick number one…"]
  ],
  tower:[
    ["你先爬。我在下面给你鼓掌。","You climb. I’ll clap from here."],
    ["我也想上去。绳子有 USB 口吗？","Can I plug into that rope?"],
    ["别低头！我会替你看的。","Don’t look down. I’ll do it."],
    ["你看维港，我看你的脚。","You watch the harbour. I’ll spot you."]
  ],
  stairs:[
    ["嘘，听见楼下的球声了吗？","Hear the shuttle downstairs?"],
    ["我当裁判。边线归我盯。","I’ll call the lines."],
    ["刚才那球……我眨眼了。","That last one… I blinked."],
    ["记得还拍，下一场轮到我！","Racket back, please. I’m next!"]
  ],
  stage:[
    ["这里的灯比我的眼睛还亮。","Those spotlights outshine my eyes."],
    ["短的点，长的按住。","Tap the short notes. Hold the long ones."],
    ["左，左，右……我还在上一拍！","Left, left, right… I’m a beat behind!"],
    ["最后一拍，别松太早。","Hold that last beat!"]
  ],
  shaw:[
    ["投进了算你的，篮板算我的。","Your shot. My rebound."],
    ["绿区一到，松手！","Green zone. Let go!"],
    ["再退一步，就到三分线了。","One more step to the arc."],
    ["刚才是空心吧？","Was that a swish?"]
  ],
  pitch:[
    ["右边有空位！","Space on the right!"],
    ["传给我也行。先教我停球。","Pass to me. How do I stop it?"],
    ["过了边线就没地方跑了。","Mind the touchline."],
    ["从看台上看，传球容易多了。","Passing looks easy from up there."]
  ],
  pool:[
    ["第六道那只鸭子刚刚超了我。","A duck in lane six just beat me."],
    ["它没划水。这也算吗？","It didn’t even paddle. Legal?"],
    ["我在岸上加油，绝不挡你。","I’ll cheer from the bench."],
    ["说好套鸭子的，别套我呀！","Hey! Aim for the duck!"]
  ],
  sunset:[
    ["维港亮起来了。再待一分钟？","Harbour lights! One more minute?"],
    ["我把今天最后一点光存起来了。","I saved the last bit of daylight."],
    ["别动，你的影子刚好像个巨人。","Hold still. Your shadow’s huge."],
    ["今天的下班路线，绕远一点吧。","Let’s take the long way home."]
  ],
  rain:[
    ["你带伞了吗？我只带了天线。","Got a brolly? I brought an antenna."],
    ["往棚里挪挪，给我留一小格。","A little room under that roof?"],
    ["刚才是雨滴在替你点我吗？","Did a raindrop just tap me?"],
    ["雨停之前，去舞台听一曲吧。","A song until it clears?"]
  ]
};
const guideTurns=new Map();
let speechTimer,gazeFrame;
function dismissGuide(){
  clearTimeout(speechTimer);
  speech.textContent="";
}
for(const button of [...views,...stops]) button.addEventListener("click",dismissGuide);
buddy.addEventListener("click",()=>{
  const place=guideLines[shot]?shot:tour[stopIndex].photo;
  const lines=guideLines[place]||guideLines.campus;
  const turn=guideTurns.get(place)||0;
  guideTurns.set(place,(turn+1)%lines.length);
  dismissGuide();
  speech.textContent=say(...lines[turn]);
  if(!motion.matches&&buddy.animate){
    buddy.animate([{translate:"0 0"},{translate:"0 -6px"},{translate:"0 0"}],{duration:310,easing:"ease-out"});
  }
  speechTimer=setTimeout(dismissGuide,4200);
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
  chooseStop(stopIndex);
});

// Each photograph comes from the campus project. Only link to a film cue when
// there's a matching scene. The full-resolution image is requested on demand.
const locations=[["visit-metropolis","红磡站外","Hung Hom",null,"走出车站，我想先看见楼和车，再找到通往校园的那座天桥。远处的窗带做了几种深浅，让同一片玻璃在白天也有层次。","Outside the station I wanted the footbridge to stand out against a busy skyline. Alternating bands of glass give the towers depth in daylight."],
  ["vista-gold","红磡天桥","Footbridge",0,"我把最熟悉的上学路放在第一幕。镜头从天桥起步，沿着车流退开，刚才还挡住视野的红砖墙慢慢拼成了一座校园。","The opening follows my commute. Pull back over the traffic and the brick wall that filled the frame becomes part of a whole campus."],
  ["visit-pq","P / Q 座","Blocks P & Q",null,"天桥尽头的红砖楼是我的方向标。沿着入口的路牌走到广场，试着在一块块发光的落点间踩着滑板转弯。","These red brick towers are my compass at the end of the bridge. Follow the signs to the plaza, then try to carve between the glowing skateboard targets."],
  ["visit-gate","畅运道正门","Main entrance",12,"正门的楼梯最适合拿来练滑板。走路时只会看一眼的台阶，站上板以后得一边看坡度，一边找下一个圈。","On foot I barely notice these steps. Put a skateboard under me and I have to read the slope while lining up the next ring."],
  ["spire-gold","创新楼","Innovation Tower",28,"攀到最后几米，你只能看到白色外墙。我把屋顶的视野留到翻过边沿才揭开，让那一整段攀登有个值得停下来的终点。","The last few metres are almost all white wall. I kept the view hidden until the final pull over the ledge so there’s a reason to stop at the top."],
  ["visit-lawn","中央草坪","Central lawn",50,"站在草坪中间，离哪边都不远，也最容易被不同方向的球包围。我的躲避球测试常常从这里开始，先看一圈，再决定往哪跑。","The centre looks safe until balls start arriving from every side. I test the dodgeball game here by checking the edges before committing to a run."],
  ["visit-court","钟楼广场","Clock tower",null,"雨天我最喜欢看钟楼下面这一段路。广场上脚下有水声，再往前走几步进了棚，脚步应该马上干下来。屋顶的边界也要用耳朵来检查。","I check this route by ear in the rain. Across the plaza each step sounds wet. A few steps under cover and the sound should change exactly at the roofline."],
  ["stage","玻璃广场","Glass Plaza",65,"白天可以从广场穿过去。下雨或入夜再来，同一块地方会亮起舞台。站上去跟着节拍跳，平时路过的看台就有了用处。","Walk straight through in daylight. Come back at night or in the rain and the plaza lights up for a rhythm game. The steps along the edge become the audience seats."],
  ["hallcourt","文康大楼","Communal Building",82,"球馆埋得很深。下楼时我让玩家从玻璃后面先瞥见球场，到门口再借拍。场上的对手会等你走进半场，才开始这一局。","The hall sits deep underground. You glimpse a court through glass on the way down, borrow a racket at the entrance and walk into your half to start."],
  ["visit-hoop","邵逸夫体育馆","Shaw Sports Hall",110,"第一人称投篮时，侧移一小步也可能让手臂挡住篮筐。我把瞄准动作和走路摆臂分开，让你能边挪位置边等出手时机。","In first person a single sidestep could swing an arm across the basket. Separating the shooting pose from the walk cycle keeps the rim in sight while you line up a shot."],
  ["visit-driver","地下车道","Kart tunnel",null,"VA 和 X 座之间的通道很长，我索性把它变成往返赛道。你可以从任一端上车，倒车打方向，再听着电机声加速。","The tunnel between VA and Block X was a long walk, so I made it a two-way kart route. Start at either end, steer in reverse and listen for the motor as you accelerate."],
  ["visit-futsal","X 座体育中心","Block X",121,"下楼梯时，墙挡着球场。转出楼梯间，视线越过二层横栏，整片木地板才出现。再下一层，就能从看球的人变成上场的人。","A wall screens the court on the stairs. Turn onto the gallery and the whole floor opens up beyond one long rail. Another flight takes you from spectator to player."],
  ["visit-roof","天台球场","Rooftop court",131,"我把球场放在围网里面，把视线留给外面的楼群。发球时抬起头，先看到球，再看到夕阳下的天际线。","The fence keeps the ball in but leaves the skyline open. Look up to serve and the city comes into view just behind the ball."],
  ["lap","室外泳池","Outdoor pool",137,"泳道线给了我一把现成的尺。看着鸭子从一条线游向另一条线，玩家能估算浮圈飞到水面时，它会游到哪儿。","Lane ropes make a useful ruler. Watch a duck cross from one to the next and estimate where it will be when the ring reaches the water."],
  ["visit-indoor","室内泳池","Indoor pool",147,"在水面上换道躲鸭，遇到横在前面的障碍就潜下去。相同的五十米泳道，加入深度以后，多了一条从下方绕过去的路。","Switch lanes around the ducks, then dive under a barrier. Adding depth gives a familiar fifty-metre lane another route."],
  ["visit-lib","包玉刚图书馆","Library",155,"平常找书，我靠书架编号认路。追机器人的时候，长书架先挡住它，再在下一个转角把它交还给你。原来的排架就够我做一座迷宫。","I usually navigate by shelf numbers. When I chase a robot here, the same shelves hide it and give it away at the next turn. The library already had a maze."],
  ["visit-nightbridge","天桥夜景","Bridge at night",161,"夜里从校园往车站走，栏杆上的灯一路延伸到站口。走到中间回头，能看见天桥另一端的红砖楼群。","On the walk back, the rail lights lead to the station. Turn around halfway to see the brick buildings at the campus end of the bridge."],
  ["visit-green","U Garden","U Garden",null,"有些门在这版里仍然关着。我给餐厅加了玻璃双门，隔着玻璃能看见里面的餐桌。走到门口，你可以判断这是什么地方，也知道今天进不去。","Some doors still stay closed in this build. Through the glass you can see the dining tables. The room tells you what it is, and the sign tells you it’s closed."]];
const album=$("#album"), sheets=$("#locations");
let focusStop=0;
for(const [i, [asset,zh,en]] of locations.entries()){
  const button=document.createElement("button");
  button.type="button";
  button.setAttribute("aria-haspopup","dialog");
  const image=document.createElement("img");
  image.alt="";
  image.loading="lazy";
  image.decoding="async";
  image.src="assets/thumb-"+asset+".webp";
  const name=document.createElement("span");
  name.textContent=say(zh,en);
  name.dataset.en=en;
  name.dataset.zh=zh;
  button.append(image,name);
  button.addEventListener("click",()=>{showPlace(i);openDialog(album)});
  sheets.append(button);
}
function showPlace(i){
  focusStop=(i+locations.length)%locations.length;
  const [asset,zh,en,cue,cnMemo,enMemo]=locations[focusStop];
  $("#albumPhoto").src="assets/"+asset+".jpg";
  $("#albumPhoto").alt=say(zh,en);
  $("#albumName").textContent=say(zh,en);
  $("#albumIndex").textContent=twoDigits(focusStop+1)+" / "+twoDigits(locations.length);
  $("#albumNote").textContent=say(cnMemo,enMemo);
  $("#albumFilm").hidden=cue==null;
}
$("#albumFilm").addEventListener("click",()=>{
  album.close();
  watch(locations[focusStop][3]);
});
$("#albumNext").addEventListener("click",()=>showPlace(focusStop+1));
$("#albumBack").addEventListener("click",()=>showPlace(focusStop-1));
album.addEventListener("keydown",e=>{
  if(e.key!=="ArrowLeft" && e.key!=="ArrowRight")return;
  e.preventDefault();
  showPlace(focusStop+(e.key==="ArrowRight"?1:-1));
});
let startTouch=null;
album.addEventListener("touchstart",e=>{startTouch=e.touches.length===1?e.touches[0]:null},{passive:true});
album.addEventListener("touchend",e=>{
  if(!startTouch)return;
  const dx=e.changedTouches[0].clientX-startTouch.clientX;
  const dy=e.changedTouches[0].clientY-startTouch.clientY;
  if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5)showPlace(focusStop+(dx>0?-1:1));
  startTouch=null;
},{passive:true});
