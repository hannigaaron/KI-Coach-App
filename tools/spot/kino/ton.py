"""Mischt Musik, Sprecher, Ton der Szenen und Schlaege zu aus/kino/ton-<film>.wav.
   uv run --no-project --with numpy --with scipy python kino/ton.py launch [stimme]"""
import json, subprocess, sys, os, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; HIER = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(HIER, "../aus/kino/")
film, stimme = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else "aaron")
P = json.load(open(os.path.join(HIER, "ton.json")))[film]
def lade(f, af=None):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", M + f, *(["-af", af] if af else []), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2).astype(np.float64)
N = int(P["dauer"] * SR); rng = np.random.default_rng(3)
def setz(spur, x, t, g=1.0):
    a = int(t * SR); x = x[max(0, -a):]; a = max(0, a); n = min(len(x), N - a)
    if n > 0: spur[a:a + n] += x[:n] * g
def tief(x, f): return sosfilt(butter(4, f, "low", fs=SR, output="sos"), x, axis=0)
def hoch(x, f): return sosfilt(butter(4, f, "high", fs=SR, output="sos"), x, axis=0)
def hall(x, sek, dunkel=5000):
    n = int(sek * SR); k = tief(rng.standard_normal((n, 2)), dunkel) * np.exp(-np.linspace(0, 6.9, n))[:, None]; k /= np.sqrt((k ** 2).sum(0))
    return np.stack([fftconvolve(x[:, i], k[:, i]) for i in (0, 1)], 1)
def einschlag(g=1.0, sek=3.2):
    t = np.arange(int(sek * SR)) / SR; f = 34 + 70 * np.exp(-t * 9); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.9)
    k = tief(rng.standard_normal(len(t)), 900) * np.exp(-t * 16) * 1.6; x = np.tanh((s * 1.5 + k) * 1.3)[:, None] * np.ones((1, 2))
    h = hall(x[: SR // 2], 2.6, 2500) * .35; y = np.zeros((max(len(x), len(h)), 2)); y[:len(x)] += x; y[:len(h)] += h; return y * g
def anstieg(sek):
    t = np.linspace(0, 1, int(sek * SR)); r = rng.standard_normal((len(t), 2)); y = np.zeros_like(r)
    for i, (a, b) in enumerate([(200, 700), (700, 2400), (2400, 9000)]):
        y += sosfilt(butter(2, [a, b], "band", fs=SR, output="sos"), r, axis=0) * np.clip(t * 3 - i, 0, 1)[:, None]
    ton = np.sin(2 * np.pi * np.cumsum(90 * 2 ** (t * 2.6)) / SR)[:, None] * .22
    return (y * .5 + ton) * (t ** 2.4)[:, None]
def wisch(sek=.42):
    t = np.linspace(0, 1, int(sek * SR)); r = sosfilt(butter(2, [500, 5200], "band", fs=SR, output="sos"), rng.standard_normal((len(t), 2)), axis=0)
    p = np.stack([1 - t * .7, .3 + t * .7], 1); return r * (np.sin(np.pi * t ** 1.5) ** 2)[:, None] * p
musik, rest, wort = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
for m in P["musik"]:
    x = lade(m["datei"]); a, b = m.get("von", 0), m.get("bis", len(x) / SR); x = x[int(a * SR):int(b * SR)].copy()
    ein, aus = int(m.get("ein", .005) * SR), int(m.get("aus", .03) * SR); x[:ein] *= np.linspace(0, 1, ein)[:, None]; x[-aus:] *= np.linspace(1, 0, aus)[:, None]
    if "kurve" in m: k = np.array(m["kurve"]); x *= np.interp(np.arange(len(x)) / SR, k[:, 0], k[:, 1])[:, None]
    setz(musik, x, m["ab"], m.get("g", 1))
for s in P.get("szenen", []): # echter Ton aus den Szenen
    x = lade(s["datei"])[int(s["von"] * SR):int((s["von"] + s["sek"]) * SR)].copy(); r = int(.03 * SR); x[:r] *= np.linspace(0, 1, r)[:, None]; x[-r * 3:] *= np.linspace(1, 0, r * 3)[:, None]; setz(rest, x, s["ab"], s.get("g", .6))
for t, g in P.get("schlaege", []): setz(rest, einschlag(g), t)
for t, sek, g in P.get("anstiege", []): setz(rest, anstieg(sek), t - sek, g)
for t, g in P.get("wische", []): setz(rest, wisch(), t - .24, g)
zeiten = {}
for i, w in enumerate([] if stimme == "ohne" else P["worte"]): # ohne: nur Musik und Effekte, gesprochen wird spaeter
    f = f"v-{stimme}-{film}-{i}.mp3"
    if not os.path.exists(M + f): print("FEHLT", f); continue
    x = lade(f, "silenceremove=start_periods=1:start_threshold=-45dB,highpass=f=70,equalizer=f=140:t=q:w=1:g=3,equalizer=f=3600:t=q:w=1.2:g=2.5,acompressor=threshold=-22dB:ratio=3.5:attack=5:release=90:makeup=3dB")
    x /= np.abs(x).max() + 1e-9; zeiten[i] = round(len(x) / SR, 2); setz(wort, x, w["ab"], .8 * w.get("g", 1)); setz(rest, hall(hoch(x, 250), P.get("raum", 1.9), 4200), w["ab"] + .03, P.get("hallmenge", .13))
e = np.abs(wort).max(1); k = int(.03 * SR); e = np.convolve(e, np.ones(k) / k, "same"); an = (e > .03).astype(float); k = int(.16 * SR); an = np.convolve(an, np.ones(k) / k, "same")
musik *= (1 - an * P.get("ducken", .5))[:, None]
y = musik * P.get("m", .85) + rest * P.get("r", .7) + wort * 1.05
y = np.tanh(y * .95) ; f = int(.4 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None]
import wave; z = wave.open(M + f"ton-{film}.wav", "wb"); z.setnchannels(2); z.setsampwidth(2); z.setframerate(SR); z.writeframes((np.clip(y / max(1, np.abs(y).max()), -1, 1) * 32000).astype("<i2").tobytes()); z.close()
print(film, "Laengen der Saetze", zeiten)
