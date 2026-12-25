/* Die Geräte für daevo.de: 26 Bilder einer Drehung für den Start, dazu je ein iPhone für Essen, Training, Kopf und Schlaf.
   node web4.cjs > web.json, dann geraet.py web.json aus/web */
const n = 26, sanft = (t) => t * t * (3 - 2 * t), basis = { mass: [1140, 1500], kamera: { ort: [0, 0, 52] } };
const dreh = Array.from({ length: n }, (_, i) => { const t = sanft(i / (n - 1));
  return { ...basis, name: `dreh-${String(i).padStart(2, "0")}`, ton: [.35, .75, 1],
    geraete: [{ bild: "neu-ring", ort: [0, 0, 0], dreh: [-10 + 10 * t, -46 + 56 * t, -13 + 17 * t], gross: 1.62 }] }; });
const eins = (name, bild, ton, d) => ({ ...basis, name, ton, geraete: [{ bild, ort: [0, 0, 0], dreh: d, gross: 1.62 }] });
console.log(JSON.stringify([
  eins("web-essen", "neu-rezepte", [1, .75, .5], [-3, -18, -5]), eins("web-training", "bereitschaft", [.35, 1, .7], [-3, 18, 5]),
  eins("web-kopf", "chat-aufgaben", [.35, .75, 1], [-3, -18, -5]), eins("web-schlaf", "neu-abend", [.6, .5, 1], [-3, 18, 5]),
  ...dreh]));
