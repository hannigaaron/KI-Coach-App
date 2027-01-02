/*
 * Filme aus echten Bildern. `kinoplan.js` beschreibt jeden Film: welche Szene wann
 * laeuft, welches Wort, welcher App Bildschirm, wo es kracht. Diese Datei macht
 * daraus das Bild. Die Szenen liegen als Einzelbilder mit 48 je Sekunde unter
 * aus/kino/b/<szene>/0001.jpg, geschrieben von kino/zerlegen.sh.
 */
const PLAN = KINO[new URLSearchParams(location.search).get("film").replace(/^kino/, "")];
const leinwand = document.createElement("canvas"); leinwand.width = W; leinwand.height = H; leinwand.style.cssText = "inset:0;width:100%;height:100%";
$("buehne").insertBefore(leinwand, $("raum")); const lctx = leinwand.getContext("2d", { alpha: false });
const schatten = document.createElement("div"); schatten.style.cssText = "inset:0;pointer-events:none"; $("buehne").insertBefore(schatten, $("raum"));
const blitz = document.createElement("div"); blitz.style.cssText = "inset:0;visibility:hidden;pointer-events:none"; $("buehne").append(blitz);
$("schein").style.display = "none"; $("vignette").style.background = "radial-gradient(80% 72% at 50% 48%,transparent 58%,rgba(0,0,0,.42))";

const speicher = new Map();
async function rahmen(szene, n) {
  const k = `${szene}/${String(Math.max(1, Math.min(LAENGE[szene] ?? 190, n))).padStart(4, "0")}`;
  if (!speicher.has(k)) { const i = new Image(); i.src = `aus/kino/b/${k}.jpg`; speicher.set(k, i); if (speicher.size > 24) speicher.delete(speicher.keys().next().value); }
  const i = speicher.get(k); await i.decode(); return i;
}
const LAENGE = window.KINO_LAENGE ?? {};
const abkl = (t, z, kraft = 9) => (t >= z && t < z + .9 ? Math.exp(-(t - z) * kraft) : 0);

/** Ein ruhiges Zittern der Hand, je Szene anders, ohne echten Zufall. */
const hand = (t, s) => [Math.sin(t * 1.7 + s) * 4 + Math.sin(t * 3.1 + s * 2) * 2, Math.cos(t * 1.3 + s * 3) * 4 + Math.sin(t * 2.7 + s) * 2];

const WORTE = (PLAN.worte ?? []).map((w, i) => {
  const el = document.createElement("div"); el.style.cssText = "position:absolute;left:0;right:0;text-align:center;visibility:hidden;will-change:transform";
  const px = (w.px ?? (w.art === "leise" ? 84 : 150)) * E;
  el.innerHTML = w.text.map((z) => `<div style="white-space:nowrap">${z.replace(/\*(.+?)\*/g, "<b>$1</b>").replace(/_(.+?)_/g, '<span class="blau">$1</span>')}</div>`).join("");
  Object.assign(el.style, { fontSize: `${px}px`, lineHeight: w.art === "leise" ? 1.22 : .98, top: `${(w.y ?? .5) * H}px`, fontWeight: w.art === "leise" ? 300 : 600, letterSpacing: w.art === "leise" ? "-.03em" : "-.055em", color: "#fff", textShadow: `0 ${4 * E}px ${50 * E}px rgba(0,0,0,.65), 0 0 ${14 * E}px rgba(0,0,0,.35)` });
  el.querySelectorAll("b").forEach((b) => { b.style.fontWeight = 600; });
  $("saetze").append(el); return { ...w, el };
});
function worte(t) {
  for (const w of WORTE) {
    if (t < w.ab || t >= w.bis) { w.el.style.visibility = "hidden"; continue; }
    w.el.style.visibility = "visible"; const u = t - w.ab, r = w.bis - t;
    if (w.art === "leise") {
      const k = sanft(klemme(u / .55)), o = klemme(r / .25);
      w.el.style.opacity = k * o; w.el.style.filter = k < 1 ? `blur(${(1 - k) * 12 * E}px)` : "none";
      w.el.style.transform = `translateY(-50%) scale(${1 + u * .012})`;
    } else {
      const k = raus(klemme(u / .28));
      w.el.style.opacity = klemme(u / .05) * (w.hart ? 1 : klemme(r / .12)); w.el.style.filter = k < .9 ? `blur(${(1 - k) * 16 * E}px)` : "none";
      w.el.style.transform = `translateY(-50%) scale(${mix(1.55, 1, k) + u * .03})`;
    }
  }
}

const TELE = (PLAN.telefone ?? []).map((p) => {
  const tel = telefon(), i = p.lang ? null : tel.ebene(p.bild), roll = p.lang ? tel.lang(p.bild, p.lang) : null;
  tel.status(p.uhr ?? "18:20"); return { ...p, tel, roll, i };
});
function telefone(t) {
  let da = 0;
  for (const p of TELE) {
    const an = t >= p.ab && t < p.bis; if (!an) { stellen(p.tel, [0, 0, 1], 0); continue; }
    const u = t - p.ab, d = p.bis - p.ab, k = p.sanft ? raus(klemme(u / .9)) : raus(klemme(u / .42)), s = p.seite ?? 1, weg = p.sanft ? rein(klemme((u - d + .35) / .35)) : 0;
    const gross = (p.gross ?? 1.95), y = (p.y ?? .5) - .5;
    stellen(p.tel, [s * (1 - k) * W * .5, H * y + (1 - k) * H * .12 + weg * H * .2, gross * (mix(.8, 1, k) + u * .018), 5 - u * 1.5, -s * (mix(58, 13, k) - u * 5), s * mix(9, 2.2, k)], klemme(u / .06) * (1 - weg));
    if (p.roll) p.roll(mix(p.von ?? 0, p.nach ?? 0, sanft(klemme((u - .15) / Math.max(.3, d - .3)))));
    da = Math.max(da, klemme(u / .08) * (1 - weg));
  }
  return da;
}

async function malen(t) {
  const S = PLAN.szenen, j = S.findIndex((s) => t >= s.ab && t < s.bis); lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.globalAlpha = 1; lctx.globalCompositeOperation = "source-over"; lctx.filter = "none";
  lctx.fillStyle = "#050608"; lctx.fillRect(0, 0, W, H);
  if (j < 0) return 0;
  const zeichne = async (s, alpha, scharf) => {
    /* Die Szene laeuft ab ihrer Blende, nicht erst ab dem Schnitt: sonst springt sie nach
       der Blende auf ihren Anfang zurueck. Gezaehlt wird in ganzen Bildern, damit jeder
       Schritt gleich gross ist. `weich` mischt zwei Nachbarn, nur hinter dem iPhone, wo
       alles unscharf ist. kino/pruefen.cjs haelt fest, dass nichts doppelt laeuft. */
    const ab = s.ab - (s.blende ?? 0), u = t - ab, k = Math.round(t * 24) - Math.ceil(ab * 24 - 1e-6), pos = Math.round((s.von ?? 0) * 48) + 1 + Math.max(0, k) * (s.tempo ?? 1) * 2;
    const bild1 = await rahmen(s.clip, Math.floor(pos + 1e-6)), rest = pos - Math.floor(pos + 1e-6), bild2 = s.weich && rest > .01 ? await rahmen(s.clip, Math.floor(pos) + 1) : null;
    const [z0, z1] = s.zoom ?? [1.02, 1.07], ruck = (PLAN.stoesse ?? []).reduce((a, [z, g]) => a + g * abkl(t, z, 8), 0);
    const zo = mix(z0, z1, klemme(u / (s.bis - ab))) * (1 + ruck * .05), [hx, hy] = hand(t, s.ab), rx = ruck * 12 * Math.sin(t * 23), ry = ruck * 12 * Math.cos(t * 19) /* langsam genug fuer 24 Bilder je Sekunde, schneller springt es hin und her */;
    const wurf = s.wucht ? abkl(t, s.ab, 11) * s.wucht : 0;
    const drauf = (m, a, bild = bild1) => { lctx.globalAlpha = a; const b = W * m * zo, h = H * m * zo, fx = s.fx ?? .5, fy = s.fy ?? .5; lctx.drawImage(bild, (W - b) * fx + (hx + rx) * E, (H - h) * fy + (hy + ry) * E, b, h); };
    lctx.filter = scharf > 0 ? `blur(${scharf * 26 * E}px) brightness(${1 - scharf * .5}) saturate(${1 - scharf * .2})` : "none";
    drauf(scharf > 0 ? 1.08 : 1, alpha); if (bild2) drauf(scharf > 0 ? 1.08 : 1, alpha * rest, bild2);
    if (wurf > .04) for (let q = 1; q <= 6; q++) drauf(1 + wurf * .045 * q, alpha * .3 * (1 - q / 9));
    lctx.globalAlpha = 1; lctx.filter = "none";
  };
  const tiefe = window.TELDA ?? 0, s = S[j];
  await zeichne(s, 1, tiefe);
  const n = S[j + 1]; if (n?.blende && t > n.ab - n.blende) { lctx.globalAlpha = 1; const a = sanft(1 - (n.ab - t) / n.blende); await zeichne(n, a, tiefe); }
  return 1;
}

ctaWort.textContent = PLAN.ende.knopf ?? "3 Tage kostenlos testen"; reihe.children[1].textContent = PLAN.ende.unter ?? "Jetzt im App Store";
const raus1 = document.createElement("div"); raus1.style.cssText = `left:0;right:0;top:${H * .2}px;text-align:center;font-weight:600;letter-spacing:-.05em;line-height:1;font-size:${210 * E}px;color:#fff;visibility:hidden;text-shadow:0 0 ${70 * E}px rgba(150,216,240,.45)`; raus1.textContent = PLAN.ende.ruf ?? ""; $("buehne").insertBefore(raus1, blitz);

async function zeige(t) {
  sctx.clearRect(0, 0, W, H); window.TELDA = telefone(t); await malen(t); worte(t);
  const ab = PLAN.ende.ab, imEnde = t >= ab - (PLAN.ende.vor ?? 1.6);
  if (imEnde) schluss(t, ab, { vor: PLAN.ende.vor ?? 1.6 }); else { zeigen(marke, 0); claim.style.opacity = 0; [...reihe.children].forEach((e) => { e.style.opacity = 0; }); }
  if (PLAN.ende.ruf) { const u = t - PLAN.ende.rufAb; raus1.style.visibility = u >= 0 ? "visible" : "hidden"; const k = raus(klemme(u / .3)); raus1.style.opacity = klemme(u / .05); raus1.style.transform = `scale(${mix(1.7, 1, k) + Math.max(0, u) * .006})`; raus1.style.filter = k < .9 ? `blur(${(1 - k) * 18 * E}px)` : "none"; }
  // Der Schatten unter der Schrift kommt und geht mit ihr, sonst springt die Helligkeit
  const dunkel = imEnde ? 0 : Math.max(0, ...WORTE.filter((w) => !w.frei && t >= w.ab - .35 && t < w.bis + .2).map((w) => (w.hart ? .9 : .7) * sanft(klemme((t - w.ab + .35) / .6)) * (w.hart ? 1 : klemme((w.bis + .2 - t) / .4))));
  schatten.style.background = "linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.34) 50%,rgba(0,0,0,.14))"; schatten.style.opacity = dunkel;
  let h = 0; for (const [z, g = 1] of PLAN.blitze ?? []) h = Math.max(h, g * abkl(t, z, 10)); blitz.style.visibility = h > .01 ? "visible" : "hidden"; blitz.style.opacity = h; blitz.style.background = "#eef8fd";
  const aus = Math.max(t < (PLAN.auf ?? .4) ? 1 - t / (PLAN.auf ?? .4) : 0, klemme((t - PLAN.dauer + .5) / .5), ...(PLAN.schwarz ?? []).map(([a, b]) => (t >= a && t < b ? 1 : 0)));
  $("blende").style.background = "#050608"; zeigen($("blende"), aus); $("buehne").style.transform = "none";
}
spielen(PLAN.dauer, zeige);
