/* Die Geräte für daevo.de: 40 Bilder einer Drehung und je ein iPhone in Morgen- und Abendlicht. node web4.cjs > web.json, dann geraet.py */
const n = 40, sanft = (t) => t * t * (3 - 2 * t);
const dreh = Array.from({ length: n }, (_, i) => { const t = sanft(i / (n - 1));
  return { name: `dreh-${String(i).padStart(2, "0")}`, ton: [.35, .75, 1], mass: [760, 1000], kamera: { ort: [0, 0, 52] },
    geraete: [{ bild: "neu-ring", ort: [0, 0, 0], dreh: [-16 + 16 * t, -74 + 62 * t, -14 + 9 * t], gross: 1.62 }] }; });
const eins = (name, bild, ton, d) => ({ name, ton, mass: [760, 1000], kamera: { ort: [0, 0, 52] }, geraete: [{ bild, ort: [0, 0, 0], dreh: d, gross: 1.62 }] });
console.log(JSON.stringify([...dreh, eins("web-morgen", "neu-morgen-3", [1, .7, .4], [-3, -18, -5]), eins("web-abend", "neu-abend", [.6, .5, 1], [-3, 18, 5])]));
