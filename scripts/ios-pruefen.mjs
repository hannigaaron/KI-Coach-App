#!/usr/bin/env node
// Statische Prüfung des iOS Projekts. Ohne Mac lässt sich nichts kompilieren,
// aber die Fehler, die einen Upload oder den ersten Start kosten, sind meist
// Verdrahtung und keine Syntax: eine Swift Datei, die nicht im Xcode Projekt
// steht, ein Plugin, das nicht angemeldet ist, ein Aufruf aus dem Web an eine
// Methode, die es nicht gibt, eine fehlende Begründung in der Info.plist.
// Das hier ersetzt keinen Build in Xcode.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const IOS = "apps/ios";
const APP = join(IOS, "ios/App/App");
const PROJ = join(IOS, "ios/App/App.xcodeproj/project.pbxproj");
const lies = (p) => readFileSync(p, "utf8");
const fehler = [];
const pruefe = (ok, text) => { if (!ok) fehler.push(text); };

const pbx = lies(PROJ);
const swiftDateien = readdirSync(APP).filter((f) => f.endsWith(".swift"));

// 1. Jede Swift Datei des App Ziels steht im Projekt, sonst wird sie nie gebaut.
for (const f of swiftDateien) pruefe(pbx.includes(f), `${f} liegt im App Ordner, steht aber nicht in project.pbxproj`);

// 2. Version und Build sind bei allen Zielen gleich, sonst lehnt App Store Connect ab.
for (const schluessel of ["MARKETING_VERSION", "CURRENT_PROJECT_VERSION"]) {
  const werte = new Set([...pbx.matchAll(new RegExp(`${schluessel} = ([^;]+);`, "g"))].map((m) => m[1]));
  pruefe(werte.size === 1, `${schluessel} ist nicht überall gleich: ${[...werte].join(", ")}`);
}

// 3. Jedes Plugin ist angemeldet, jsName und Methoden sind eindeutig.
const bridge = lies(join(APP, "DaevoBridge.swift"));
const plugins = {};
for (const f of swiftDateien.filter((x) => x.endsWith("Plugin.swift"))) {
  const q = lies(join(APP, f));
  const klasse = /class (\w+Plugin)\b/.exec(q)?.[1];
  const name = /jsName = "(\w+)"/.exec(q)?.[1];
  if (!klasse || !name) { fehler.push(`${f}: Klasse oder jsName nicht gefunden`); continue; }
  pruefe(bridge.includes(`${klasse}()`), `${klasse} ist in DaevoBridge.swift nicht angemeldet`);
  plugins[name] = new Set([...q.matchAll(/CAPPluginMethod\(name: "(\w+)"/g)].map((m) => m[1]));
  for (const m of plugins[name]) pruefe(new RegExp(`func ${m}\\(`).test(q), `${klasse}: Methode ${m} ist angemeldet, aber nicht geschrieben`);
}
pruefe(new Set(Object.keys(plugins)).size === Object.keys(plugins).length, "jsName doppelt vergeben");

// 4. Jeder Aufruf aus dem Web trifft ein Plugin und eine Methode, die es gibt.
const jsOrdner = "apps/pwa/js";
for (const f of readdirSync(jsOrdner).filter((x) => x.endsWith(".js") && !x.endsWith(".test.js"))) {
  for (const m of lies(join(jsOrdner, f)).matchAll(/nativAufruf\("(\w+)",\s*"(\w+)"/g)) {
    const [, plugin, methode] = m;
    // Eingebaute Plugins von Capacitor liegen nicht im App Ziel.
    if (plugin === "CapacitorHttp") continue;
    if (!plugins[plugin]) fehler.push(`${f}: nativAufruf an Plugin ${plugin}, das es nicht gibt`);
    else if (!plugins[plugin].has(methode)) fehler.push(`${f}: nativAufruf ${plugin}.${methode} ist in Swift nicht angemeldet`);
  }
}

// 5. Info.plist: Begründung für jede Schnittstelle, die der Code benutzt.
const plist = lies(join(APP, "Info.plist"));
const alleSwift = swiftDateien.map((f) => lies(join(APP, f))).join("\n");
const BRAUCHT = [
  [/AVCaptureDevice|AVCaptureSession/, "NSCameraUsageDescription"],
  [/SFSpeechRecognizer|SpeechTranscriber/, "NSSpeechRecognitionUsageDescription"],
  [/AVAudioEngine/, "NSMicrophoneUsageDescription"],
  [/EKEventStore/, "NSCalendarsFullAccessUsageDescription"],
  [/HKHealthStore/, "NSHealthShareUsageDescription"],
  [/CLLocationManager/, "NSLocationWhenInUseUsageDescription"],
  [/CNContactStore/, "NSContactsUsageDescription"],
];
for (const [muster, key] of BRAUCHT) if (muster.test(alleSwift)) pruefe(plist.includes(`<key>${key}</key>`), `Info.plist ohne ${key}`);
const bg = /static let kennung = "([^"]+)"/.exec(lies(join(APP, "KalenderPlugin.swift")))?.[1];
pruefe(!bg || plist.includes(`<string>${bg}</string>`), `Hintergrundaufgabe ${bg} steht nicht in BGTaskSchedulerPermittedIdentifiers`);
pruefe(/ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/.test(plist), "ITSAppUsesNonExemptEncryption fehlt oder ist nicht false");
// Ohne diesen Text beendet iOS die App, sobald jemand im Teilen Blatt "Bild sichern" tippt.
pruefe(/NSPhotoLibraryAddUsageDescription<\/key>\s*<string>[^<]+/.test(plist), "NSPhotoLibraryAddUsageDescription fehlt");

// 6. Entitlements passen zu dem, was der Code anfasst.
const ent = lies(join(APP, "App.entitlements"));
if (/HKHealthStore/.test(alleSwift)) pruefe(ent.includes("com.apple.developer.healthkit"), "HealthKit im Code, aber nicht in App.entitlements");
if (/ASAuthorizationAppleIDProvider/.test(alleSwift)) pruefe(ent.includes("com.apple.developer.applesignin"), "Sign in with Apple im Code, aber nicht in App.entitlements");
const gruppe = /group\.[\w.]+/.exec(ent)?.[0];
const widgetEnt = join(IOS, "widget/daevo Widget/daevo Widget.entitlements");
if (existsSync(widgetEnt)) pruefe(lies(widgetEnt).includes(gruppe ?? "?"), "Widget und App haben nicht dieselbe App Group");

// 7. Datenschutz Manifest vorhanden.
pruefe(existsSync(join(APP, "PrivacyInfo.xcprivacy")), "PrivacyInfo.xcprivacy fehlt");

if (fehler.length) {
  console.log(`iOS: ${fehler.length} Befund(e)`);
  for (const f of fehler.filter(Boolean)) console.log(`  ${f}`);
  process.exit(1);
}
console.log(`iOS: ${swiftDateien.length} Swift Dateien, ${Object.keys(plugins).length} Plugins, Version und Verdrahtung stimmen`);
