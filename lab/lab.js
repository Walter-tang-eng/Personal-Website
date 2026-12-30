(() => {
"use strict";
const address=new URL(location.href);
const button=document.querySelector(".language");
const labels=document.querySelectorAll("[data-en]");
for(const el of labels) el.dataset.zh=el.textContent;

const tips=[
  ["每失去一条肢体，愚者的脚步就会慢一截。","Each severed limb slows the Fool down."],
  ["瞄准步行愚者的同一条手臂，连续命中就能打断它。","Keep hitting the same arm to sever it from the walking Fool."],
  ["手电照得见愚者，也让它更早发现你。","The flashlight lets you see the Fool, but it can spot you from farther away."],
  ["愚者贴近时换上霰弹枪。距离越近，越多弹丸能同时命中。","Switch to the shotgun up close. More pellets hit when the target fills the spread."],
  ["铁柜能挡住爬行愚者的视线。绕过柜角，别急着探头。","Break the crawler’s line of sight behind a cabinet. Wait before peeking out."],
  ["瞄准爬行愚者的后腿，给自己多争取几秒。","Aim for the crawler’s hind legs to buy yourself time."],
  ["喘息越来越急？留点体力，它就在附近。","Hearing your breath quicken? Save some stamina. It’s close."],
  ["体力用尽就得慢下来。松开冲刺，等绿条回升再跑。","Out of stamina? Release sprint and let the green bar refill before running again."],
  ["重置房间会保留手电的开关状态。","Resetting the room keeps your flashlight setting."]
];
const oracle=document.getElementById("oracle");
const tip=document.getElementById("tip");
let page=0;
function reveal(english,animate=false){
  const number=n=>String(n).padStart(2,"0");
  document.getElementById("folio").textContent=number(page+1)+" / "+number(tips.length);
  tip.textContent=tips[page][Number(english)];
  oracle.setAttribute("aria-label",english?"Next survival tip":"下一条生存提示");
  if(!animate||!tip.animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  tip.getAnimations().forEach(fx=>fx.cancel());
  tip.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:340,easing:"ease-out"});
  oracle.querySelector("b").animate([{transform:"rotate(0)"},{transform:"rotate(180deg)"}],{duration:450,easing:"ease-out"});
}
oracle.addEventListener("click",()=>{
  page=(page+1)%tips.length;
  reveal(document.documentElement.lang==="en",true);
});
function show(lang){
  const english=lang==="en";
  document.documentElement.lang=english?"en":"zh-Hans";
  document.title=(english?"Black Room":"黑屋")+" · Walter";
  button.textContent=english?"中文":"EN";
  button.setAttribute("aria-label",english?"切换至中文":"Switch to English");
  document.querySelector("#back").href="../?lang="+lang+"&v=15";
  for(const el of labels) el.textContent=el.dataset[lang];
  reveal(english);
  for(const link of document.querySelectorAll("[data-room]")){
    link.href="../black-room/?lang="+lang+"&target="+link.dataset.room+"&v=15";
  }
}
button.addEventListener("click",()=>{
  const lang=document.documentElement.lang==="en"?"zh":"en";
  address.searchParams.set("lang",lang);
  history.replaceState(history.state,"",address);
  show(lang);
});
show(address.searchParams.get("lang")==="en"?"en":"zh");
})();
