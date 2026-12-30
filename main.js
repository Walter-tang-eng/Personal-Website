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
  el.addEventListener("click", () => watch(0,link));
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
  $(".lab-tab").href="lab/?lang="+say("zh","en")+"&v=13";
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
  box.querySelector(".close").addEventListener("click",()=>dismissDialog(box));
  box.addEventListener("click", event=>{
    if (event.target !== box) return;
    const {left,top,right,bottom} = box.getBoundingClientRect();
    if (event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) dismissDialog(box);
  });
}
function dismissDialog(box) {
  if (box === album && !motion.matches) return closePhoto();
  box.close();
}
const fullFilm = film.getAttribute("src");
const tracks = all("#film track");
const trackSources = tracks.map(track=>track.getAttribute("src"));
const fullTitle = [$("#filmTitle").textContent, $("#filmTitle").dataset.en];
let currentClip = null;
function selectFilm(link) {
  const key = link?.dataset.clip;
  const source = key ? link.getAttribute("href") : fullFilm;
  currentClip = link;
  $("#filmTitle").textContent = key ? link.querySelector("h3 span").textContent : say(...fullTitle);
  $(".scene-list").hidden = !!key;
  $("#filmError a").href = source;
  if (film.getAttribute("src") === source) return;
  film.pause();
  film.removeAttribute("poster");
  tracks.forEach((track,i)=>{
    track.src = key ? "assets/plays/"+key+(i===0 ? "-zh.vtt" : "-en.vtt") : trackSources[i];
  });
  film.src = source;
  film.load();
}
function watch(time,link=null,autoplay=true){
  openDialog(cinema);
  selectFilm(link);
  $("#filmError").hidden = true;
  film.currentTime = time;
  if (!autoplay) {
    film.preload="metadata";
    return;
  }
  film.play().catch(error=>{
    if (error.name!=="AbortError" && error.name!=="NotAllowedError") $("#filmError").hidden = false;
  });
  updateScene(time);
}
function updateScene(time){
  if (currentClip) return;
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
  if(current.searchParams.has("t") || current.searchParams.has("clip")){
    current.searchParams.delete("clip");
    current.searchParams.delete("t");
    history.replaceState(null,"",current);
  }
});
for (const anchor of all("a[data-time]")){
  anchor.addEventListener("click",event=>{
    if(event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !cinema.showModal) return;
    event.preventDefault();
    watch(0,anchor.dataset.clip ? anchor : null);
  });
}
function shareUrl(time,clip){
  const link=new URL($('link[rel="canonical"]').href);
  link.searchParams.set("lang",say("zh","en"));
  if(clip) link.searchParams.set("clip",clip);
  if(time!==undefined) link.searchParams.set("t",String(time));
  return link.href;
}
const copyDialog=$("#copybox"), copyField=$("#copybox input");
copyDialog.addEventListener("close",()=>{copyField.value=""});
const email=$("#copyEmail"), toast=$("#toast");
let emailTimer;
email.addEventListener("pointerdown",event=>{
  if(event.button!==0)return;
  email.setPointerCapture(event.pointerId);
  email.classList.add("pressed");
});
email.addEventListener("lostpointercapture",()=>email.classList.remove("pressed"));
email.addEventListener("click",async()=>{
  if(email.getAttribute("aria-busy")==="true")return;
  clearTimeout(emailTimer);
  email.classList.remove("copied");
  email.setAttribute("aria-busy","true");
  toast.textContent=say("正在复制邮箱…","Copying email…");
  const user=["2110","5863","d"].join("");
  const host=["connect","polyu","hk"].join(".");
  const address=[user,host].join("@");
  try{
    await navigator.clipboard.writeText(address);
    email.classList.add("copied");
    toast.textContent=say("邮箱已复制","Email copied");
    emailTimer=setTimeout(()=>{
      toast.textContent="";
      email.classList.remove("copied");
    },1750);
  }catch{
    toast.textContent="";
    copyField.value=address;
    openDialog(copyDialog);
    copyField.focus();
    copyField.select();
  }finally{
    email.removeAttribute("aria-busy");
  }
});
setLanguage(initialParams.has("lang") ? initialParams.get("lang")==="en" : storage.get("language")==="en");
const requestedTime=initialParams.get("t");
const requestedClip=scenes.find(link=>link.dataset.clip===initialParams.get("clip"));
if(cinema.showModal && (requestedClip || (requestedTime!==null && /^\d{1,3}$/.test(requestedTime) && Number(requestedTime)<175))){
  const at=Math.max(0, Math.min(requestedClip ? Number(requestedClip.querySelector("time").dateTime.slice(2,-1))-.6 : 174, Number(requestedTime)||0));
  watch(at,requestedClip||null,false);
}
let printState;
window.addEventListener("beforeprint",()=>{
  printState = all("details").map(el=>el.open);
  for (const clip of all(".clip")) clip.href = shareUrl(0,clip.dataset.clip);
  all("details").forEach(el=>el.open=true);
});
window.addEventListener("afterprint",()=>{
  if (printState) all("details").forEach((el,i)=>el.open=printState[i]);
  for (const clip of all(".clip")) clip.href = "assets/plays/"+clip.dataset.clip+".mp4";
  printState = null;
});


// Weather is independent of the destination. Indoor venues and the night stage have dedicated camera tracks.
const tour = [
  {"name": ["红磡天桥", "Hung Hom footbridge"], "photo": "campus", "media": ["vista-day", "vista-gold", "vista-rain"], "note": ["从红磡站出来，跟着桥下的车流走一段。先看天桥尽头那排红砖楼，再切到日落，同一排窗户会映出一条金边。下雨时，顺着有盖的一侧就能一路走进校园。", "Follow the traffic beneath the footbridge from Hung Hom Station. At sunset, the windows at the far end pick up a thin band of gold. In the rain, the covered side leads all the way to campus."]},
  {"name": ["赛马会创新楼", "Innovation Tower"], "photo": "tower", "media": ["spire-day", "spire-gold", "spire-rain"], "note": ["在红砖楼之间找那道白色的弧线。白天能看清一层层向外伸出的楼板，傍晚转角先亮起来。顺着外墙的绳索往上爬，翻过最后一道边沿，就能看见维港。", "Look for a white curve among the brick buildings. Daylight reveals the overhanging floors. At dusk the corners catch the last of the sun. Follow the rope over the final ledge for a view of Victoria Harbour."]},
  {"name": ["中央草坪", "Central lawn"], "photo": "lawn", "media": ["quad-day", "quad-gold", "quad-rain"], "note": ["从旁边的连廊看，中央草坪只是一块安静的空地。走进草地开始躲避球，四周都有来球。退到边线能多看见几个方向，留给自己躲闪的距离也更短。", "The central lawn looks quiet from the walkway. Start a dodgeball round and balls come in from every side. From the edge you can see more of the field, but you have less room to dodge."]},
  {"name": ["室外泳池", "Outdoor pool"], "photo": "pool", "media": ["lap", "lap-gold", "lap-rain"], "note": ["天气一变，最先看出区别的是水面。黄昏时，楼影横过整条泳道。雨点打散倒影后，可以沿着浮标找准方向，赶在小黄鸭游出射程前抛出手里的圈。", "The changing light is easiest to see on the water. At dusk a building’s shadow stretches across the lanes. When rain breaks up its reflection, use the lane ropes to line up a throw before a duck swims out of reach."]},
  {"name": ["校园俯瞰", "Campus from above"], "photo": "bird", "media": ["bird-day", "bird-gold", "bird-rain"], "note": ["把视线从正门移到屋顶上方，找找白色的创新楼、中央草坪和室外泳池。从地面走过去要转好几次弯，在空中却一眼就能看清它们之间的距离。", "Look beyond the main entrance for the white tower, central lawn and outdoor pool. On foot it takes several turns to get from one to the next. From the rooftops you can see how close they are."]},
  {"name": ["文康大楼", "Communal Building"], "photo": "stairs", "media": ["hallcourt"], "note": ["从检录处往里走，借一把球拍，站进发球区。接高远球时先往后退一点，回球后尽快回到中场。想再打一局可以直接重开，离开球馆前记得还拍。", "Walk past check-in, borrow a racket and take your place in the service court. Step back for a high clear and recover to the centre after the return. Play another round or return the racket before you leave."]},
  {"name": ["邵逸夫体育馆", "Shaw Sports Hall"], "photo": "shaw", "media": ["shaw"], "note": ["先站在罚球线试投，再挪到侧翼。篮板的角度变了，出手时机也得跟着调。等投篮条进入绿区再松手，看看这一球是擦板入筐，还是弹到队友面前。", "Try a free throw, then step out to the wing. Watch how the angle to the backboard changes. Release in the green zone and see whether the shot banks in or leaves a rebound for a teammate."]},
  {"name": ["X 座室内足球", "Block X futsal"], "photo": "pitch", "media": ["pitch"], "note": ["从二楼栏杆边能看清整块五人制球场。下场后，视野一下子窄了。先看队友的位置，再带球吸引防守，等边路空出来就把球分过去。", "From the upstairs railing the whole futsal court fits in view. At pitch level there is much less to see. Check where your teammates are, draw a defender in and pass wide as the space opens up."]},
  {"name": ["室内泳池 · 障碍挑战", "Indoor obstacle swim"], "photo": "dive", "media": ["dive"], "note": ["在水面上能看清下一道障碍，却不一定看得见下面的空隙。先侧移避开漂浮物，靠近横杆时下潜，从底下穿过去，再浮上来找下一条路线。", "From the surface you can spot the next obstacle but not always the gap underneath. Dodge the floats, dive just before the crossbar and come up on the other side to plan your next move."]},
  {"name": ["玻璃广场舞台", "Glass Plaza stage"], "photo": "stage", "media": ["showtime"], "note": ["雨天或入夜后，广场上会亮起一个光圈。走进去选一首曲子，短音点按，长音按住。连着踩准几拍，再看灯光怎么沿着舞台铺开。", "At night or in the rain, step into the circle of light on the plaza. Pick a track, tap short notes and hold the long ones. Keep a streak going to see the lights spread across the stage."]}
];
const stops=all(".route button"), cover=$(".panorama img");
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
  stopIndex=Math.min(tour.length-1,Math.max(0,index));
  $("#backStop").disabled=stopIndex===0;
  $("#nextStop").disabled=stopIndex===tour.length-1;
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
  views.forEach((button,i)=>{
    button.hidden=!outdoor;
    button.setAttribute("aria-pressed",String(i===light));
  });
  pano.dataset.view=shot;
  const src="assets/"+media+".mp4?v=12";
  if(src!==reel){
    intro.pause();
    intro.classList.remove("ready");
    reel=src;
    cover.src="assets/"+media+".jpg?v=12";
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
  ["bird-day", "校园俯瞰", "Campus from above"],
  ["visit-station", "红磡站大堂", "Hung Hom concourse"],
  ["visit-metropolis", "红磡站外", "Hung Hom"],
  ["vista-gold", "红磡天桥", "Footbridge"],
  ["visit-passage", "天桥内侧", "Inside the footbridge"],
  ["visit-pq", "P / Q 座", "Blocks P & Q"],
  ["visit-gate", "畅运道正门", "Main entrance"],
  ["tour-alumni", "A 座校友荟", "Alumni Atrium"],
  ["tour-bcdoors", "B/C 教学区", "Blocks B and C"],
  ["tour-bcfront", "BC203 演讲厅", "BC203 Lecture Theatre"],
  ["tour-junction", "竹园广场", "Bamboo Court"],
  ["visit-green", "U Garden", "U Garden"],
  ["visit-lawn", "中央草坪", "Central lawn"],
  ["tour-lower2", "下沉草坪", "Sunken lawn"],
  ["visit-court", "钟楼广场", "Clock tower"],
  ["visit-lib", "包玉刚图书馆", "Library"],
  ["spire-gold", "创新楼", "Innovation Tower"],
  ["tour-garage2", "创新楼下层工坊", "Design workshops"],
  ["hallcourt", "文康大楼", "Communal Building"],
  ["tour-cbsteps", "文康楼梯厅", "Communal Building stairs"],
  ["tour-sh2c", "地下羽毛球馆 · SH2", "Underground courts · SH2"],
  ["tour-vault", "VA 中庭", "VA Atrium"],
  ["tour-entry", "邵逸夫体育馆接待处", "Shaw reception"],
  ["visit-hoop", "邵逸夫体育馆", "Shaw Sports Hall"],
  ["visit-roof", "天台球场", "Rooftop court"],
  ["lap", "室外泳池", "Outdoor pool"],
  ["visit-driver", "地下车道", "Kart tunnel"],
  ["visit-futsal", "X 座体育中心", "Block X"],
  ["visit-indoor", "室内泳池", "Indoor pool"],
  ["tour-xroof", "X 座屋顶花园", "Block X roof garden"],
  ["visit-nightbridge", "天桥夜景", "Bridge at night"],
  ["showtime", "玻璃广场", "Glass Plaza"]
];
const album=$("#album"), sheets=$("#locations");
let focusStop=0;
const photoURL=(asset,thumb=false)=>"assets/"+(thumb?"thumb-":"")+asset+
  (thumb?".webp":".jpg")+"?v="+(asset==="tour-entry"?"13":"12");
for(const [i, [asset,zh,en]] of locations.entries()){
  const button=document.createElement("button");
  button.type="button";
  button.setAttribute("aria-haspopup","dialog");
  const image=document.createElement("img");
  image.alt="";
  image.loading="lazy";
  image.decoding="async";
  image.src=photoURL(asset,true);
  const name=document.createElement("span");
  name.textContent=say(zh,en);
  name.dataset.en=en;
  name.dataset.zh=zh;
  button.append(image,name);
  button.addEventListener("click",()=>openPhoto(i,button));
  sheets.append(button);
}
let closingPhoto=false, photoMotion;
function openPhoto(i,source){
  showPlace(i);
  openDialog(album);
  if(motion.matches)return;
  const box=source.getBoundingClientRect(), view=album.getBoundingClientRect();
  const x=box.left+box.width/2-view.left-view.width/2;
  const y=box.top+box.height/2-view.top-view.height/2;
  album.style.setProperty("--entry-x",x*.16+"px");
  album.style.setProperty("--entry-y",y*.16+"px");
  photoMotion=album.animate([
    {opacity:.1,transform:"translate(var(--entry-x),var(--entry-y)) scale(.84)"},
    {opacity:1,transform:"none"}
  ],{duration:305,easing:"cubic-bezier(.19,.8,.22,1)"});
}
async function closePhoto(){
  if(closingPhoto)return;
  closingPhoto=true;
  photoMotion?.cancel();
  album.classList.add("leaving");
  const fx=album.animate([{opacity:1,transform:"none"},{opacity:0,transform:"translate(var(--entry-x),var(--entry-y)) scale(.91)"}],
    {duration:185,fill:"forwards",easing:"ease-in"});
  try{await fx.finished;}catch{}
  album.close();
  fx.cancel();
  album.classList.remove("leaving");
  closingPhoto=false;
}
album.addEventListener("cancel",event=>{event.preventDefault();dismissDialog(album)});
function showPlace(i){
  if(i<0 || i>=locations.length || closingPhoto)return;
  const direction=Math.sign(i-focusStop);
  focusStop=i;
  const [asset,zh,en]=locations[i];
  // Give each selection its own image. An older download can only finish offscreen.
  const photo=new Image();
  photo.id="albumPhoto";
  photo.alt=say(zh,en);
  photo.decoding="async";
  const thumb=photoURL(asset,true);
  photo.style.backgroundImage="url("+thumb+")";
  photo.setAttribute("aria-busy","true");
  photo.onload=()=>{
    if(!photo.isConnected)return;
    photo.style.backgroundImage="";
    photo.removeAttribute("aria-busy");
    if(album.open && !navigator.connection?.saveData){
      const neighbor=locations[i+(direction||1)];
      if(neighbor){
        const prefetch=new Image();
        prefetch.fetchPriority="low";
        prefetch.src=photoURL(neighbor[0]);
      }
    }
  };
  photo.onerror=()=>{
    photo.onload=photo.onerror=null;
    photo.removeAttribute("aria-busy");
    photo.src=thumb;
  };
  photo.src=photoURL(asset);
  $("#albumPhoto").replaceWith(photo);
  $("#albumName").textContent=photo.alt;
  $("#albumIndex").textContent=twoDigits(i+1)+" / "+twoDigits(locations.length);
  const prev=$("#albumBack"),next=$("#albumNext");
  prev.disabled=i===0;
  next.disabled=i===locations.length-1;
  if(!album.open)return;
  if(prev.disabled||next.disabled)(prev.disabled?next:prev).focus({preventScroll:true});
  if(!motion.matches){
    photo.animate([{opacity:.4,transform:"translateX("+(direction*15)+"px)"},{opacity:1,transform:"none"}],{duration:215,easing:"ease-out"});
  }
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
