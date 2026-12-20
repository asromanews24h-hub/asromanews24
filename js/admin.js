/* Area staff Romanews24 */
const root = document.getElementById("admin");
let me = null, cats = [];
const $ = (s, r = document) => r.querySelector(s);
const toLocalInput = (d) => { if (!d) return ""; const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };

async function boot() {
  const { data } = await sb.auth.getSession();
  if (!data.session) return showLogin();
  await enter(data.session.user);
}
function showLogin(msg) {
  $("#btnOut").style.display = "none"; $("#who").textContent = "";
  root.innerHTML = `<form class="login box" id="lf">
    <a class="login-back" href="index.html">← Torna a Romanews24</a>
    <div class="login-emblem">ASR</div>
    <span class="eyebrow">ROMANEWS24 · REDAZIONE</span>
    <h2 class="display">BENTORNATO<br><span>IN REDAZIONE.</span></h2>
    <p class="login-intro">Accedi al pannello riservato allo staff per gestire notizie, commenti e aggiornamenti.</p>
    <label class="f">Email</label><input type="email" name="e" required autocomplete="username" placeholder="nome@redazione.it">
    <label class="f">Password</label><input type="password" name="p" required autocomplete="current-password" placeholder="La tua password">
    <p class="err" id="lerr">${esc(msg || "")}</p><button class="btn pri login-submit">Accedi all'area staff <span>→</span></button>
    <p class="login-secure">ACCESSO RISERVATO · CONNESSIONE SICURA</p>
  </form>`;
  $("#lf").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target;
    const { data, error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value });
    if (error) { $("#lerr").textContent = "Accesso non riuscito: " + error.message; return; }
    await enter(data.user);
  };
}
async function enter(user) {
  const { data: prof } = await sb.from("profiles").select("role,full_name").eq("id", user.id).maybeSingle();
  if (!prof) { await sb.auth.signOut(); return showLogin("Questo utente non fa parte dello staff."); }
  me = { id: user.id, email: user.email, role: prof.role, name: prof.full_name };
  $("#who").textContent = (me.name || me.email) + " · " + (me.role === "admin" ? "Admin" : "Redattore");
  const out = $("#btnOut"); out.style.display = ""; out.onclick = async () => { await sb.auth.signOut(); me = null; showLogin(); };
  const { data: c } = await sb.from("categories").select("*").order("sort_order"); cats = c || [];
  shell("posts");
}
function shell(tab) {
  root.innerHTML = `<div class="tabs">${[["posts", "Notizie"], ["comments", "Commenti"], ["breaking", "Breaking news"], ["cats", "Categorie"]].map(([k, l]) => `<button data-t="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("")}</div><div id="pane"></div>`;
  root.querySelector(".tabs").onclick = (e) => { const b = e.target.closest("button"); if (b) shell(b.dataset.t); };
  ({ posts: tabPosts, comments: tabComments, breaking: tabBreaking, cats: tabCats })[tab]();
}

/* ---------- Elenco notizie ---------- */
async function tabPosts() {
  const pane = $("#pane"); pane.innerHTML = "<p class='empty'>Carico…</p>";
  const { data, error } = await sb.from("posts").select("id,slug,title,status,publish_at,is_breaking,views,categories(name)").order("created_at", { ascending: false }).limit(200);
  if (error) { pane.innerHTML = `<p class="err">${esc(error.message)}</p>`; return; }
  pane.innerHTML = `<div class="row" style="justify-content:space-between;margin-bottom:12px"><h2 class="sec" style="margin:0">Notizie</h2><button class="btn pri" id="np">+ Nuova notizia</button></div>
  <div class="scroll"><table class="t"><thead><tr><th>Titolo</th><th>Stato</th><th>Categoria</th><th>Data</th><th>Letture</th><th></th></tr></thead><tbody>
  ${data.map((p) => `<tr><td><b>${esc(p.title)}</b>${p.is_breaking ? ' <span class="chip" style="background:#F5B921;color:#4A0610">breaking</span>' : ""}</td><td><span class="st ${p.status}">${p.status === "published" ? "pubblicata" : p.status === "draft" ? "bozza" : "programmata"}</span></td><td>${esc(p.categories?.name || "-")}</td><td>${p.publish_at ? fmtDate(p.publish_at, true) : "-"}</td><td>${p.views}</td>
  <td class="row" style="flex-wrap:nowrap"><button class="btn" data-ed="${p.id}">Modifica</button>${p.status !== "draft" ? `<a class="btn" target="_blank" href="index.html#/n/${esc(p.slug)}">Vedi</a>` : ""}${me.role === "admin" ? `<button class="btn danger" data-del="${p.id}">Elimina</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="6" class="empty">Nessuna notizia. Creane una!</td></tr>'}
  </tbody></table></div>`;
  $("#np").onclick = () => editor(null);
  pane.onclick = async (e) => {
    const ed = e.target.closest("[data-ed]"), del = e.target.closest("[data-del]");
    if (ed) editor(ed.dataset.ed);
    if (del && confirm("Eliminare definitivamente questa notizia?")) { const { error } = await sb.from("posts").delete().eq("id", del.dataset.del); if (error) alert(error.message); else tabPosts(); }
  };
}

/* ---------- Editor notizia + card ---------- */
async function editor(id) {
  let p = { title: "", slug: "", excerpt: "", content: "", cover_url: "", gallery: [], category_id: "", status: "draft", publish_at: null, is_breaking: false, source_url: "", card: {} };
  if (id) { const { data, error } = await sb.from("posts").select("*").eq("id", id).single(); if (error) return alert(error.message); p = data; }
  const c = p.card || {};
  const pane = $("#pane");
  pane.innerHTML = `<div class="row" style="justify-content:space-between"><h2 class="sec" style="margin:0">${id ? "Modifica notizia" : "Nuova notizia"}</h2><button class="btn" id="back">← Torna all'elenco</button></div>
  <form id="pf" class="box">
    <label class="f">Titolo *</label><input type="text" name="title" required value="${esc(p.title)}">
    <div class="two"><div><label class="f">Indirizzo (slug) – vuoto = automatico</label><input type="text" name="slug" value="${esc(p.slug)}"></div>
    <div><label class="f">Categoria</label><select name="category_id"><option value="">— nessuna —</option>${cats.map((x) => `<option value="${x.id}" ${x.id === p.category_id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></div></div>
    <label class="f">Estratto (140-155 caratteri: è la descrizione su Google)</label><textarea name="excerpt" style="min-height:60px">${esc(p.excerpt || "")}</textarea>
    <label class="f">Testo (Markdown: **grassetto**, *corsivo*, ## titolo, - elenco, > citazione, [testo](https://link))</label><textarea name="content" style="min-height:220px">${esc(p.content || "")}</textarea>
    <label class="f">Foto di copertina (URL oppure carica)</label>
    <div class="row"><input type="url" name="cover_url" value="${esc(p.cover_url || "")}" style="flex:1;min-width:220px"><label class="btn">Carica foto<input type="file" accept="image/*" id="upCover" hidden></label></div>
    <label class="f">Galleria (un URL per riga) — usata anche per le slide successive delle card</label>
    <textarea name="gallery" style="min-height:70px">${esc((p.gallery || []).join("\n"))}</textarea>
    <label class="btn" style="margin-top:6px;display:inline-block">Carica foto in galleria<input type="file" accept="image/*" multiple id="upGal" hidden></label> <span class="note" id="upmsg"></span>
    <div class="two"><div><label class="f">Stato</label><select name="status"><option value="draft">Bozza</option><option value="published">Pubblicata</option><option value="scheduled">Programmata</option></select></div>
    <div><label class="f">Data/ora di pubblicazione (vuota = ora, se pubblichi)</label><input type="datetime-local" name="publish_at" value="${toLocalInput(p.publish_at)}"></div></div>
    <div class="two"><div><label class="f">Fonte (link, facoltativo)</label><input type="url" name="source_url" value="${esc(p.source_url || "")}"></div>
    <div><label class="f">&nbsp;</label><label><input type="checkbox" name="is_breaking" ${p.is_breaking ? "checked" : ""}> Breaking news</label></div></div>

    <h3 style="margin-top:26px">Card social + PDF</h3>
    <div class="cardwrap"><div><canvas class="prev" id="cv"></canvas><div class="row" id="slideBtns" style="margin-top:8px"></div><p class="note" id="cmsg"></p></div>
    <div><label class="f">Nome (etichetta)</label><input type="text" name="speaker" value="${esc(c.speaker || "")}" placeholder="Donyell Malen">
    <label class="f">Fascia in basso</label><input type="text" name="label" value="${esc(c.label || "")}" placeholder="Intervista / Conferenza stampa" list="lbls"><datalist id="lbls"><option>Intervista</option><option>Conferenza stampa</option><option>Calciomercato</option></datalist>
    <label class="f">Citazione — le parole in giallo tra *asterischi*</label><textarea name="quote" placeholder="Oggi mi trovo al *posto giusto*">${esc(c.quote || "")}</textarea>
    <label class="f">Slide successive del carosello (una citazione per riga)</label><textarea name="extra">${esc((c.extra || []).join("\n"))}</textarea>
    <div class="row" style="margin-top:12px"><button type="button" class="btn gold" id="dlPdf">Scarica PDF</button><span id="dlPng" class="row"></span></div></div></div>
    <div class="row" style="margin-top:22px"><button class="btn pri" id="saveBtn">Salva</button><span id="smsg" class="note"></span></div>
  </form>`;
  const f = $("#pf"); f.status.value = p.status; let curId = id, slide = 0;
  $("#back").onclick = tabPosts;

  const gallery = () => f.gallery.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const extras = () => f.extra.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const slideOpts = (i) => {
    const g = gallery(), n = 1 + extras().length;
    return { photo: i === 0 ? f.cover_url.value.trim() : g[i - 1] || g[0] || f.cover_url.value.trim(), speaker: f.speaker.value.trim(), label: f.label.value.trim(),
      quote: i === 0 ? f.quote.value.trim() || f.title.value.trim() : extras()[i - 1], index: i, total: n };
  };
  let tok = 0, t;
  async function preview() {
    const my = ++tok, n = 1 + extras().length; if (slide >= n) slide = 0;
    $("#slideBtns").innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" class="btn ${i === slide ? "pri" : ""}" data-s="${i}">Slide ${i + 1}</button>`).join("");
    $("#dlPng").innerHTML = Array.from({ length: n }, (_, i) => `<button type="button" class="btn" data-png="${i}">PNG ${i + 1}</button>`).join("");
    const ok = await drawCard($("#cv"), slideOpts(slide));
    if (my === tok) $("#cmsg").innerHTML = ok ? "" : '<span class="err">Questa foto non permette l\'esportazione (server senza CORS). Usa "Carica foto" per metterla su Supabase: così PNG e PDF funzionano.</span>';
  }
  const later = () => { clearTimeout(t); t = setTimeout(preview, 350); };
  f.addEventListener("input", later);
  $("#slideBtns").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) { slide = +b.dataset.s; preview(); } };
  const slug0 = () => slugify(f.title.value) || "notizia";
  $("#dlPng").onclick = async (e) => {
    const b = e.target.closest("[data-png]"); if (!b) return; const i = +b.dataset.png;
    try { const cv = document.createElement("canvas"); await drawCard(cv, slideOpts(i)); downloadBlob(await canvasBlob(cv), `${slug0()}-${i + 1}.png`); }
    catch { alert("Impossibile esportare: la foto arriva da un sito che blocca l'uso. Carica la foto con il pulsante \"Carica foto\"."); }
  };
  $("#dlPdf").onclick = async () => {
    const btn = $("#dlPdf"); btn.disabled = true; btn.textContent = "Creo il PDF…";
    try { const n = 1 + extras().length; downloadBlob(await makePdf(Array.from({ length: n }, (_, i) => slideOpts(i)), f.title.value), slug0() + ".pdf"); }
    catch { alert("Impossibile creare il PDF: la foto arriva da un sito che blocca l'uso. Carica la foto con \"Carica foto\"."); }
    btn.disabled = false; btn.textContent = "Scarica PDF";
  };

  // upload immagini (ridimensionate a max 1600px)
  async function upload(file) {
    const bmp = await createImageBitmap(file), s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.86));
    const path = `posts/${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, "")) || "foto"}.jpg`;
    const { error } = await sb.storage.from("media").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
    if (error) throw error; return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
  }
  $("#upCover").onchange = async (e) => { const file = e.target.files[0]; if (!file) return; $("#upmsg").textContent = "Carico…"; try { f.cover_url.value = await upload(file); $("#upmsg").textContent = "Foto caricata ✓"; preview(); } catch (er) { $("#upmsg").textContent = "Errore: " + er.message; } };
  $("#upGal").onchange = async (e) => { $("#upmsg").textContent = "Carico…"; try { const urls = []; for (const file of e.target.files) urls.push(await upload(file)); f.gallery.value = [...gallery(), ...urls].join("\n"); $("#upmsg").textContent = urls.length + " foto caricate ✓"; preview(); } catch (er) { $("#upmsg").textContent = "Errore: " + er.message; } };

  // salvataggio
  f.onsubmit = async (e) => {
    e.preventDefault(); const m = $("#smsg"); m.className = "note"; m.textContent = "Salvo…";
    let status = f.status.value, pub = f.publish_at.value ? new Date(f.publish_at.value).toISOString() : null;
    if (status === "published" && !pub) pub = new Date().toISOString();
    if (status === "scheduled" && !pub) { m.className = "err"; m.textContent = "Per programmare indica data e ora."; return; }
    if (status === "draft") pub = pub || null;
    const card = { speaker: f.speaker.value.trim(), label: f.label.value.trim(), quote: f.quote.value.trim(), extra: extras() };
    const payload = { title: f.title.value.trim(), slug: slugify(f.slug.value) || slugify(f.title.value) || "notizia-" + Date.now().toString(36), excerpt: f.excerpt.value.trim() || null, content: f.content.value,
      cover_url: f.cover_url.value.trim() || null, gallery: gallery(), category_id: f.category_id.value || null, status, publish_at: pub, is_breaking: f.is_breaking.checked, source_url: f.source_url.value.trim() || null,
      card: card.speaker || card.quote || card.label ? card : null };
    const run = (pl) => (curId ? sb.from("posts").update(pl).eq("id", curId).select("id,slug").single() : sb.from("posts").insert({ ...pl, author_id: me.id }).select("id,slug").single());
    let { data, error } = await run(payload);
    if (error && error.code === "23505") { payload.slug += "-" + Date.now().toString(36).slice(-4); ({ data, error } = await run(payload)); }
    if (error) { m.className = "err"; m.textContent = "Errore: " + error.message; return; }
    curId = data.id; f.slug.value = data.slug; m.className = "ok"; m.textContent = "Salvata ✓ " + (status === "published" ? "(online)" : "");
  };
  preview();
}

/* ---------- Commenti ---------- */
async function tabComments() {
  const pane = $("#pane");
  const { data, error } = await sb.from("comments").select("*,posts(title)").order("approved").order("created_at", { ascending: false }).limit(200);
  if (error) { pane.innerHTML = `<p class="err">${esc(error.message)}</p>`; return; }
  pane.innerHTML = `<h2 class="sec" style="margin-top:0">Commenti</h2>` + (data.map((c) => `<div class="cm"><b>${esc(c.author_name)}</b> <small>su “${esc(c.posts?.title || "?")}” · ${fmtDate(c.created_at, true)}</small> <span class="st ${c.approved ? "published" : "draft"}">${c.approved ? "approvato" : "da approvare"}</span><p>${esc(c.body)}</p>
    <div class="row">${c.approved ? "" : `<button class="btn pri" data-ok="${c.id}">Approva</button>`}<button class="btn danger" data-rm="${c.id}">Elimina</button></div></div>`).join("") || '<p class="empty">Nessun commento.</p>');
  pane.onclick = async (e) => {
    const ok = e.target.closest("[data-ok]"), rm = e.target.closest("[data-rm]");
    if (ok) await sb.from("comments").update({ approved: true }).eq("id", ok.dataset.ok);
    if (rm && confirm("Eliminare il commento?")) await sb.from("comments").delete().eq("id", rm.dataset.rm);
    if (ok || rm) tabComments();
  };
}

/* ---------- Breaking news ---------- */
async function tabBreaking() {
  const pane = $("#pane");
  const { data } = await sb.from("site_settings").select("value").eq("key", "breaking").maybeSingle();
  const v = data?.value || { active: false, text: "", href: "" };
  pane.innerHTML = `<h2 class="sec" style="margin-top:0">Banner Breaking news</h2><form class="box" id="bf"><label><input type="checkbox" name="a" ${v.active ? "checked" : ""}> Banner attivo</label>
  <label class="f">Testo</label><input type="text" name="t" value="${esc(v.text)}"><label class="f">Link (facoltativo)</label><input type="text" name="h" value="${esc(v.href || "")}" placeholder="#/n/slug-della-notizia">
  <div class="row" style="margin-top:12px"><button class="btn pri">Salva</button><span id="bm" class="note"></span></div></form>`;
  $("#bf").onsubmit = async (e) => { e.preventDefault(); const f = e.target; const { error } = await sb.from("site_settings").upsert({ key: "breaking", value: { active: f.a.checked, text: f.t.value.trim(), href: f.h.value.trim() } }); $("#bm").textContent = error ? "Errore: " + error.message : "Salvato ✓"; };
}

/* ---------- Categorie ---------- */
async function tabCats() {
  const pane = $("#pane");
  const { data } = await sb.from("categories").select("*").order("sort_order"); cats = data || [];
  pane.innerHTML = `<h2 class="sec" style="margin-top:0">Categorie</h2><div class="box">${cats.map((c) => `<div class="row" style="justify-content:space-between;padding:6px 0"><span><span class="chip" style="background:${esc(c.color)}">${esc(c.name)}</span> <small class="note">${esc(c.slug)}</small></span><button class="btn danger" data-rm="${c.id}">Elimina</button></div>`).join("")}</div>
  <form class="box" id="cf2"><h3>Nuova categoria</h3><div class="two"><div><label class="f">Nome</label><input type="text" name="n" required></div><div><label class="f">Colore</label><input type="text" name="c" value="#8E1F2F"></div></div><button class="btn pri" style="margin-top:10px">Aggiungi</button> <span id="catm" class="err"></span></form>`;
  $("#cf2").onsubmit = async (e) => { e.preventDefault(); const f = e.target; const { error } = await sb.from("categories").insert({ name: f.n.value.trim(), slug: slugify(f.n.value), color: f.c.value.trim() || "#8E1F2F", sort_order: cats.length + 1 }); if (error) $("#catm").textContent = error.message; else tabCats(); };
  pane.onclick = async (e) => { const rm = e.target.closest("[data-rm]"); if (rm && confirm("Eliminare la categoria? Le notizie restano, senza categoria.")) { await sb.from("categories").delete().eq("id", rm.dataset.rm); tabCats(); } };
}

boot();
