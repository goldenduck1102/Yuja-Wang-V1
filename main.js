const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const bioToggle = $("#bio-toggle");
bioToggle.hidden = false;
bioToggle.addEventListener("click", () => {
  const expanded = bioToggle.getAttribute("aria-expanded") === "true";
  bioToggle.setAttribute("aria-expanded", String(!expanded));
  bioToggle.textContent = expanded ? "Xem thêm" : "Thu gọn";
});

function menu(open) {
  $("nav").classList.toggle("open", open);
  $("#menu").setAttribute("aria-expanded", open);
  const m = $("#menu").dataset;
  $("#menu").textContent = open ? m.open || "×" : m.closed || "☰";
}
$("#menu").onclick = () => menu(!$(".open"));
$("header").addEventListener("click", (e) => {
  if (e.target.closest("a")) menu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu(false);
});
function clock() {
  const day = [19, 20].find(
    (d) => Date.now() < Date.parse("2027-01-" + d + "T20:00:00+07:00"),
  );
  if (!day) {
    $(".count").hidden = true;
    return;
  }
  $("#until").textContent = "Đến 20:00 ngày " + day + ".01.2027";
  const left = Math.max(
    0,
    Math.ceil(
      (Date.parse("2027-01-" + day + "T20:00:00+07:00") - Date.now()) / 1000,
    ),
  );
  $("#clock").innerHTML = ["Ngày", "Giờ", "Phút", "Giây"]
    .map(
      (unit, i) =>
        `<div>${String(Math.floor(left / [86400, 3600, 60, 1][i]) % [1e6, 24, 60, 60][i]).padStart(2, "0")}<small>${unit}</small></div>`,
    )
    .join("");
}
clock();
setInterval(clock, 1000);
const tiers = [
  ["VVIP", 22, "FF4054", 1],
  ["Gold", 18, "FFCA21", 2],
  ["Silver", 14, "4895FF", 3],
  ["Upper", 10, "16D4AC", 5],
  ["Standard", 6, "C974FF", 6],
  ["Economy", 3, "FF8838", 7],
];
const price = (n) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    n * 1e6,
  );
$("#prices").innerHTML = tiers
  .map(
    ([name, n, color], i) =>
      `<button aria-pressed="false" style="--tier:#${color}"><i></i>${name}<small>Tầng ${i < 3 ? 1 : 2}</small><b>${price(n)}</b></button>`,
  )
  .join("");
let selected = -1,
  date = 19;
// Preview the seating zones without changing the user's selection or live region.
const tierButtons = $$("#prices button");
function paintTier(idx, preview = false) {
  tierButtons.forEach((button, i) => {
    button.classList.toggle("preview", preview && idx === i);
    button.setAttribute("aria-pressed", selected === i);
  });
  $$("#chart svg").forEach((svg) => {
    svg.querySelectorAll("[data-zone]").forEach((g) => {
      const active = idx < 0 || g.dataset.zone === "zone" + tiers[idx][3];
      g.classList.toggle("muted", !active);
      g.classList.toggle("lit", active && idx >= 0);
    });
  });
}

function highlight(idx) {
  clearInterval(previewTimer);
  selected = idx;
  paintTier(idx);
  $$(".result").forEach(
    (el) =>
      (el.textContent =
        idx < 0
          ? "Chọn hạng vé trong bảng giá để xem khu vực ghế."
          : date +
            ".01 · Tầng " +
            (idx < 3 ? 1 : 2) +
            " · " +
            tiers[idx][0] +
            " · " +
            price(tiers[idx][1])),
  );
}
function selectNight(day) {
  date = day;
  highlight(selected);
  updateTierPreview();
}
$("#book").onclick = () => {
  clearInterval(previewTimer);
  $("#sale-date").textContent = "20:00 · " + date + ".01.2027 · Nhà hát Hồ Gươm";
  $("#sale").showModal();
};
$$("[data-night]").forEach(link => {
  link.addEventListener("click", () => selectNight(19 + Number(link.dataset.night)));
});
$$("#prices button").forEach(
  (b, i) => (b.onclick = () => {
    highlight(i === selected ? -1 : i);
    if (selected === -1) updateTierPreview();
  }),
);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let previewTimer;
let previewIndex = 0;
let ticketsVisible = false;
function updateTierPreview() {
  clearInterval(previewTimer);
  if (selected !== -1 || $("#sale").open) return;
  if (!ticketsVisible || document.hidden || motion.matches) {
    paintTier(-1);
    return;
  }
  paintTier(previewIndex, true);
  previewTimer = setInterval(() => {
    previewIndex = (previewIndex + 1) % tiers.length;
    paintTier(previewIndex, true);
  }, 3000);
}
const ticketObserver = new IntersectionObserver(([entry]) => {
  ticketsVisible = entry.isIntersecting;
  updateTierPreview();
});
selectNight(date);
ticketObserver.observe($("#tickets"));
motion.addEventListener?.("change", updateTierPreview);
document.addEventListener("visibilitychange", updateTierPreview);
$("#sale").addEventListener("close", updateTierPreview);

// One octave with a tapered gold trail along each ticket button.
const rim = document.createElement("span");
rim.className = "keys";
rim.setAttribute("aria-hidden", "true");
for (let i = 0; i < 12; i++) {
  const key = document.createElement("span");
  if ([1, 3, 6, 8, 10].includes(i)) key.className = "sharp";
  key.style.setProperty("--start", i * 4 + "px");
  key.style.setProperty("--delay", i * -0.12 + "s");
  key.style.setProperty("--strength", (i + 1) / 12);
  rim.append(key);
}
// Only animate the piano keys on visible buttons.
const buttonObserver = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle("in-view", entry.isIntersecting);
});
for (const button of $$('.booking-cta')) {
  buttonObserver.observe(button);
  button.append(rim.cloneNode(true));
}

// Mark the section just below the fixed header while scrolling on phones.
const phoneNav = matchMedia("(max-width: 600px)");
const sectionLinks = $$(".section-nav a");
const sections = sectionLinks.map(link => $(link.hash));
let activeSection = -1;
function updateSectionNav() {
  if (!phoneNav.matches) return;
  const anchor = 100;
  const current = sections.findIndex(section => {
    const rect = section.getBoundingClientRect();
    return rect.top <= anchor && rect.bottom > anchor;
  });
  if (current === activeSection) return;
  sectionLinks[activeSection]?.removeAttribute("aria-current");
  sectionLinks[current]?.setAttribute("aria-current", "location");
  activeSection = current;
}
window.addEventListener("scroll", updateSectionNav, { passive: true });
window.addEventListener("resize", updateSectionNav);
window.addEventListener("pageshow", updateSectionNav);
