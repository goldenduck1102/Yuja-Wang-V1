(() => {
  const root = document.querySelector("#films");
  if (!root) return;
  const films = [
    ["-14asxhTjWo", "Tchaikovsky · Piano Concerto No. 1", "Op. 23 · III. Allegro con fuoco", "Deutsche Grammophon - DG"],
    ["GhBXx-2PadM", "Rachmaninov · Prelude in G Minor", "Op. 23, No. 5 · Berlin, 2018", "Deutsche Grammophon - DG"],
    ["F3mVb6P8SGw", "Kapustin · Toccatina", "Eight Concert Études, Op. 40 · Verbier Festival 2022", "medici.tv"],
    ["tMxmNm2xnTk", "Schumann · The Smuggler", "Steinway Spirio", "Steinway & Sons"],
    ["Z7izUG6QStA", "Mozart–Volodos · Alla Turca", "Yuja Wang", "musiklog"],
    ["32OHSsk-BfE", "Beethoven · Piano Sonata No. 18", "The Hunt · IV. Presto con fuoco", "Deutsche Grammophon - DG"],
  ];
  const track = root.querySelector(".reel");
  const title = root.querySelector(".film-title");
  const meta = root.querySelector(".film-meta");
  const count = root.querySelector(".film-count");
  track.innerHTML = films
    .map(
      ([id, name, , by], i) =>
        `<li><a class="frame" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" data-id="${id}" aria-label="Phát video ${name} (${by})">` +
        `<img src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" width="1280" height="720" alt="" loading="${i < 2 ? "eager" : "lazy"}">` +
        `<span class="play" aria-hidden="true"></span></a></li>`,
    )
    .join("");
  track.querySelectorAll("img").forEach((img) => {
    img.addEventListener("error", () => {
      img.src = img.src.replace("maxresdefault", "hqdefault");
    }, { once: true });
  });
  const items = [...track.children];
  let current = 0;
  function mark(i) {
    current = i;
    items.forEach((li, j) => li.classList.toggle("on", j === i));
    const [, name, note, by] = films[i];
    title.textContent = name;
    meta.textContent = note + " · " + by;
    count.textContent = i + 1 + " / " + films.length;
  }
  function go(i) {
    i = (i + films.length) % films.length;
    const li = items[i];
    track.scrollTo({
      left: li.offsetLeft - (track.clientWidth - li.offsetWidth) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    mark(i);
  }
  // Which frame sits in the middle of the reel.
  let tick;
  track.addEventListener(
    "scroll",
    () => {
      cancelAnimationFrame(tick);
      tick = requestAnimationFrame(() => {
        const mid = track.scrollLeft + track.clientWidth / 2;
        let best = 0;
        items.forEach((li, j) => {
          if (Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid) < Math.abs(items[best].offsetLeft + items[best].offsetWidth / 2 - mid)) best = j;
        });
        if (best !== current) mark(best);
      });
    },
    { passive: true },
  );
  root.querySelector(".film-prev").onclick = () => go(current - 1);
  root.querySelector(".film-next").onclick = () => go(current + 1);
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") go(current + 1);
    if (e.key === "ArrowLeft") go(current - 1);
  });
  track.addEventListener("click", (e) => {
    const a = e.target.closest(".frame");
    if (!a) return;
    const i = items.indexOf(a.parentElement);
    e.preventDefault();
    if (i !== current) return go(i);
    // Stop any other playing film, then play this one in place.
    track.querySelectorAll("iframe").forEach((f) => f.remove());
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.id}?autoplay=1&rel=0&playsinline=1`;
    f.title = films[i][1];
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    a.parentElement.append(f);
  });
  mark(0);
})();
