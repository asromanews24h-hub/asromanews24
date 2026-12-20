/* Sito pubblico Romanews24 – pagina unica con indirizzi tipo  #/n/slug  */
const app = document.getElementById("app");
const state = { cats: [] };
const LIST = "id,slug,title,excerpt,cover_url,publish_at,is_breaking,views,category_id,categories(name,slug,color)";
const EMOJIS = ["🔥", "❤️", "👏", "😡", "💛"];

const live = (cols) => sb.from("posts").select(cols).in("status", ["published", "scheduled"]).lte("publish_at", new Date().toISOString());
const imgStyle = (u) => (u ? `style="background-image:url('${esc(u)}')"` : "");
const chip = (c) => (c ? `<a class="chip" href="#/c/${esc(c.slug)}" style="background:${esc(c.color || "#8E1F2F")}">${esc(c.name)}</a>` : "");

function postCard(p) {
  return `<article class="pc"><a href="#/n/${esc(p.slug)}" class="im" ${imgStyle(p.cover_url)}></a>
  <div class="bd">${chip(p.categories)}<a href="#/n/${esc(p.slug)}"><h3>${esc(p.title)}</h3></a>
  ${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""}<div class="meta">${timeAgo(p.publish_at)}</div></div></article>`;
}
function heroCard(p) {
  return `<a class="hero" href="#/n/${esc(p.slug)}"><div class="im" ${imgStyle(p.cover_url)}></div>
  <div class="bd">${p.is_breaking ? '<span class="chip" style="background:#F5B921;color:#4A0610">Breaking news</span>' : chip(p.categories)}
  <h2>${esc(p.title)}</h2>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""}<small>${timeAgo(p.publish_at)}</small></div></a>`;
}
function setMeta(title, desc, img) {
  document.title = title ? title + " | Romanews24" : "Romanews24 – Tutte le notizie sulla AS Roma";
  const set = (sel, attr, val) => { let el = document.querySelector(sel); if (!el) { el = document.createElement("meta"); const m = sel.match(/\[(?:name|property)="([^"]+)"/); el.setAttribute(sel.includes("property") ? "property" : "name", m[1]); document.head.appendChild(el); } el.setAttribute(attr, val); };
  if (desc) { set('meta[name="description"]', "content", desc); set('meta[property="og:description"]', "content", desc); }
  set('meta[property="og:title"]', "content", title || "Romanews24");
  if (img) set('meta[property="og:image"]', "content", img);
}

/** Elenco a pagine con pulsante "Carica altre" */
async function feedList(box, build, withHero) {
  let page = 0, first = true;
  const size = CFG.PAGE_SIZE;
  const wrap = document.createElement("div"); box.appendChild(wrap);
  const btn = document.createElement("button"); btn.className = "more"; btn.textContent = "Carica altre notizie";
  box.appendChild(btn);
  async function load() {
    btn.disabled = true;
    const { data, error } = await build().order("publish_at", { ascending: false }).range(page * size, page * size + size - 1);
    if (error) { wrap.innerHTML = `<p class="empty err">Errore: ${esc(error.message)}</p>`; btn.remove(); return; }
    let rows = data || [];
    if (first) {
      first = false;
      if (!rows.length) { wrap.innerHTML = '<p class="empty">Nessuna notizia pubblicata.</p>'; btn.remove(); return; }
      if (withHero) { wrap.insertAdjacentHTML("beforebegin", heroCard(rows[0])); rows = rows.slice(1); wrap.className = "grid"; }
      else wrap.className = "grid";
    }
    wrap.insertAdjacentHTML("beforeend", rows.map(postCard).join(""));
    if ((data || []).length < size) btn.remove(); else { btn.disabled = false; page++; }
  }
  btn.onclick = load; await load();
}

async function pageHome() {
  setMeta("");
  app.innerHTML = `
    <section class="welcome">
      <div class="welcome-copy">
        <span class="eyebrow"><i></i> IL CUORE GIALLOROSSO, OGNI GIORNO</span>
        <h1>LA ROMA.<br><em>SENZA FILTRI.</em></h1>
        <p>Notizie, calciomercato, partite e tutto quello che batte al ritmo dei nostri colori.</p>
        <a class="welcome-cta" href="#feed">Scopri le notizie <span>↓</span></a>
      </div>
      <div class="welcome-mark" aria-hidden="true"><span class="mark-circle">ASR</span><span class="mark-word">ROMA<br>NEWS<span>24</span></span><i class="mark-star">✦</i></div>
      <div class="welcome-foot"><span>SEMPRE AL FIANCO DEI GIALLOROSSI</span><span>PASSIONE • IDENTITÀ • APPARTENENZA</span></div>
    </section>
    <div class="feed-heading"><div><span class="eyebrow">DALLA CAPITALE</span><h2 class="sec">ULTIME NOTIZIE</h2></div><span class="feed-live"><i></i> AGGIORNAMENTI</span></div>
    <div id="feed"></div>`;
  await feedList(document.getElementById("feed"), () => live(LIST), true);
}
async function pageCategory(slug) {
  const cat = state.cats.find((c) => c.slug === slug);
  if (!cat) return notFound();
  setMeta(cat.name);
  app.innerHTML = `<h1 class="page">${esc(cat.name)}</h1><div id="feed"></div>`;
  await feedList(document.getElementById("feed"), () => live(LIST).eq("category_id", cat.id), false);
}
async function pageSearch(q) {
  q = decodeURIComponent(q || "").trim();
  setMeta("Cerca: " + q);
  app.innerHTML = `<h1 class="page">Risultati per “${esc(q)}”</h1><div id="feed"></div>`;
  if (!q) return;
  await feedList(document.getElementById("feed"), () => live(LIST).textSearch("search", q, { type: "websearch", config: "italian" }), false);
}

async function pageArticle(slug) {
  const { data: p, error } = await live("*,categories(name,slug,color)").eq("slug", slug).maybeSingle();
  if (error || !p) return notFound();
  setMeta(p.title, p.excerpt || "", p.cover_url);
  const url = location.href.split("#")[0] + "#/n/" + p.slug;
  const enc = encodeURIComponent;
  app.innerHTML = `<article class="art">
    ${p.is_breaking ? '<span class="chip" style="background:#F5B921;color:#4A0610">Breaking news</span> ' : ""}${chip(p.categories)}
    <h1>${esc(p.title)}</h1>
    ${p.excerpt ? `<p class="lead">${esc(p.excerpt)}</p>` : ""}
    <div class="meta">${fmtDate(p.publish_at, true)} · ${p.views} letture</div>
    ${p.cover_url ? `<img class="cover" src="${esc(p.cover_url)}" alt="${esc(p.title)}">` : ""}
    <div class="prose">${md(p.content)}</div>
    ${p.gallery && p.gallery.length ? `<div class="gallery">${p.gallery.map((g) => `<a href="${esc(g)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(g)}" alt=""></a>`).join("")}</div>` : ""}
    ${p.source_url ? `<p class="note">Fonte: <a href="${esc(p.source_url)}" target="_blank" rel="noopener nofollow" style="text-decoration:underline">${esc(p.source_url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0])}</a></p>` : ""}
    <div class="row" style="margin:20px 0"><b>Condividi:</b>
      <a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${enc(p.title + " " + url)}">WhatsApp</a>
      <a class="btn" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${enc(p.title)}&url=${enc(url)}">X</a>
      <a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}">Facebook</a>
      <button class="btn" id="copyLink">Copia link</button></div>
    <div class="row" id="reacts"></div>
    <div class="box" id="comments"></div>
    <div id="related"></div></article>`;
  document.getElementById("copyLink").onclick = async (e) => { try { await navigator.clipboard.writeText(url); e.target.textContent = "Copiato ✓"; } catch { prompt("Copia il link:", url); } };
  // visualizzazione (una volta per sessione)
  try { if (!sessionStorage.getItem("v" + p.id)) { sessionStorage.setItem("v" + p.id, 1); sb.rpc("track_view", { p_post: p.id }); } } catch { sb.rpc("track_view", { p_post: p.id }); }
  loadReactions(p.id); loadComments(p.id);
  if (p.category_id) {
    const { data } = await live(LIST).eq("category_id", p.category_id).neq("id", p.id).order("publish_at", { ascending: false }).limit(3);
    if (data && data.length) document.getElementById("related").innerHTML = `<h2 class="sec">Ti può interessare</h2><div class="grid">${data.map(postCard).join("")}</div>`;
  }
}
async function loadReactions(id) {
  const { data } = await sb.from("post_reactions").select("emoji,count").eq("post_id", id);
  const counts = Object.fromEntries((data || []).map((r) => [r.emoji, r.count]));
  const box = document.getElementById("reacts");
  const mine = JSON.parse(store("r" + id) || "[]");
  box.innerHTML = EMOJIS.map((e) => `<button class="btn react ${mine.includes(e) ? "done" : ""}" data-e="${e}">${e} <span>${counts[e] || 0}</span></button>`).join("");
  box.onclick = async (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    const e = b.dataset.e; if (mine.includes(e)) return;
    const { data: c, error } = await sb.rpc("react", { p_post: id, p_emoji: e });
    if (!error) { mine.push(e); store("r" + id, JSON.stringify(mine)); b.classList.add("done"); b.querySelector("span").textContent = c; }
  };
}
async function loadComments(id) {
  const { data } = await sb.from("comments").select("author_name,body,created_at").eq("post_id", id).eq("approved", true).order("created_at", { ascending: true });
  const box = document.getElementById("comments");
  box.innerHTML = `<h3>Commenti (${(data || []).length})</h3>
    ${(data || []).map((c) => `<div class="cm"><b>${esc(c.author_name)}</b><small>${timeAgo(c.created_at)}</small><p>${esc(c.body)}</p></div>`).join("") || '<p class="note">Nessun commento. Scrivi tu il primo!</p>'}
    <form id="cf" style="margin-top:14px"><label class="f">Nome</label><input type="text" name="n" maxlength="40" required>
    <label class="f">Commento</label><textarea name="b" maxlength="1000" required></textarea>
    <input class="hp" name="website" tabindex="-1" autocomplete="off"><div class="row" style="margin-top:10px"><button class="btn pri">Invia</button><span id="cmsg" class="note"></span></div>
    <p class="note">I commenti vengono pubblicati dopo la moderazione.</p></form>`;
  document.getElementById("cf").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target; if (f.website.value) return;
    const { error } = await sb.from("comments").insert({ post_id: id, author_name: f.n.value.trim(), body: f.b.value.trim(), approved: false });
    const m = document.getElementById("cmsg");
    if (error) { m.textContent = "Errore: " + error.message; m.className = "err"; } else { f.reset(); m.textContent = "Grazie! Il commento sarà visibile dopo l'approvazione."; m.className = "ok"; }
  };
}

/** Giornale del Giorno: composto al volo con le notizie delle ultime 24 ore. */
async function pageNewspaper() {
  setMeta("Il Giornale del Giorno", "Le notizie più importanti sulla Roma nelle ultime 24 ore.");
  app.innerHTML = '<p class="empty">Compongo il giornale…</p>';
  const since = new Date(Date.now() - 24 * 3600e3).toISOString();
  let { data } = await live(LIST).gte("publish_at", since).limit(60);
  if (!data || data.length < 4) ({ data } = await live(LIST).order("publish_at", { ascending: false }).limit(13));
  const now = Date.now();
  const score = (p) => (p.views || 0) + (p.is_breaking ? 1000 : 0) + Math.max(0, 100 - (now - new Date(p.publish_at)) / 36e5 * 4);
  const rows = (data || []).sort((a, b) => score(b) - score(a));
  if (!rows.length) { app.innerHTML = '<p class="empty">Nessuna notizia da mettere in pagina.</p>'; return; }
  const [head, ...rest] = rows, feat = rest.slice(0, 4), brief = rest.slice(4, 12);
  const d = new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  app.innerHTML = `<div class="paper"><div class="mast"><small>Il quotidiano dei tifosi romanisti</small><h1>Il Giornale del Giorno</h1><small>${esc(d)}</small></div>
    <a href="#/n/${esc(head.slug)}">${head.cover_url ? `<img src="${esc(head.cover_url)}" alt="" style="width:100%;max-height:380px;object-fit:cover;margin-bottom:10px">` : ""}<h2 style="font-size:34px">${esc(head.title)}</h2></a><p>${esc(head.excerpt || "")}</p>
    <div class="cols">${feat.map((p) => `<a href="#/n/${esc(p.slug)}"><h3 style="margin:0">${esc(p.title)}</h3><p style="margin:4px 0">${esc(p.excerpt || "")}</p></a>`).join("")}</div>
    ${brief.length ? `<h3 class="display" style="letter-spacing:1px;border-top:3px solid #1b1410;padding-top:8px">IN BREVE</h3>${brief.map((p) => `<div class="brief"><a href="#/n/${esc(p.slug)}"><b>${esc(p.title)}</b></a></div>`).join("")}` : ""}</div>`;
}

const PAGES = {
  "chi-siamo": ["Chi siamo", "<p><b>Romanews24</b> racconta ogni giorno la AS Roma: calciomercato, partite, allenamenti, interviste e conferenze stampa.</p><p>Siamo un sito indipendente e non ufficiale: i marchi, gli stemmi e i loghi citati appartengono ai rispettivi proprietari.</p>"],
  "contatti": ["Contatti", "<p>Per segnalazioni, correzioni o collaborazioni scrivici all'indirizzo email della redazione (inseriscilo qui in <code>js/app.js</code>) oppure sui nostri social.</p>"],
  "privacy": ["Informativa sulla privacy", "<p><i>Modello di partenza: fallo rivedere da un professionista prima della pubblicazione.</i></p><p>Il sito raccoglie dati minimi: conteggi anonimi di visualizzazione, nome e testo dei commenti inviati volontariamente e, per lo staff, email di accesso. I dati sono conservati su Supabase. Puoi chiedere la cancellazione di un tuo commento scrivendo alla redazione.</p>"],
  "cookie": ["Cookie Policy", "<p><i>Modello di partenza: da rivedere prima della pubblicazione.</i></p><p>Il sito usa solo memoria locale del browser per ricordare tema chiaro/scuro, reazioni già date e, per lo staff, la sessione di accesso. Non usa cookie di profilazione o pubblicità.</p>"],
};
function pageStatic(k) {
  const p = PAGES[k]; if (!p) return notFound();
  setMeta(p[0]); app.innerHTML = `<article class="art"><h1>${p[0]}</h1><div class="prose">${p[1]}</div></article>`;
}
function notFound() { setMeta("Non trovata"); app.innerHTML = '<div class="empty"><h1 class="page" style="display:inline-block">Pagina non trovata</h1><p><a class="btn pri" href="#/">Torna alla home</a></p></div>'; }

async function route() {
  const parts = (location.hash.slice(1) || "/").split("/").filter(Boolean);
  window.scrollTo(0, 0);
  document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === location.hash));
  try {
    const [a, b] = parts;
    if (!a) await pageHome();
    else if (a === "n") await pageArticle(b);
    else if (a === "c") await pageCategory(b);
    else if (a === "cerca") await pageSearch(b);
    else if (a === "giornale") await pageNewspaper();
    else if (a === "p") pageStatic(b);
    else notFound();
  } catch (e) { app.innerHTML = `<p class="empty err">Qualcosa è andato storto: ${esc(e.message)}</p>`; }
}

async function init() {
  // tema
  const th = store("theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = th;
  document.getElementById("btnTheme").onclick = () => { const n = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = n; store("theme", n); };
  // ricerca
  document.getElementById("btnSearch").onclick = () => { const s = document.getElementById("searchbox"); s.classList.toggle("open"); if (s.classList.contains("open")) document.getElementById("q").focus(); };
  document.getElementById("searchForm").onsubmit = (e) => { e.preventDefault(); const q = document.getElementById("q").value.trim(); if (q) location.hash = "#/cerca/" + encodeURIComponent(q); };
  // logo immagine, se presente
  const im = new Image(); im.onload = () => { document.getElementById("logo").innerHTML = '<img src="brand/logo.png" alt="Romanews24">'; document.getElementById("logo").style.transform = "none"; }; im.src = "brand/logo.png";
  // social
  document.getElementById("socials").innerHTML = [["TikTok", CFG.TIKTOK], ["Instagram", CFG.INSTAGRAM], ["X", CFG.X]].filter((s) => s[1]).map((s) => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${s[0]}</a>`).join("");
  // categorie + breaking
  const [cats, br] = await Promise.all([
    sb.from("categories").select("id,name,slug,color").order("sort_order"),
    sb.from("site_settings").select("value").eq("key", "breaking").maybeSingle(),
  ]);
  state.cats = cats.data || [];
  document.getElementById("nav").innerHTML = '<a href="#/">Home</a>' + state.cats.map((c) => `<a href="#/c/${esc(c.slug)}">${esc(c.name)}</a>`).join("") + '<a href="#/giornale">Giornale</a>';
  const b = br.data && br.data.value;
  if (b && b.active && b.text) document.getElementById("breaking").innerHTML = `<div class="breaking"><b>BREAKING</b>${b.href ? `<a href="${esc(b.href)}">${esc(b.text)}</a>` : esc(b.text)}</div>`;
  if (cats.error) app.innerHTML = `<p class="empty err">Impossibile leggere il database: ${esc(cats.error.message)}<br>Hai eseguito schema.sql su Supabase?</p>`;
  window.addEventListener("hashchange", route);
  if (!cats.error) route();
}
init();
