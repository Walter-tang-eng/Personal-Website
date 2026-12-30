// The muted scenery is part of the page. The film, including silent viewing,
// owns the audio for the entire time the cinema is open.
(() => {
  const score = document.querySelector("#score");
  const button = document.querySelector("#music");
  const label = button.querySelector(".music-label");
  const cinema = document.querySelector("#cinema");
  const film = document.querySelector("#film");
  const key = "walter.music";
  const level = cinema ? .58 : .74;
  let enabled = true, blocked = false, away = false, playing = false;
  let fade = 0, request = 0;
  function restore() {
    try { enabled = localStorage.getItem(key) !== "off"; } catch {}
  }
  function render() {
    const en = document.documentElement.lang === "en";
    const active = enabled && !blocked;
    const needsTap = !cinema && blocked && enabled;
    label.textContent = needsTap ? (en ? "Tap for sound" : "点按开声") : (en ? "Music" : "音乐");
    button.dataset.state = !enabled ? "off" : blocked ? "ready" : playing ? "playing" : "idle";
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-label", needsTap ? label.textContent : en ? "Background music" : "背景音乐");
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
    const initial = cinema ? .001 : level * .42;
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
        const t = Math.max(0,Math.min(1,(now-start)/(cinema ? 800 : 180)));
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
  button.addEventListener("click", () => {
    enabled = !enabled || blocked;
    blocked = false;
    try { localStorage.setItem(key,enabled ? "on" : "off"); } catch {}
    render();
    sync();
  });
  function unlock(event) {
    if (!event.isTrusted || event.target.closest?.("#music, a[data-time], a[href]:not([href^='#'])")) return;
    if (score.paused && allowed()) sync();
  }
  // A browser can decline play until a real interaction on this document.
  document.addEventListener("click", unlock);
  if (!cinema) {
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
