/* =========================================================
   NEXORA — app logic
   ========================================================= */

/* ⚙️ CONFIGURACIÓN — reemplaza con tus datos reales */
const CONFIG = {
  whatsapp: "",                    // ej. "353871234567" (solo dígitos, con código de país). Vacío = el usuario elige el contacto.
  email: "info@nexorapharma.com"   // ← cambia por el email real
};

/* ---------- Product data ---------- */
const DOSES = [5, 10, 20, 30, 60, 80];
const LINES = {
  retatrutide: {
    name: "Retatrutide",
    cls: "reta",
    // dose -> [combo, box, vial] image numbers
    imgs: { 5: [3, 1, 2], 10: [6, 4, 5], 20: [9, 7, 8], 30: [12, 10, 11], 60: [15, 13, 14], 80: [18, 16, 17] },
    specs: { cas: "2381089-83-2", formula: "C₂₂₁H₃₄₂N₄₆O₆₈", mw: "≈ 4731 g/mol" }
  },
  tirzepatide: {
    name: "Tirzepatide",
    cls: "tirz",
    imgs: { 5: [21, 19, 20], 10: [24, 22, 23], 20: [27, 25, 26], 30: [30, 28, 29], 60: [36, 34, 35], 80: [33, 31, 32] },
    specs: { cas: "2023788-19-2", formula: "C₂₂₅H₃₄₈N₄₈O₆₈", mw: "≈ 4813 g/mol" }
  }
};
const BEST = [["tirzepatide", 10], ["retatrutide", 10], ["tirzepatide", 30], ["retatrutide", 20], ["tirzepatide", 60], ["retatrutide", 30]];

const PRODUCTS = [];
Object.keys(LINES).forEach(line => DOSES.forEach(dose => PRODUCTS.push({ line, dose, id: `${line}-${dose}` })));

const img = n => `assets/img/${n}.webp`;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- i18n ---------- */
let lang = localStorage.getItem("nx-lang") || ((navigator.language || "es").toLowerCase().startsWith("es") ? "es" : "en");
const t = k => (I18N[lang] && I18N[lang][k]) ?? I18N.es[k] ?? k;

function applyLang() {
  document.documentElement.lang = lang;
  $$("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$("[data-lang]").forEach(b => b.classList.toggle("is-active", b.dataset.lang === lang));
  document.title = lang === "es"
    ? "Nexora Pharmaceuticals · Péptidos de investigación · Made in Ireland"
    : "Nexora Pharmaceuticals · Research peptides · Made in Ireland";
  renderBest(); renderCatalog(); renderFaq(); renderQuote(); updateLinks(); calc();
  if (current) openProduct(current.line, current.dose, true);
}
$$("[data-lang]").forEach(b => b.addEventListener("click", () => {
  lang = b.dataset.lang; localStorage.setItem("nx-lang", lang); applyLang();
}));

/* ---------- Links ---------- */
const waUrl = text => CONFIG.whatsapp
  ? `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`
  : `https://wa.me/?text=${encodeURIComponent(text)}`;
function updateLinks() {
  $$(".wa-link").forEach(a => { a.href = waUrl(t(a.dataset.wa === "dist" ? "wa.dist" : "wa.general")); });
  $$(".mail-link").forEach(a => { a.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(t("mail.subject"))}`; });
}

/* ---------- Cards ---------- */
function cardHTML(p, i, opts = {}) {
  const L = LINES[p.line];
  const num = String(i + 1).padStart(2, "0");
  return `
  <article class="pcard pcard--${L.cls}" data-open="${p.id}" tabindex="0" role="button" aria-label="${L.name} ${p.dose} mg">
    <div class="pcard__media">
      <div class="pcard__top">
        ${opts.best ? `<span class="chip-glass chip-glass--hot">★ ${t("tag.best")}</span>` : `<span class="pcard__num">${num}</span>`}
        <span class="chip-glass"><span class="dot-s"></span>${t("tag.stock")}</span>
      </div>
      <img src="${img(L.imgs[p.dose][0])}" alt="Nexora ${L.name} ${p.dose} mg" loading="lazy">
    </div>
    <div class="pcard__body">
      <div class="pcard__row"><span class="pcard__line">${L.name}</span><span class="pcard__purity">≥ 99% HPLC</span></div>
      <span class="pcard__name">${L.name} ${p.dose} mg</span>
      <span class="pcard__meta">${t("card.vial")}</span>
      <div class="pcard__foot">
        <span class="pcard__cta">${t("card.view")}</span>
        <button type="button" class="pcard__plus" data-add="${p.id}" aria-label="${t("ps.add")}">+</button>
      </div>
    </div>
  </article>`;
}

function renderBest() {
  $("#bestRow").innerHTML = BEST.map(([line, dose], i) => cardHTML({ line, dose, id: `${line}-${dose}` }, i, { best: true, noNum: true })).join("");
}

let filter = "all";
function renderCatalog() {
  const list = PRODUCTS.filter(p => filter === "all" || p.line === filter);
  $("#catalog").innerHTML = list.map((p, i) => cardHTML(p, PRODUCTS.indexOf(p))).join("");
  $$("#catalog .pcard").forEach((c, i) => c.style.animationDelay = `${i * 40}ms`);
  $$(".filter [data-filter]").forEach(b => b.classList.toggle("is-active", b.dataset.filter === filter));
}
$$(".filter [data-filter]").forEach(b => b.addEventListener("click", () => { filter = b.dataset.filter; renderCatalog(); }));
$$("[data-filter-go]").forEach(b => b.addEventListener("click", () => {
  filter = b.dataset.filterGo; renderCatalog(); closeMenu();
  $("#productos").scrollIntoView({ behavior: "smooth" });
}));

/* card clicks (delegated) */
document.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  if (add) { e.stopPropagation(); const [line, dose] = add.dataset.add.split("-"); addToQuote(line, +dose, 1); return; }
  const card = e.target.closest("[data-open]");
  if (card) { const [line, dose] = card.dataset.open.split("-"); openProduct(line, +dose); }
});
document.addEventListener("keydown", e => {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-open]")) {
    e.preventDefault(); const [line, dose] = e.target.dataset.open.split("-"); openProduct(line, +dose);
  }
  if (e.key === "Escape") { closeProduct(); closeQuote(); closeMenu(); }
});

/* ---------- Sheets helpers ---------- */
function openSheet(sheet, backdrop) {
  sheet.classList.add("is-open"); sheet.setAttribute("aria-hidden", "false");
  backdrop.classList.add("is-open"); document.body.classList.add("no-scroll");
}
function closeSheet(sheet, backdrop) {
  sheet.classList.remove("is-open"); sheet.setAttribute("aria-hidden", "true");
  backdrop.classList.remove("is-open");
  if (!$(".is-open.menu-sheet, .is-open.product-sheet, .is-open.quote-sheet")) document.body.classList.remove("no-scroll");
}

/* Menu */
const menu = $(".menu-sheet"), menuBd = $("[data-close-menu].sheet-backdrop");
const openMenu = () => { openSheet(menu, menuBd); $(".menu-toggle").setAttribute("aria-expanded", "true"); };
const closeMenu = () => { closeSheet(menu, menuBd); $(".menu-toggle").setAttribute("aria-expanded", "false"); };
$(".menu-toggle").addEventListener("click", openMenu);
$$("[data-close-menu]").forEach(b => b.addEventListener("click", closeMenu));
$$(".menu-list a").forEach(a => a.addEventListener("click", closeMenu));

/* ---------- Product sheet ---------- */
const ps = $(".product-sheet"), psBd = $("[data-close-product].sheet-backdrop");
let current = null, currentImg = 0;

function openProduct(line, dose, keepOpen = false) {
  const L = LINES[line]; if (!L) return;
  if (!keepOpen || !current || current.line !== line || current.dose !== dose) currentImg = 0;
  current = { line, dose };
  const imgs = L.imgs[dose];
  $("#psLine").textContent = L.name;
  $("#psLine").style.color = line === "retatrutide" ? "var(--teal-deep)" : "var(--blue)";
  $("#psName").textContent = `${L.name} ${dose} mg`;
  $(".ps").className = `ps ps--${L.cls}`;
  const pimg = $("#psImg");
  if (pimg.getAttribute("src") !== img(imgs[currentImg])) {
    pimg.src = img(imgs[currentImg]); pimg.style.animation = "none"; void pimg.offsetWidth; pimg.style.animation = "";
  }
  $("#psImg").alt = `Nexora ${L.name} ${dose} mg`;
  const labels = [t("ps.img.combo"), t("ps.img.box"), t("ps.img.vial")];
  $("#psThumbs").innerHTML = imgs.map((n, i) =>
    `<button type="button" class="${i === currentImg ? "is-active" : ""}" data-thumb="${i}" aria-label="${labels[i]}"><img src="${img(n)}" alt=""></button>`).join("");
  $("#psDoses").innerHTML = DOSES.map(d =>
    `<button type="button" data-dose="${d}" class="${d === dose ? "is-active" : ""}">${d} mg</button>`).join("");
  $("#psDesc").textContent = t(`desc.${line}`);
  const rows = [
    ["spec.content", `${dose} mg`],
    ["spec.purity", "≥ 99% (HPLC)"],
    ["spec.form", t("val.form")],
    ["spec.cas", L.specs.cas],
    ["spec.formula", L.specs.formula],
    ["spec.mw", L.specs.mw],
    ["spec.seq", t("val.aa")],
    ["spec.storage", t("val.storage")],
    ["spec.origin", t("val.origin")]
  ];
  $("#psSpecs").innerHTML = rows.map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join("");
  $("#psWa").href = waUrl(`${t("wa.product")} ${L.name} ${dose} mg (x${$("#psQty").value}).`);
  if (!keepOpen) { $("#psQty").value = 1; ps.scrollTop = 0; openSheet(ps, psBd); requestAnimationFrame(() => { ps.scrollTop = 0; }); setTimeout(() => { ps.scrollTop = 0; }, 60); }
}
function closeProduct() { if (!ps.classList.contains("is-open")) return; closeSheet(ps, psBd); current = null; }
$$("[data-close-product]").forEach(b => b.addEventListener("click", closeProduct));
$("#psThumbs").addEventListener("click", e => {
  const b = e.target.closest("[data-thumb]"); if (!b) return;
  currentImg = +b.dataset.thumb; openProduct(current.line, current.dose, true);
});
$("#psDoses").addEventListener("click", e => {
  const b = e.target.closest("[data-dose]"); if (!b) return;
  openProduct(current.line, +b.dataset.dose, true);
});
$$("[data-qty]").forEach(b => b.addEventListener("click", () => {
  const q = $("#psQty"); q.value = Math.max(1, (+q.value || 1) + +b.dataset.qty);
  if (current) openProduct(current.line, current.dose, true);
}));
$("#psQty").addEventListener("input", () => current && openProduct(current.line, current.dose, true));
$("#psAdd").addEventListener("click", () => {
  if (!current) return;
  addToQuote(current.line, current.dose, Math.max(1, +$("#psQty").value || 1));
  closeProduct();
});

/* Swipe-down to close bottom sheets (mobile) */
function swipeToClose(sheet, close) {
  let y0 = null, dy = 0;
  sheet.addEventListener("touchstart", e => { if (sheet.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
  sheet.addEventListener("touchmove", e => {
    if (y0 === null) return; dy = e.touches[0].clientY - y0;
    if (dy > 0 && window.innerWidth <= 900) { sheet.style.transition = "none"; sheet.style.transform = `translateY(${dy}px)`; }
  }, { passive: true });
  sheet.addEventListener("touchend", () => {
    if (y0 === null) return; sheet.style.transition = ""; sheet.style.transform = "";
    if (dy > 110) close(); y0 = null;
  });
}
swipeToClose(ps, closeProduct);
swipeToClose(menu, closeMenu);

/* ---------- Quote (cart) ---------- */
const qs = $(".quote-sheet"), qsBd = $("[data-close-quote].sheet-backdrop");
let quote = JSON.parse(localStorage.getItem("nx-quote") || "{}");
const saveQuote = () => localStorage.setItem("nx-quote", JSON.stringify(quote));

function addToQuote(line, dose, qty) {
  const id = `${line}-${dose}`;
  quote[id] = (quote[id] || 0) + qty; saveQuote(); renderQuote();
  toast(`✓ ${t("quote.added")} · ${LINES[line].name} ${dose} mg`);
}
function renderQuote() {
  const ids = Object.keys(quote).filter(id => quote[id] > 0);
  const total = ids.reduce((s, id) => s + quote[id], 0);
  $$("[data-quote-count]").forEach(b => { b.textContent = total; b.hidden = total === 0; });
  const list = $("#quoteList");
  if (!ids.length) {
    list.innerHTML = `<div class="quote-empty"><b>${t("quote.emptyT")}</b>${t("quote.empty")}</div>`;
  } else {
    list.innerHTML = ids.map(id => {
      const [line, dose] = id.split("-"); const L = LINES[line];
      return `<div class="qitem">
        <img src="${img(L.imgs[dose][0])}" alt="">
        <div><b>${L.name} ${dose} mg</b><small>${t("card.vial")}</small></div>
        <div class="qitem__ctrl">
          <button type="button" data-q="${id}" data-d="-1" aria-label="−">−</button>
          <span>${quote[id]}</span>
          <button type="button" data-q="${id}" data-d="1" aria-label="+">+</button>
        </div></div>`;
    }).join("");
  }
  $(".quote-foot").classList.toggle("is-disabled", !ids.length);
  const lines = ids.map(id => { const [l, d] = id.split("-"); return `• ${LINES[l].name} ${d} mg × ${quote[id]} ${t("quote.vials")}`; }).join("\n");
  $("#quoteSend").href = waUrl(`${t("wa.quote")}\n${lines}`);
  $("#quoteMail").href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(t("mail.subject"))}&body=${encodeURIComponent(`${t("wa.quote")}\n\n${lines}`)}`;
}
$("#quoteList").addEventListener("click", e => {
  const b = e.target.closest("[data-q]"); if (!b) return;
  quote[b.dataset.q] = Math.max(0, quote[b.dataset.q] + +b.dataset.d);
  if (!quote[b.dataset.q]) delete quote[b.dataset.q];
  saveQuote(); renderQuote();
});
const openQuote = () => { closeMenu(); openSheet(qs, qsBd); };
const closeQuote = () => { if (qs.classList.contains("is-open")) closeSheet(qs, qsBd); };
$$(".quote-open").forEach(b => b.addEventListener("click", openQuote));
$$("[data-close-quote]").forEach(b => b.addEventListener("click", closeQuote));
swipeToClose(qs, closeQuote);

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.classList.add("is-show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("is-show"), 2200);
}

/* ---------- FAQ ---------- */
function renderFaq() {
  $("#faqList").innerHTML = t("faq").map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("");
}

/* ---------- Calculator ---------- */
let vialMg = 10;
const fmt = (n, d) => n.toLocaleString(lang === "es" ? "es-ES" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
function calc() {
  const water = Math.max(0.1, parseFloat($("#calcWater").value) || 0);
  const target = Math.max(0, parseFloat($("#calcTarget").value) || 0);
  const conc = vialMg / water;
  const vol = target / conc;
  $("#resConc").textContent = `${fmt(conc, 2)} mg/mL`;
  if (target > vialMg) {
    $("#resVol").textContent = "—"; $("#resUl").textContent = t("calc.over");
  } else {
    $("#resVol").textContent = `${fmt(vol, 3)} mL`; $("#resUl").textContent = `${fmt(vol * 1000, 0)} µL`;
  }
}
$("#calcVial").addEventListener("click", e => {
  const b = e.target.closest("[data-v]"); if (!b) return;
  vialMg = +b.dataset.v; $$("#calcVial button").forEach(x => x.classList.toggle("is-active", x === b)); calc();
});
$$("[data-step]").forEach(b => b.addEventListener("click", () => {
  const i = $("#calcWater"); i.value = Math.min(10, Math.max(0.5, (+i.value || 0) + +b.dataset.step)); calc();
}));
$$("[data-tstep]").forEach(b => b.addEventListener("click", () => {
  const i = $("#calcTarget"); i.value = Math.max(0.05, Math.round(((+i.value || 0) + +b.dataset.tstep) * 100) / 100); calc();
}));
["#calcWater", "#calcTarget"].forEach(s => $(s).addEventListener("input", calc));

/* ---------- Reveal on scroll ---------- */
const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
}), { threshold: .12, rootMargin: "0px 0px -40px 0px" });
$$(".reveal").forEach(el => io.observe(el));

/* ---------- Active nav / tab bar ---------- */
const sections = ["inicio", "productos", "lineas", "calidad", "ciencia", "calculadora", "faq", "contacto"].map(id => document.getElementById(id));
const spy = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  const id = en.target.id;
  $$(".nav a").forEach(a => a.classList.toggle("is-current", a.getAttribute("href") === `#${id}`));
  const tabs = $$(".tabbar a");
  if (tabs.some(a => a.getAttribute("href") === `#${id}`)) tabs.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`));
}), { rootMargin: "-45% 0px -50% 0px" });
sections.forEach(s => s && spy.observe(s));

/* ---------- Init ---------- */
$("#year").textContent = new Date().getFullYear();
applyLang();
