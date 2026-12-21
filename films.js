(() => {
  const root = document.querySelector("#films");
  if (!root) return;
  const films = [
    ["y5dathdnem", "Tchaikovsky · Piano Concerto No. 1", "Op. 23 · III. Allegro con fuoco", "Deutsche Grammophon - DG"],
    ["evz9gd7f8j", "Rachmaninov · Prelude in G Minor", "Op. 23, No. 5 · Berlin, 2018", "Deutsche Grammophon - DG"],
    ["wgb8icone3", "Kapustin · Toccatina", "Eight Concert Études, Op. 40 · Verbier Festival 2022", "medici.tv"],
    ["bc8n4vzena", "Schumann · The Smuggler", "Steinway Spirio", "Steinway & Sons"],
    ["g29b1f0dog", "Mozart–Volodos · Alla Turca", "Yuja Wang", "musiklog"],
    ["82t01mchff", "Beethoven · Piano Sonata No. 18", "The Hunt · IV. Presto con fuoco", "Deutsche Grammophon - DG"],
  ];
  function playerUrl(id) {
    return `https://fast.wistia.net/embed/iframe/${id}?autoPlay=true&playsinline=true`;
  }
  const track = root.querySelector(".reel");
  const count = root.querySelector(".film-count");
  const captions = root.querySelector(".film-captions");
  const items = films.map(([id, name, note, by]) => {
    const li = document.createElement("li");
    li.innerHTML = `<a class="frame" href="${playerUrl(id)}" target="_blank" rel="noopener" aria-label="Phát video ${name} (${by})">
      <img data-src="assets/films/${id}.jpg" width="1280" height="720" alt="" loading="lazy" decoding="async">
      <span class="play" aria-hidden="true"></span></a>`;
    track.append(li);
    const caption = document.createElement("div");
    caption.innerHTML = `<h3 class="film-title">${name}</h3><p class="film-meta">${note} · ${by}</p>`;
    caption.setAttribute("aria-hidden", "true");
    captions.append(caption);
    return li;
  });

  // Native lazy loading can fetch the reel during the initial desktop view.
  const posters = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    for (const image of track.querySelectorAll("img[data-src]")) image.src = image.dataset.src;
    posters.disconnect();
  }, { rootMargin: "650px 0px" });
  posters.observe(track);

  let current = 0;
  let near = false;
  let warmTimer, loadTimer, player, script, startPlayback;
  const connection = navigator.connection;
  const conserve = connection?.saveData || /2g/.test(connection?.effectiveType);

  function resetPlayer() {
    clearTimeout(warmTimer);
    clearTimeout(loadTimer);
    player?.remove();
    player = null;
    startPlayback = null;
    const link = items[current].firstElementChild;
    link.hidden = false;
    link.removeAttribute("aria-busy");
  }

  function prepare() {
    if (player) return;
    const li = items[current];
    const link = li.firstElementChild;
    if (!script) {
      script = document.createElement("script");
      script.src = "https://fast.wistia.com/player.js";
      script.onerror = () => {
        script = null;
        if (player) fallback();
      };
      document.head.append(script);
    }
    const video = document.createElement("wistia-player");
    player = video;
    video.setAttribute("media-id", films[current][0]);
    video.setAttribute("preload", "metadata");
    // Keep tap-to-play/pause while hiding the control strip over the performance.
    for (const control of [
      "controls-visible-on-load", "play-bar-control", "play-pause-control",
      "volume-control", "settings-control", "fullscreen-control", "audio-description-control",
    ]) video.setAttribute(control, "false");
    video.inert = true;
    function reveal() {
      if (video !== player) return;
      clearTimeout(loadTimer);
      video.inert = false;
      link.removeAttribute("aria-busy");
      link.hidden = true;
    }
    video.addEventListener("play", reveal, { once: true });
    video.addEventListener("api-ready", () => {
      if (video !== player) return;
      // Aurora renders the remaining logo bar inside the player's shadow tree.
      if (video.shadowRoot) {
        const style = document.createElement("style");
        style.textContent = ".w-bottom-bar:has(.w-wistia-logo), .w-wistia-logo { display: none !important; }";
        video.shadowRoot.append(style);
      }
      startPlayback = play;
      if (link.hasAttribute("aria-busy")) play();
    }, { once: true });
    function play() {
      clearTimeout(loadTimer);
      loadTimer = setTimeout(reveal, 3500);
      Promise.resolve(video.play()).catch(reveal);
    }
    li.append(video);
  }

  function fallback() {
    const li = items[current];
    const link = li.firstElementChild;
    const requested = link.hasAttribute("aria-busy");
    resetPlayer();
    if (!requested) return;
    player = document.createElement("iframe");
    player.src = link.href;
    player.title = films[current][1];
    player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    link.hidden = true;
    li.append(player);
  }

  function warm() {
    clearTimeout(warmTimer);
    if (near && !conserve && !player) warmTimer = setTimeout(prepare, 300);
  }
  new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    warm();
  }, { rootMargin: "350px 0px" }).observe(track);

  function mark(i) {
    if (current !== i) resetPlayer();
    items[current].classList.remove("on");
    captions.children[current].setAttribute("aria-hidden", "true");
    current = i;
    items[i].classList.add("on");
    captions.children[i].setAttribute("aria-hidden", "false");
    count.textContent = i + 1 + " / " + films.length;
    warm();
  }

  // Ignore intermediate snap points on button navigation. A swipe takes over immediately.
  let navigating = false, settleTimer;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function sync() {
    const step = items[1].offsetLeft - items[0].offsetLeft;
    if (!step) return;
    const i = Math.max(0, Math.min(items.length - 1, Math.round(track.scrollLeft / step)));
    if (i !== current) mark(i);
  }
  function settle() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      navigating = false;
      sync();
    }, 140);
  }
  function go(index) {
    const i = (index + items.length) % items.length;
    const left = items[i].offsetLeft - items[0].offsetLeft;
    navigating = true;
    mark(i);
    track.scrollTo({ left, behavior: reduced.matches || index !== i ? "instant" : "smooth" });
    settle();
  }
  track.addEventListener("scroll", () => {
    if (navigating) settle();
    else sync();
  }, { passive: true });
  for (const event of ["pointerdown", "wheel"]) {
    track.addEventListener(event, () => { navigating = false; }, { passive: true });
  }
  root.querySelector(".film-prev").onclick = () => go(current - 1);
  root.querySelector(".film-next").onclick = () => go(current + 1);
  track.addEventListener("keydown", (e) => {
    if (!e.target.closest(".frame") && e.target !== track) return;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(current + (e.key === "ArrowRight" ? 1 : -1));
  });
  track.addEventListener("click", (e) => {
    const a = e.target.closest(".frame");
    if (!a) return;
    e.preventDefault();
    const i = items.indexOf(a.parentElement);
    if (i !== current) return go(i);
    if (a.hasAttribute("aria-busy")) return;
    a.setAttribute("aria-busy", "true");
    prepare();
    if (startPlayback) startPlayback();
    else loadTimer = setTimeout(fallback, 8000);
  });
  mark(0);
})();
