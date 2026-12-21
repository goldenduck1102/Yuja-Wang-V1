// Shared by v3 and v4: section entrances and the header ground.
(() => {
  const head = document.querySelector("header");
  const hero = document.querySelector(".hero");
  const onScroll = () =>
    head.classList.toggle(
      "solid",
      scrollY > (hero ? hero.offsetHeight - 80 : 40),
    );
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const light = hero?.querySelector(".hero-light");
  if (light) {
    new IntersectionObserver(([entry]) => {
      light.classList.toggle("visible", entry.isIntersecting);
    }).observe(light.parentElement);
  }
  const groups = document.querySelectorAll("main > section:not(.hero), main > figure, footer");
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.querySelectorAll(".rv").forEach((el) => el.classList.add("in"));
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  for (const g of groups) {
    const parts = g.querySelectorAll(
      ":scope h2, :scope > p, :scope > div > p, .show-text p, .count, .bio, .facts p, .records li, .booking > *, .rows > *, figure, .story > *, details, .close, .giant, .ticket, .tier-row",
    );
    let i = 0;
    for (const el of parts) {
      if (el.closest(".rv")) continue;
      el.classList.add("rv");
      el.style.setProperty("--i", i++ % 8);
    }
    io.observe(g);
  }
})();
