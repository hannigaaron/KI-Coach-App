/* Haelt ein Film an oder zeigt er etwas doppelt? Prueft kinoplan.js gegen die Laengen der
   Szenen: jede Stelle nur einmal, nur vorwaerts, nie ueber das Ende, immer ganze Schritte. */
const fs = require("fs"), path = require("path"), D = path.join(__dirname, ".."), window = {};
eval(fs.readFileSync(path.join(D, "aus/kino/laenge.js"), "utf8"));
const KINO = new Function(fs.readFileSync(path.join(D, "kinoplan.js"), "utf8") + ";return KINO")(); let fehler = 0;
const sag = (...x) => { fehler++; console.log("FEHLER", ...x); };
for (const [film, P] of Object.entries(KINO)) {
  const je = {};
  P.szenen.forEach((s, i) => {
    const ab = s.ab - (s.blende ?? 0), tempo = s.tempo ?? 1, halb = s.clip === "c-kueche2" ? 2 : 1, a = Math.round((s.von ?? 0) * 48) + 1, e = a + (Math.ceil(s.bis * 24 - 1e-6) - 1 - Math.ceil(ab * 24 - 1e-6)) * tempo * 2;
    if (!window.KINO_LAENGE[s.clip]) return sag(film, s.ab, s.clip, "fehlt");
    if (!s.weich && !Number.isInteger(tempo * 2)) sag(film, s.ab, s.clip, "Tempo", tempo, "ruckelt");
    if (e > window.KINO_LAENGE[s.clip]) sag(film, s.ab, s.clip, "laeuft ueber das Ende", e, ">", window.KINO_LAENGE[s.clip]);
    const clip = s.clip.replace("kueche2", "kueche"), r = [a / halb, e / halb];
    for (const q of je[clip] ?? []) if (r[0] < q[1] - (s.blende ? 20 : 0) && q[0] < r[1]) sag(film, s.ab, clip, "laeuft doppelt:", r, "und", q);
    (je[clip] ??= []).push(r);
    const v = P.szenen[i - 1]; if (v?.clip === s.clip && s.wucht && !(s.zoom || v.zoom) && s.ab === v.bis && !P.telefone.some((p) => p.ab === s.ab)) sag(film, s.ab, clip, "zweimal hintereinander");
  });
}
console.log(fehler ? `${fehler} Fehler` : "Schnitt sauber: nichts doppelt, kein Halt, kein Sprung zurueck"); process.exit(fehler ? 1 : 0);
