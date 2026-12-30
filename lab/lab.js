"use strict";
const address=new URL(location.href);
const button=document.querySelector(".language");
const labels=document.querySelectorAll("[data-en]");
for(const el of labels) el.dataset.zh=el.textContent;

function show(lang){
  const english=lang==="en";
  document.documentElement.lang=english?"en":"zh-Hans";
  document.title=(english?"Black Room":"黑屋")+" · Walter";
  button.textContent=english?"中文":"EN";
  button.setAttribute("aria-label",english?"切换至中文":"Switch to English");
  document.querySelector("#back").href="../?lang="+lang+"&v=8";
  for(const el of labels) el.textContent=el.dataset[lang];
  for(const link of document.querySelectorAll("[data-room]")){
    link.href="../black-room/?lang="+lang+"&target="+link.dataset.room+"&v=8";
  }
}
button.addEventListener("click",()=>{
  const lang=document.documentElement.lang==="en"?"zh":"en";
  address.searchParams.set("lang",lang);
  history.replaceState(null,"",address);
  show(lang);
});
show(address.searchParams.get("lang")==="en"?"en":"zh");
