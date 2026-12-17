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
  if ($("#gallery").open && ["ArrowRight", "ArrowLeft"].includes(e.key))
    slide(e.key === "ArrowRight" ? 1 : -1);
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
function paintTier(idx, seat = "", preview = false) {
  tierButtons.forEach((button, i) => {
    button.classList.toggle("preview", preview && idx === i);
    button.setAttribute("aria-pressed", selected === i);
  });
  $$("#chart svg").forEach((svg) => {
    svg.querySelectorAll("[data-zone]").forEach((g) => {
      const active = idx < 0 || g.dataset.zone === "zone" + tiers[idx][3];
      g.classList.toggle("muted", !active);
      g.classList.toggle("lit", active && idx >= 0);
      g.classList.toggle("picked", active && g.dataset.id === seat);
    });
  });
}

function highlight(idx, seat = "") {
  selected = idx;
  paintTier(idx, seat);
  $$(".result").forEach(
    (el) =>
      (el.textContent =
        idx < 0
          ? "Chọn một vị trí để tra hạng vé"
          : date +
            ".01 · Tầng " +
            (idx < 3 ? 1 : 2) +
            (seat ? " · " + seat : "") +
            " · " +
            tiers[idx][0] +
            " · " +
            price(tiers[idx][1])),
  );
}
function selectNight(day) {
  date = day;
  $("#chosen").textContent = "20:00 · " + date + ".01.2027 · Nhà hát Hồ Gươm";
  highlight(selected);
}
selectNight(date);
$("#book").onclick = () => {
  $("#sale-date").textContent = $("#chosen").textContent;
  $("#sale").showModal();
};
$$("[data-night]").forEach(link => {
  link.addEventListener("click", () => selectNight(19 + Number(link.dataset.night)));
});
$$("#prices button").forEach(
  (b, i) => (b.onclick = () => highlight(i === selected ? -1 : i)),
);
function startTierPreview() {
  const tickets = $("#tickets");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches || selected !== -1) return;

  let visible = false;
  let timer;
  let index = 0;
  function update() {
    clearInterval(timer);
    if (!visible || document.hidden) {
      paintTier(selected);
      return;
    }
    paintTier(index, "", true);
    timer = setInterval(() => {
      index = (index + 1) % tiers.length;
      paintTier(index, "", true);
    }, 3000);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.25;
    update();
  }, { threshold: 0.25 });
  const controller = new AbortController();
  const options = { signal: controller.signal, capture: true };
  function stop() {
    controller.abort();
    observer.disconnect();
    clearInterval(timer);
    paintTier(selected);
  }
  tickets.addEventListener("click", stop, options);
  tickets.addEventListener("focusin", stop, options);
  motion.addEventListener("change", stop, options);
  document.addEventListener("visibilitychange", update, options);
  observer.observe(tickets);
}

fetch("assets/plan.svg")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.text();
  })
  .then((markup) => {
    const host = $("#chart");
    host.innerHTML = markup;
    const svg = host.querySelector("svg");
    svg.querySelectorAll(':scope > rect[y="-85"], :scope > text[y="-18.66"]').forEach(el => el.remove());
    svg.insertAdjacentHTML("afterbegin", `<defs>
      <linearGradient id="stageGold"><stop stop-color="#a87938"/><stop offset=".5" stop-color="#f3d691"/><stop offset="1" stop-color="#a87938"/></linearGradient>
      </defs><path fill="url(#stageGold)" d="M350 -80H942V-14Q646 53 350 -14Z"/>
      <path fill="none" stroke="#d6af63" stroke-width="2" d="M350 -1Q646 69 942 -1"/>
      <text x="646" y="-22" text-anchor="middle" font-size="32" font-weight="600" fill="#17130a">SÂN KHẤU</text>`);
    host.querySelectorAll("[data-zone]").forEach(g => {
      const tier = tiers.find(t => "zone" + t[3] === g.dataset.zone);
      if (tier) g.querySelector("rect").setAttribute("fill", "#" + tier[2]);
    });
    host.onclick = (e) => {
      const g = e.target.closest("[data-zone]");
      if (g)
        highlight(
          tiers.findIndex((t) => "zone" + t[3] === g.dataset.zone),
          g.dataset.id,
        );
    };
    highlight(selected);
    startTierPreview();
  })
  .catch(() => {
    $("#chart").innerHTML = '<a href="assets/map.svg">Mở sơ đồ gốc ↗</a>';
  });
const concerts = [
  [
    "Vienna",
    "26.04.2022",
    "Wiener Konzerthaus",
    "Từ Málaga của Albéniz, Yuja Wang chuyển thẳng sang Sonata số 3 của Scriabin. Những khúc dạo đầu mang âm hưởng jazz của Kapustin lại dẫn người nghe trở về Tây Ban Nha. Deutsche Grammophon phát hành bản thu đêm này vào năm 2024.",
    "BFMI · Deutsche Grammophon",
    "https://www.deutschegrammophon.com/en/artists/yujawang/news/yuja-wang-veroeffentlicht-the-vienna-recital-272516",
    ["05", "03", "07"],
  ],
  [
    "Salzburg",
    "05.08.2022",
    "Salzburger Festspiele",
    "Chỉ hai ngày trước buổi diễn, liên hoan thông báo Yuja Wang sẽ thay Evgeny Kissin. Lời mời bất ngờ ấy đã mang đến đêm độc tấu đầu tiên của cô tại Liên hoan Salzburg.",
    "Marco Borrelli",
    "https://www.salzburgerfestspiele.at/en/p/recital-wang-2022",
    ["13", "09", "18", "20"],
  ],
  [
    "Lucerne",
    "11.09.2021",
    "Lucerne Festival",
    "Trong vai trò Artiste Étoile của liên hoan, Yuja Wang khép lại chuỗi biểu diễn của mình bằng Concerto cho piano số 1 của Liszt, cùng Dàn nhạc Lễ hội Budapest dưới sự chỉ huy của Iván Fischer.",
    "Manuela Jans · Lucerne Festival",
    "https://yujawang.com/2021-lucerne-festival-performances/",
    ["27", "26", "29"],
  ],
  [
    "New York",
    "28.02.2020",
    "Carnegie Hall",
    "Trong tờ chương trình, Yuja Wang nhắn với khán giả rằng cô có thể đổi thứ tự tác phẩm theo cảm xúc trên sân khấu. Kho lưu trữ của Carnegie Hall còn ghi lại cả bản Intermezzo của Brahms được in trong chương trình nhưng cô đã không chơi tối ấy.",
    "Chris Lee",
    "https://data.carnegiehall.org/events/62211/about",
    ["59", "61", "65"],
  ],
  [
    "Dubrovnik",
    "06.08.2019",
    "Dubrovnik Summer Festival",
    "Giữa những vòm đá ở Dubrovnik, Yuja Wang ngồi bên đàn cùng nghệ sĩ clarinet Andreas Ottensamer. Mở đầu là Grand Duo concertant, Op. 48 của Weber. Sau đó là những trang nhạc của Brahms, Schubert và Mendelssohn.",
    "Dubrovnik Summer Festival",
    "https://www.dubrovnik-festival.hr/en/event/yuja-wang-piano-andreas-ottensamer-clarinet/290",
    ["71", "68", "73"],
  ],
];
concerts.sort((a, b) =>
  b[1]
    .split(".")
    .reverse()
    .join("")
    .localeCompare(a[1].split(".").reverse().join("")),
);
let city = 0,
  pic = 0;
$("#cities").innerHTML = concerts
  .map((c) => "<button>" + c[0] + "</button>")
  .join("");
function show() {
  const [name, when, where, story, , , pictures] = concerts[city];
  $$("#cities button").forEach((el, i) =>
    el.setAttribute("aria-pressed", i === city),
  );
  $("#when").textContent = when + " · " + name;
  $("#where").textContent = where;
  $("#story").textContent = story;
  const strip = $("#thumbs");
  if (strip.dataset.city !== name) {
    strip.dataset.city = name;
    strip.innerHTML = pictures
      .map(
        (id, i) =>
          `<button aria-label="Ảnh ${i + 1} tại ${name}"><img width="130" height="82" src="assets/${id}.jpg" alt=""></button>`,
      )
      .join("");
    $$("#thumbs button").forEach(
      (b, i) =>
        (b.onclick = () => {
          pic = i;
          show();
        }),
    );
  }
  $$("#thumbs button").forEach((b, i) =>
    b.setAttribute("aria-pressed", i === pic),
  );
  $("#index").textContent = pic + 1 + " / " + pictures.length;
  for (const img of [$("#memory"), $("#light")]) {
    img.src = "assets/" + pictures[pic] + ".jpg";
    img.alt = "Yuja Wang · " + where + " · " + when + " · " + (pic + 1);
  }
  $("#photoTitle").textContent =
    name + " · " + (pic + 1) + " / " + pictures.length;
}
function slide(step) {
  const total = concerts[city][6].length;
  pic = (pic + step + total) % total;
  show();
}
$$("#cities button").forEach(
  (el, i) =>
    (el.onclick = () => {
      if (el.parentElement.scrollWidth > el.parentElement.clientWidth) {
        el.scrollIntoView({ block: "nearest", inline: "center" });
      }
      city = i;
      pic = 0;
      show();
    }),
);
$$(".prev,.next").forEach(
  (b) => (b.onclick = () => slide(b.matches(".prev") ? -1 : 1)),
);
$("#large").onclick = () => $("#gallery").showModal();
show();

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
for (const button of $$('.btn[href="#tickets"], #book')) {
  button.append(rim.cloneNode(true));
}

// Reveal the offer once the artist section reaches the middle of the viewport.
(() => {
  const banner = $(".earlybird");
  const artist = $("#artist");
  let previous = Math.max(0, scrollY);
  let idle;
  function update() {
    const y = Math.max(0, scrollY);
    const down = y > previous;
    previous = y;
    clearTimeout(idle);
    const eligible = y > 0 && artist.getBoundingClientRect().top <= innerHeight / 2;
    banner.inert = !eligible || down;
    if (eligible && down) {
      idle = setTimeout(() => { banner.inert = false; }, 500);
    }
  }
  function dismiss() {
    clearTimeout(idle);
    removeEventListener("scroll", update);
    removeEventListener("resize", update);
    removeEventListener("pageshow", update);
    banner.inert = true;
  }
  banner.querySelector("button").addEventListener("click", dismiss);
  banner.querySelector("a").addEventListener("click", dismiss);
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  addEventListener("pageshow", update);
  update();
})();
