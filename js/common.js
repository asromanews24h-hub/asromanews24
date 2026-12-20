/* Funzioni comuni a sito pubblico e area staff */
const CFG = window.RN_CONFIG;
const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function slugify(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
function fmtDate(d, withTime) {
  if (!d) return "";
  const o = { day: "numeric", month: "long", year: "numeric" };
  if (withTime) { o.hour = "2-digit"; o.minute = "2-digit"; }
  return new Date(d).toLocaleString("it-IT", o);
}
function timeAgo(d) {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return "adesso"; if (m < 60) return m + " min fa";
  const h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? " ora fa" : " ore fa");
  const g = Math.round(h / 24); if (g < 7) return g + (g === 1 ? " giorno fa" : " giorni fa");
  return fmtDate(d);
}
function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } }

/** Markdown minimale e sicuro: titoli, grassetto, corsivo, link, elenchi, citazioni. */
function md(src) {
  const inline = (s) => s
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener nofollow">$1</a>');
  let out = "", para = [], list = [];
  const flushP = () => { if (para.length) { out += "<p>" + inline(para.join("<br>")) + "</p>"; para = []; } };
  const flushL = () => { if (list.length) { out += "<ul>" + list.map((x) => "<li>" + inline(x) + "</li>").join("") + "</ul>"; list = []; } };
  esc(src || "").split(/\r?\n/).forEach((line) => {
    let m;
    if (!line.trim()) { flushP(); flushL(); }
    else if ((m = line.match(/^(#{1,3})\s+(.*)/))) { flushP(); flushL(); const n = m[1].length + 1; out += `<h${n}>${inline(m[2])}</h${n}>`; }
    else if ((m = line.match(/^[-*]\s+(.*)/))) { flushP(); list.push(m[1]); }
    else if ((m = line.match(/^&gt;\s?(.*)/))) { flushP(); flushL(); out += "<blockquote>" + inline(m[1]) + "</blockquote>"; }
    else { flushL(); para.push(line); }
  });
  flushP(); flushL();
  return out;
}
