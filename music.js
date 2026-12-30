// The muted scenery is part of the page. The film, including silent viewing,
// owns the audio for the entire time the cinema is open.
(() => {
  const score = document.querySelector("#score");
  let button = document.querySelector("#music");
  let label = button.querySelector(".music-label");
  const cinema = document.querySelector("#cinema");
  const film = document.querySelector("#film");
  const key = "walter.music";
  let inLab = !cinema;
  let enabled = true, blocked = false, away = false, playing = false;
  let fade = 0, request = 0;
  function restore() {
    try { enabled = localStorage.getItem(key) !== "off"; } catch {}
  }
  function render() {
    const en = document.documentElement.lang === "en";
    const active = enabled && !blocked;
    label.textContent = inLab ? (en ? "Sound" : "声音") : (en ? "Music" : "音乐");
    button.dataset.state = !enabled ? "off" : blocked ? "ready" : playing ? "playing" : "idle";
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-label", en ? "Background music" : "背景音乐");
    button.title = active ? (en ? "Mute music" : "关闭音乐") : (en ? "Play music" : "播放音乐");
  }
  const allowed = () => enabled && !away && !document.hidden &&
    !cinema?.open && (!film || film.paused || film.ended);
  function stop() {
    request++;
    cancelAnimationFrame(fade);
    score.pause();
    playing = false;
    render();
  }
  async function sync() {
    if (!allowed()) return stop();
    if (!score.paused) return;
    const ticket = ++request;
    const level = inLab ? .74 : .58;
    const initial = inLab ? level * .42 : .001;
    score.volume = initial;
    try {
      await score.play();
      if (ticket !== request || !allowed()) return;
      blocked = false;
      playing = true;
      render();
      const start = performance.now();
      const ramp = now => {
        if (ticket !== request) return;
        const t = Math.max(0,Math.min(1,(now-start)/(inLab ? 180 : 800)));
        score.volume = initial + (level-initial) * t * (2-t);
        if (t < 1) fade = requestAnimationFrame(ramp);
      };
      fade = requestAnimationFrame(ramp);
    } catch {
      if (ticket !== request) return;
      playing = false;
      blocked = true;
      render();
    }
  }
  function toggle() {
    enabled = !enabled || blocked;
    blocked = false;
    try { localStorage.setItem(key,enabled ? "on" : "off"); } catch {}
    render();
    sync();
  }
  button.addEventListener("click", toggle);
  function unlock(event) {
    if (!event.isTrusted || event.target.closest?.("#music, a[data-time], a[href]:not([href^='#'])")) return;
    if (score.paused && allowed()) sync();
  }
  // A browser can decline play until a real interaction on this document.
  document.addEventListener("click", unlock);
  {
    // Retry inside the first trusted gesture if autoplay was denied on entry.
    document.addEventListener("touchend", unlock, {passive:true});
    document.addEventListener("pointerdown", e=>{ if (e.pointerType==="mouse") unlock(e); });
  }
  document.addEventListener("keydown", event => {
    if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) unlock(event);
  });
  if (cinema) {
    // Warm only the lab score. The game download still starts only on entering a room.
    const lab = document.querySelector(".lab-tab");
    let warmed=false;
    function warmLab() {
      if (warmed || !enabled || navigator.connection?.saveData) return;
      warmed=true;
      const hint=document.createElement("link");
      hint.rel="prefetch";
      hint.href="assets/fool-loop.mp3?v=12";
      hint.as="audio";
      document.head.append(hint);
    }
    for(const event of ["pointerenter","focus","touchstart"]) lab.addEventListener(event, warmLab, {passive:true});
    window.addEventListener("load",warmLab,{once:true});
    // iOS associates permission with the media element and the original gesture.
    // Switch tracks on that gesture, then load the same lab page as a direct visit.
    const musicURL = new URL("assets/fool-loop.mp3?v=12",document.baseURI);
    lab.addEventListener("click",async event=>{
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (inLab) return;
      inLab=true;
      const url=new URL(lab.href);
      stop();
      score.src=musicURL.href;
      sync();
      lab.setAttribute("aria-busy","true");
      try {
        const response=await fetch(url);
        if(!response.ok) throw Error("Lab unavailable");
        const html=await response.text();
        const template=document.createElement("template");
        template.innerHTML=html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)[1];
        const content=template.content;
        content.querySelector("#score").remove();
        const sheet=document.createElement("link");
        sheet.rel="stylesheet";
        sheet.href=new URL("lab.css?v=15",url);
        sheet.media="not all";
        await new Promise((resolve,reject)=>{
          sheet.onload=resolve;
          sheet.onerror=reject;
          document.head.append(sheet);
        });
        const icon=document.querySelector('link[rel="icon"]');
        if (icon) icon.href=icon.href;
        history.pushState({lab:true},"",url);
        window.addEventListener("popstate",()=>location.reload(),{once:true});
        document.querySelector("#intro").pause();
        document.querySelector('link[href^="styles.css"]').disabled=true;
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content","#0b1014");
        sheet.media="all";
        for(const node of [...document.body.children]) if(node!==score) node.remove();
        document.body.append(content);
        button=document.querySelector("#music");
        label=button.querySelector(".music-label");
        button.hidden=false;
        button.addEventListener("click",toggle);
        render();
        const script=document.createElement("script");
        script.src=new URL("lab.js?v=15",url);
        script.onerror=()=>location.reload();
        document.head.append(script);
        window.scrollTo(0,0);
        document.querySelector("#lab-heading").setAttribute("tabindex","-1");
        document.querySelector("#lab-heading").focus({preventScroll:true});
      } catch { location.assign(url); }
    });
    new MutationObserver(sync).observe(cinema,{attributes:true,attributeFilter:["open"]});
    film.addEventListener("play",stop);
    cinema.addEventListener("close",sync);
  }
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("pagehide",() => { away = true; stop(); });
  window.addEventListener("pageshow",() => { away = false; restore(); render(); sync(); });
  window.addEventListener("storage",event => {
    if (event.key !== key) return;
    restore();
    render();
    sync();
  });
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  restore();
  button.hidden = false;
  render();
  sync();
})();
