/* Generatore card 1080x1350 (4:5) disegnato su <canvas>. Stesso design della versione Next.js. */
const CARD_W = 1080, CARD_H = 1350, GOLD = "#F5B921", DARK = "#4A0610";
const FONT = 'Anton, Impact, "Arial Narrow", sans-serif';
const _imgCache = {};

function loadImg(src, cors = true) {
  return new Promise((res) => {
    if (!src) return res(null);
    const key = src + cors;
    if (_imgCache[key] !== undefined) return res(_imgCache[key]);
    const im = new Image();
    if (cors) im.crossOrigin = "anonymous";
    im.onload = () => res((_imgCache[key] = im));
    im.onerror = () => res((_imgCache[key] = null));
    im.src = src;
  });
}
const brandUrl = (f) => new URL("brand/" + f, document.baseURI).href;

function quoteFontSize(n) { return n < 70 ? 96 : n < 110 ? 82 : n < 150 ? 70 : n < 210 ? 60 : 50; }
function parseQuote(q) {
  const out = [];
  q.split(/(\*[^*]+\*)/g).forEach((part) => {
    if (!part) return;
    const hl = part.length > 2 && part.startsWith("*") && part.endsWith("*");
    (hl ? part.slice(1, -1) : part).trim().split(/\s+/).filter(Boolean).forEach((w) => out.push({ w, hl }));
  });
  return out;
}
const skewed = (ctx, cx, cy, deg, fn) => { ctx.save(); ctx.translate(cx, cy); ctx.transform(1, 0, Math.tan((deg * Math.PI) / 180), 1, 0, 0); ctx.translate(-cx, -cy); fn(); ctx.restore(); };
const spacedW = (ctx, t, sp) => { let w = 0; for (const c of t) w += ctx.measureText(c).width + sp; return w; };
function spaced(ctx, t, x, y, sp) { for (const c of t) { ctx.fillText(c, x, y); x += ctx.measureText(c).width + sp; } }
function brush(ctx, cx, cy, w, h, deg = -24) { skewed(ctx, cx, cy, deg, () => { ctx.fillStyle = GOLD; ctx.fillRect(cx - w / 2, cy - h / 2, w, h); }); }
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/** Disegna una slide. opts: {photo, speaker, label, quote, index, total} */
async function drawCard(canvas, o) {
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  try { await document.fonts.load("40px Anton"); } catch {}
  let photoOk = true;
  let photo = o.photo ? await loadImg(o.photo, true) : null;
  if (o.photo && !photo) { photoOk = false; photo = await loadImg(o.photo, false); } // senza CORS: l'anteprima va, il download no
  const [wolf, logo] = await Promise.all([loadImg(brandUrl("wolf.png")), loadImg(brandUrl("logo.png"))]);
  ctx.textBaseline = "middle"; ctx.textAlign = "left";

  ctx.fillStyle = DARK; ctx.fillRect(0, 0, CARD_W, CARD_H);
  if (photo) {
    const s = Math.max(CARD_W / photo.width, CARD_H / photo.height), w = photo.width * s, h = photo.height * s;
    ctx.drawImage(photo, (CARD_W - w) / 2, (CARD_H - h) / 2, w, h);
  }
  let g = ctx.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, "rgba(20,0,4,.75)"); g.addColorStop(1, "rgba(20,0,4,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, CARD_W, 360);
  g = ctx.createLinearGradient(0, 600, 0, 1350); g.addColorStop(0, "rgba(74,6,16,0)"); g.addColorStop(.42, "rgba(74,6,16,.93)"); g.addColorStop(1, DARK);
  ctx.fillStyle = g; ctx.fillRect(0, 600, CARD_W, 750);

  if (wolf) { ctx.globalAlpha = .95; const s = Math.min(330 / wolf.width, 330 / wolf.height); ctx.drawImage(wolf, -30 + (330 - wolf.width * s) / 2, 120 + (330 - wolf.height * s) / 2, wolf.width * s, wolf.height * s); ctx.globalAlpha = 1; }

  // logo con pennellate
  let lw;
  if (logo) lw = (logo.width / logo.height) * 96;
  else { ctx.font = `104px ${FONT}`; lw = ["ROMA", "NEWS", "24"].reduce((a, t) => a + ctx.measureText(t).width, 0) - 6; }
  const total = 150 + 34 + lw + 34 + 150; let x0 = (CARD_W - total) / 2;
  brush(ctx, x0 + 75, 84, 150, 14); brush(ctx, x0 + total - 75, 84, 150, 14);
  const lx = x0 + 184;
  if (logo) ctx.drawImage(logo, lx, 34, lw, 96);
  else skewed(ctx, lx + lw / 2, 86, -8, () => {
    let x = lx; ctx.font = `104px ${FONT}`;
    [["ROMA", "#fff"], ["NEWS", GOLD], ["24", "#fff"]].forEach(([t, c]) => { ctx.fillStyle = c; ctx.fillText(t, x, 90); x += ctx.measureText(t).width - 2; });
  });

  // etichetta col nome
  if (o.speaker) {
    ctx.font = `44px ${FONT}`; const t = o.speaker.toUpperCase(), w = spacedW(ctx, t, 3) - 3 + 128;
    skewed(ctx, CARD_W / 2, 780, -6, () => {
      ctx.save(); ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fillStyle = GOLD; rrect(ctx, (CARD_W - w) / 2, 735, w, 90, 12); ctx.fill(); ctx.restore();
      ctx.fillStyle = DARK; spaced(ctx, t, (CARD_W - w) / 2 + 64, 782, 3);
    });
  }

  // citazione
  const q = (o.quote || "").toUpperCase(), size = quoteFontSize((o.quote || "").length);
  const words = parseQuote(q); const top = o.speaker ? 830 : 800, boxH = 400, maxW = CARD_W - 100;
  ctx.font = `${size}px ${FONT}`;
  words.forEach((w, i) => { w.t = (i === 0 ? "“" : "") + w.w + (i === words.length - 1 ? "”" : ""); w.m = ctx.measureText(w.t).width + 16; });
  const lines = []; let cur = [], cw = 0;
  words.forEach((w) => { if (cur.length && cw + w.m > maxW) { lines.push({ ws: cur, w: cw }); cur = []; cw = 0; } cur.push(w); cw += w.m; });
  if (cur.length) lines.push({ ws: cur, w: cw });
  const lh = size * 1.08, y0 = top + (boxH - lines.length * lh) / 2;
  skewed(ctx, CARD_W / 2, top + boxH / 2, -8, () => {
    ctx.save(); ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.font = `${size}px ${FONT}`;
    lines.forEach((ln, i) => { let x = (CARD_W - ln.w) / 2; ln.ws.forEach((w) => { ctx.fillStyle = w.hl ? GOLD : "#fff"; ctx.fillText(w.t, x, y0 + i * lh + lh / 2 + size * 0.04); x += w.m; }); });
    ctx.restore();
  });

  // pennellata + fascia tipo
  brush(ctx, CARD_W / 2, 1232, 520, 8);
  const label = (o.label || "Romanews24").toUpperCase(); ctx.font = `34px ${FONT}`;
  const tw = spacedW(ctx, label, 10) - 10, tot = 230 + 28 + tw + 28 + 230, sx = (CARD_W - tot) / 2;
  ctx.fillStyle = GOLD; ctx.fillRect(sx, 1285, 230, 4); ctx.fillRect(sx + tot - 230, 1285, 230, 4);
  ctx.fillStyle = "#fff"; spaced(ctx, label, sx + 258, 1288, 10);

  // indicatore carosello
  if (o.total > 1) {
    const widths = Array.from({ length: o.total }, (_, i) => (i === o.index ? 34 : 12)), tw2 = widths.reduce((a, b) => a + b + 10, -10); let x = (CARD_W - tw2) / 2;
    widths.forEach((w, i) => { ctx.fillStyle = i === o.index ? GOLD : "rgba(255,255,255,.45)"; rrect(ctx, x, 1316, w, 12, 6); ctx.fill(); x += w + 10; });
  }
  return photoOk;
}

function canvasBlob(canvas) {
  return new Promise((res, rej) => { try { canvas.toBlob((b) => (b ? res(b) : rej(new Error("export fallito"))), "image/png"); } catch (e) { rej(e); } });
}
function downloadBlob(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/** PDF con una pagina per slide. slides = array di opts per drawCard */
async function makePdf(slides, title) {
  const { PDFDocument } = PDFLib; const pdf = await PDFDocument.create();
  pdf.setTitle(title || "Romanews24"); pdf.setAuthor("Romanews24");
  for (const s of slides) {
    const c = document.createElement("canvas"); await drawCard(c, s);
    const img = await pdf.embedPng(await (await canvasBlob(c)).arrayBuffer());
    pdf.addPage([CARD_W, CARD_H]).drawImage(img, { x: 0, y: 0, width: CARD_W, height: CARD_H });
  }
  return new Blob([await pdf.save()], { type: "application/pdf" });
}
