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
    label.textContent = en ? "Music" : "音乐";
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
    score.volume = .001;
    try {
      await score.play();
      if (ticket !== request || !allowed()) return;
      blocked = false;
      playing = true;
      render();
      const start = performance.now();
      const ramp = now => {
        if (ticket !== request) return;
        const t = Math.max(0,Math.min(1,(now-start)/800));
        score.volume = level * t * (2-t);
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
  document.addEventListener("keydown", event => {
    if (!event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) unlock(event);
  });
  if (cinema) {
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
