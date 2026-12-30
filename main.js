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
const scenes = all(".clip");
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
  $(".lab-tab").href="lab/?lang="+say("zh","en")+"&v=10";
  $(".buddy svg").setAttribute("aria-label",say("机器人","Robot"));
  const home=isEN()?shareUrl():$('link[rel="canonical"]').href;
  const printLink=$(".print-link a");
  printLink.href=home;
  printLink.textContent=home.replace("https://","");
  $(".top .brand").href="./?lang="+say("zh","en");
  $(".foot .brand").href="./?lang="+say("zh","en")+"#main";
  buttons.forEach((button,i) => {
    button.textContent=scenes[i].querySelector("h3 span").textContent;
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
  const index = buttons.reduce((id,btn,i)=>+btn.dataset.time<=time ? i : id,-1);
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
const copyDialog=$("#copybox"), copyField=$("#copybox input");
copyDialog.addEventListener("close",()=>{copyField.value=""});
async function copyValue(value,status,success,title){
  try{
    await navigator.clipboard.writeText(value);
    status.textContent=success;
    clearTimeout(shareTimers.get(status));
    shareTimers.set(status,setTimeout(()=>status.textContent="",2200));
  }catch{
    $("#copybox h2").textContent=title;
    copyField.setAttribute("aria-label",title);
    copyField.value=value;
    openDialog(copyDialog);
    copyField.focus();
    copyField.select();
  }
}
function share(time){
  return copyValue(shareUrl(time),time===undefined?$("#toast"):$("#copied-at"),
    say("已复制链接","Link copied"),say("作品链接","Portfolio link"));
}
$("#copyEmail").addEventListener("click",()=>{
  const user=["2110","5863","d"].join("");
  const host=["connect","polyu","hk"].join(".");
  copyValue([user,host].join("@"),$("#toast"),say("邮箱已复制","Email copied"),
    say("请手动复制邮箱","Copy email manually"));
});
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
  for (const clip of all(".clip")) clip.href = "assets/campus-film.mp4?v=10#t=" + clip.dataset.time;
  printState = null;
});

setLanguage(initialParams.has("lang") ? initialParams.get("lang")==="en" : storage.get("language")==="en");

// Weather is independent of the destination. Indoor venues and the night stage have dedicated camera tracks.
const tour = [
  {"name": ["红磡天桥", "Hung Hom footbridge"], "photo": "campus", "time": 0, "media": ["vista-day", "vista-gold", "vista-rain"], "note": ["从红磡站出来，跟着桥下的车流走一段。先看天桥尽头那排红砖楼，再切到日落，同一排窗户会映出一条金边。下雨时，顺着有盖的一侧就能一路走进校园。", "Follow the traffic beneath the footbridge from Hung Hom Station. At sunset, the windows at the far end pick up a thin band of gold. In the rain, the covered side leads all the way to campus."]},
  {"name": ["赛马会创新楼", "Innovation Tower"], "photo": "tower", "time": 28, "media": ["spire-day", "spire-gold", "spire-rain"], "note": ["在红砖楼之间找那道白色的弧线。白天能看清一层层向外伸出的楼板，傍晚转角先亮起来。顺着外墙的绳索往上爬，翻过最后一道边沿，就能看见维港。", "Look for a white curve among the brick buildings. Daylight reveals the overhanging floors. At dusk the corners catch the last of the sun. Follow the rope over the final ledge for a view of Victoria Harbour."]},
  {"name": ["中央草坪", "Central lawn"], "photo": "lawn", "time": 50, "media": ["quad-day", "quad-gold", "quad-rain"], "note": ["从旁边的连廊看，中央草坪只是一块安静的空地。走进草地开始躲避球，四周都有来球。退到边线能多看见几个方向，留给自己躲闪的距离也更短。", "The central lawn looks quiet from the walkway. Start a dodgeball round and balls come in from every side. From the edge you can see more of the field, but you have less room to dodge."]},
  {"name": ["室外泳池", "Outdoor pool"], "photo": "pool", "time": 137, "media": ["lap", "lap-gold", "lap-rain"], "note": ["天气一变，最先看出区别的是水面。黄昏时，楼影横过整条泳道。雨点打散倒影后，可以沿着浮标找准方向，赶在小黄鸭游出射程前抛出手里的圈。", "The changing light is easiest to see on the water. At dusk a building’s shadow stretches across the lanes. When rain breaks up its reflection, use the lane ropes to line up a throw before a duck swims out of reach."]},
  {"name": ["校园俯瞰", "Campus from above"], "photo": "bird", "time": 7, "media": ["bird-day", "bird-gold", "bird-rain"], "note": ["把视线从正门移到屋顶上方，找找白色的创新楼、中央草坪和室外泳池。从地面走过去要转好几次弯，在空中却一眼就能看清它们之间的距离。", "Look beyond the main entrance for the white tower, central lawn and outdoor pool. On foot it takes several turns to get from one to the next. From the rooftops you can see how close they are."]},
  {"name": ["玻璃广场舞台", "Glass Plaza stage"], "photo": "stage", "time": 65, "media": ["showtime"], "note": ["雨天或入夜后，广场上会亮起一个光圈。走进去选一首曲子，短音点按，长音按住。连着踩准几拍，再看灯光怎么沿着舞台铺开。", "At night or in the rain, step into the circle of light on the plaza. Pick a track, tap short notes and hold the long ones. Keep a streak going to see the lights spread across the stage."]},
  {"name": ["文康大楼", "Communal Building"], "photo": "stairs", "time": 82, "media": ["hallcourt"], "note": ["从检录处往里走，借一把球拍，站进发球区。接高远球时先往后退一点，回球后尽快回到中场。想再打一局可以直接重开，离开球馆前记得还拍。", "Walk past check-in, borrow a racket and take your place in the service court. Step back for a high clear and recover to the centre after the return. Play another round or return the racket before you leave."]},
  {"name": ["邵逸夫体育馆", "Shaw Sports Hall"], "photo": "shaw", "time": 110, "media": ["shaw"], "note": ["先站在罚球线试投，再挪到侧翼。篮板的角度变了，出手时机也得跟着调。等投篮条进入绿区再松手，看看这一球是擦板入筐，还是弹到队友面前。", "Try a free throw, then step out to the wing. Watch how the angle to the backboard changes. Release in the green zone and see whether the shot banks in or leaves a rebound for a teammate."]},
  {"name": ["X 座室内足球", "Block X futsal"], "photo": "pitch", "time": 121, "media": ["pitch"], "note": ["从二楼栏杆边能看清整块五人制球场。下场后，视野一下子窄了。先看队友的位置，再带球吸引防守，等边路空出来就把球分过去。", "From the upstairs railing the whole futsal court fits in view. At pitch level there is much less to see. Check where your teammates are, draw a defender in and pass wide as the space opens up."]},
  {"name": ["室内泳池 · 障碍挑战", "Indoor obstacle swim"], "photo": "dive", "time": 147, "media": ["dive"], "note": ["在水面上能看清下一道障碍，却不一定看得见下面的空隙。先侧移避开漂浮物，靠近横杆时下潜，从底下穿过去，再浮上来找下一条路线。", "From the surface you can spot the next obstacle but not always the gap underneath. Dodge the floats, dive just before the crossbar and come up on the other side to plan your next move."]}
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
  const indoor=tour[stopIndex].media.length===1;
  $("#motionText").textContent=paused ? (indoor?say("播放画面","Play video"):say("播放","Play")) : (indoor?say("暂停画面","Pause video"):say("暂停","Pause"));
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
  screenLink.href="assets/campus-film.mp4?v=10"+(index?"#t="+stop.time:"");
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
  lawn:[
    ["往左躲！等下，那是我的左边。","Dodge left! Oh, that was my left."],
    ["草地上那颗球刚才还在我头顶。","That ball on the grass just grazed my antenna."],
    ["去边线歇会儿？我帮你望风。","Need a break? I’ll watch the sidelines."]
  ],
  bird:[
    ["看见我了吗？草坪边上那个小白点。","See that little white dot by the lawn? That’s me."],
    ["从这里看，泳池像块蓝色的橡皮。","The pool looks like a blue eraser from up here."],
    ["下去的时候，能顺便捎我一程吗？","Can I catch a ride back down?"]
  ],
  dive:[
    ["你潜水，我在岸上掐表。","You dive. I’ll run the stopwatch."],
    ["前面那一杆，记得从水下过！","Go under that next bar!"],
    ["我只防泼水，潜水可不行。","I’m splashproof. Diving is a different story."]
  ],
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
const postcards=[
  ["从红磡站出来，认准天桥。我的小短腿也能走完全程。","Take the bridge from Hung Hom. Even my little legs can manage it."],
  ["BC203 有两扇红框门。猜猜我从哪边出来？","Two red doors lead to BC203. Guess which one I’ll come out of."],
  ["我试过坐讲堂最后一排。只看得见前面的椅背。","I tried the back row. Lovely view of a chair."],
  ["到了文康，往上是饭堂，往下是球场。你先去哪边？","At the Communal Building, food is upstairs and sports are downstairs. Which first?"],
  ["再下一段楼梯。听见球拍的声音了吗？","One more flight down. Hear the shuttles popping?"],
  ["别看我个子小，发球机打来的球我能躲开。","I can dodge a shuttle from the launcher. Being small helps."],
  ["下沉草坪那颗球会拐弯。真的！","The ball on the sunken lawn turns in mid-air. I swear!"],
  ["雨天走过长廊，听听脚步声在哪儿变了。","Walk under cover in the rain. Hear the footsteps change?"],
  ["去天台找我吧。两块网球场中间，给你留了座。","Find me between the rooftop tennis courts. I saved you a seat."],
  ["图书馆里咱们小点声。我的轮子刚上过油。","Shh, we’re in the library. I just oiled my wheels."],
  ["我在泳池边数过鸭子。每次都多一只。","I counted the ducks again. There’s always one more."],
  ["去 X 座的地下车道，过弯前先松一点油门。","Heading to Block X by kart? Ease off before the bend."],
  ["上次踢室内足球，我当了半场球门柱。","I spent half a futsal match as a goalpost."],
  ["等天黑再去玻璃广场，我给你占第一排。","Meet me at Glass Plaza after dark. I’ll save the front row."],
  ["太阳要落山了。去创新楼顶看最后一点光吧。","Race you up Innovation Tower for the last bit of daylight."],
  ["站在大阶梯上回头，校徽就在你头顶。","Turn around on the main steps. The crest is right above you."],
  ["还想再逛一圈？这回换你带路。","Another lap? Your turn to lead."]
];
const guideTurns=new Map();
const replies=[0,1,2].map(i=>{
  const sound=new Audio();
  sound.preload="none";
  sound.src="assets/yuan-"+i+".wav";
  sound.volume=.26;
  return sound;
});
let reply;
function greet(turn){
  reply?.pause();
  reply=replies[turn%replies.length];
  reply.currentTime=0;
  reply.play().catch(()=>{});
}
let speechTimer,gazeFrame;
function dismissGuide(){
  clearTimeout(speechTimer);
  speech.textContent="";
}
for(const button of [...views,...stops]) button.addEventListener("click",dismissGuide);
buddy.addEventListener("click",()=>{
  const place=guideLines[shot]?shot:tour[stopIndex].photo;
  const lines=[...(guideLines[place]||guideLines.campus),...postcards].slice(0,20);
  const turn=guideTurns.get(place)||0;
  guideTurns.set(place,(turn+1)%lines.length);
  dismissGuide();
  speech.dataset.folio=say("小圆","YUAN")+"   /   "+String(turn+1).padStart(2,"0")+" · "+lines.length;
  speech.textContent=say(...lines[turn]);
  greet(turn);
  if(!motion.matches&&speech.animate){
    speech.getAnimations().forEach(fx=>fx.cancel());
    speech.animate([{opacity:0,transform:"translateY(6px) scale(.97)"},{opacity:1,transform:"none"}],{duration:230,easing:"ease-out"});
  }
  if(!motion.matches&&buddy.animate){
    buddy.animate([{translate:"0 0"},{translate:"0 -6px"},{translate:"0 0"}],{duration:310,easing:"ease-out"});
  }
  speechTimer=setTimeout(dismissGuide,5400);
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

// Keep the gallery independent of the film. Load full-size photos on demand.
const locations=[
  ["bird-day", "校园俯瞰", "Campus from above", "从桥头升到屋顶上方，能看清车站、红砖楼和正门之间的步行路线。", "Rise above the bridge to trace the walking route from the station past the red brick buildings to the main entrance."],
  ["visit-metropolis", "红磡站外", "Hung Hom", "从红磡站出来，先看车流，再找横跨车道的天桥。桥那头，红砖楼之间露出的路口就是进校园的方向。", "Outside Hung Hom Station, look across the traffic for the footbridge. The gap between the brick buildings at the far end marks the way onto campus."],
  ["vista-gold", "红磡天桥", "Footbridge", "傍晚过桥，右手边的玻璃开始反光。走到桥中间回头，正好能看见车站和脚下的几条车道。", "At dusk the glass on the right catches the sun. Turn around halfway across the bridge to see the station and the traffic below."],
  ["visit-pq", "P / Q 座", "Blocks P & Q", "在天桥尽头沿 P、Q 座的路牌走到广场。亮起的落点有高有低，先看好下一步再起跳。", "Follow the signs for Blocks P and Q into the plaza. The lit landing spots vary in height, so pick the next one before you jump."],
  ["visit-gate", "畅运道正门", "Main entrance", "正门的楼梯最适合拿来练滑板。走路时只会看一眼的台阶，站上板以后得一边看坡度，一边找下一个圈。", "On foot I barely notice these steps. Put a skateboard under me and I have to read the slope while lining up the next ring."],
  ["tour-alumni", "A 座校友荟", "Alumni Atrium", "上正门大阶梯左转进 A 座。顺着展画走，紫色长椅就藏在转角。", "Turn left at the top of the main steps. Follow the prints around the corner to the violet bench in Block A."],
  ["tour-bcdoors", "B/C 教学区", "Blocks B and C", "穿过红砖长廊，找一对共用红色门框的玻璃门。两条过道都通向讲堂。", "Look for two glass doors under one red frame along the brick corridor. Both aisles lead to the lecture theatre."],
  ["tour-bcfront", "BC203 演讲厅", "BC203 Lecture Theatre", "从后排往前看，投影幕把两块黑板隔开。沿桌边走到讲台，再回头看整排蓝色座椅。", "The screen sits between two blackboards. Walk down to the lectern and turn around to see the rows of blue seats."],
  ["tour-junction", "竹园广场", "Bamboo Court", "从教学楼出来，沿花坛走进有盖广场。白柱之间能看见对面的红砖楼。", "Step out of the teaching block and follow the planters through the covered court. The red brick wings appear between its white columns."],
  ["visit-green", "U Garden", "U Garden", "黄铜门框和双扇玻璃门后面是 U Garden。餐厅暂未开放，从门外能看到里面的桌椅。", "Behind the brass frame and double glass doors is U Garden. The restaurant is closed, but the tables are visible through the glass."],
  ["visit-lawn", "中央草坪", "Central lawn", "站在草地中央，退路最多，也最容易被来球包围。先侧身让过第一颗球，落脚前看一眼斜后方。", "At midfield there is room to dodge in any direction. Slip past the first ball and check over your shoulder before committing to a second step."],
  ["tour-lower2", "下沉草坪", "Sunken lawn", "沿大阶梯走到草坪，橙线旁的小圆负责介绍变线躲避球。别贴着墙站，球还会弹回来。", "Take the broad steps down to the grass. Yuan waits by the orange line. Leave room to dodge the rebound."],
  ["visit-court", "钟楼广场", "Clock tower", "沿钟楼往连廊走几步，雨声还在，脚下溅起的水声却停了。走出屋檐，能听见鞋底重新踩上湿地。", "Take a few steps from the clock tower into the arcade. You can still hear the rain, but the splashing stops until you step out from under the roof."],
  ["visit-lib", "包玉刚图书馆", "Library", "机器人钻进书架间的小路，到了转角就看不见了。记住它经过的书架编号，换一条走道去前面堵它。", "The robot disappears around the end of a shelf. Check the shelf number and cut through the next aisle to intercept it."],
  ["spire-gold", "创新楼", "Innovation Tower", "最后几米，视野里几乎只剩下白色外墙。翻过天台边沿，维港和两岸的楼群才一起出现。", "For the last few metres all you can see is the white facade. Pull over the roof edge and the harbour opens up between the two skylines."],
  ["tour-garage2", "创新楼下层工坊", "Design workshops", "从创新楼下沉庭院沿遮棚走，工坊的窗户排在一侧。走到尽头，楼梯又把人带回平台。", "Under the tower, workshop windows line the covered path. Take the stairs at the far end back to the podium."],
  ["stage", "玻璃广场", "Glass Plaza", "白天可以从广场穿过去。下雨或入夜再来，同一块地方会亮起舞台。站上去跟着节拍跳，平时路过的看台就有了用处。", "Walk straight through in daylight. Come back at night or in the rain and the plaza lights up for a rhythm game. The steps along the edge become the audience seats."],
  ["hallcourt", "文康大楼", "Communal Building", "沿楼梯下到球馆，经过检录处，在门口借拍。对手会等你发球。比赛结束后，回到入口把球拍放回原位。", "Follow the stairs down to check-in and pick up a racket by the entrance. Your opponent waits for the serve. Return the racket on the way out."],
  ["tour-cbsteps", "文康楼梯厅", "Communal Building stairs", "同一个转角，两条楼梯。向上去三楼食堂，沿 SH2 的牌子往下走就到体育馆。", "Two staircases share the landing. Go up for the canteen or follow the SH2 sign downstairs to the sports hall."],
  ["tour-sh2c", "地下羽毛球馆 · SH2", "Underground courts · SH2", "过闸后再下几段楼梯，才看到一排羽毛球场。10 号场练接发，11 号场可以和对手打一局。", "Beyond the gate, another flight leads down to the courts. Practise returns on Court 10 or play a match on Court 11."],
  ["tour-vault", "VA 中庭", "U Atrium", "从便利店门口抬头看，树冠正对着采光顶。沿着长桌走，另一头通往售卖机走廊。", "Look up from the convenience store. The tree reaches toward the skylight, and the long tables lead to the vending machines."],
  ["tour-entry", "邵逸夫体育馆接待处", "Shaw reception", "从 VA 下楼，在球馆闸机旁找接待窗。窗台上的话筒和刷卡器都能凑近看。", "Downstairs by the gates, look through the reception window. A microphone and card reader sit on the ledge."],
  ["visit-hoop", "邵逸夫体育馆", "Shaw Sports Hall", "从底角运球到侧翼，篮板在视野里慢慢转正。起跳后留意投篮条，指针进入绿区就可以松手。", "Dribble out of the corner and watch the backboard come into view. Jump and release as the marker enters the green zone."],
  ["visit-roof", "天台球场", "Rooftop court", "围网里是网球场，围网外是整排楼群。傍晚发球，抛起来的球会短暂越过天际线。", "A mesh fence separates the rooftop court from the skyline. Toss the ball for a serve at dusk and it briefly clears the buildings."],
  ["lap", "室外泳池", "Outdoor pool", "浮标把水面分成一条条泳道。看小黄鸭游过一条泳道要多久，朝它前面一点抛圈。", "Use the lane ropes to judge how fast the duck is swimming. Aim a little ahead so the ring and the duck arrive together."],
  ["visit-driver", "地下车道", "Kart tunnel", "地下车道连着 VA 和 X 座。两头都能上车，选好方向，沿着车道穿过弯道，开到另一边下车。", "The tunnel links Blocks VA and X. Pick up a kart at either end, follow the bends and get out at the opposite end."],
  ["visit-futsal", "X 座体育中心", "Block X", "下楼梯时，墙挡着球场。转出楼梯间，视线越过二层横栏，整片木地板才出现。再下一层，就能从看球的人变成上场的人。", "A wall screens the court on the stairs. Turn onto the gallery and the whole floor opens up beyond one long rail. Another flight takes you from spectator to player."],
  ["visit-indoor", "室内泳池", "Indoor pool", "在水面上换道躲鸭，遇到横在前面的障碍就潜下去。相同的五十米泳道，加入深度以后，多了一条从下方绕过去的路。", "Switch lanes around the ducks, then dive under a barrier. Adding depth gives a familiar fifty-metre lane another route."],
  ["tour-xroof", "X 座屋顶花园", "Block X roof garden", "出了天桥沿平台上楼。走到花坛边，回头还能看见咖啡店和身后的连廊。", "Climb from the footbridge to the terrace. Look back from the planter toward the café and the covered walkway."],
  ["visit-nightbridge", "天桥夜景", "Bridge at night", "夜里从校园往车站走，栏杆上的灯一路延伸到站口。走到中间回头，能看见天桥另一端的红砖楼群。", "On the walk back, the rail lights lead to the station. Turn around halfway to see the brick buildings at the campus end of the bridge."]
];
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
  const [asset,zh,en,cnMemo,enMemo]=locations[focusStop];
  $("#albumPhoto").src="assets/"+asset+".jpg";
  $("#albumPhoto").alt=say(zh,en);
  $("#albumName").textContent=say(zh,en);
  $("#albumIndex").textContent=twoDigits(focusStop+1)+" / "+twoDigits(locations.length);
  $("#albumNote").textContent=say(cnMemo,enMemo);
}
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
