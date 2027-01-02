"""Zerlegt eine Aufnahme mit langen Pausen in die Saetze aus ton.json: teilen.py <film> <stimme>.
Geschnitten wird an den laengsten Pausen, eine weniger als Saetze."""
import json, subprocess, sys, os, numpy as np
HIER = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(HIER, "../aus/kino/"); film, st = sys.argv[1:3]
S = json.load(open(os.path.join(HIER, "ton.json")))[film]["worte"]; f = f"{M}v-{st}-{film}.mp3"
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
e = np.sqrt((a[:len(a) // 160 * 160].reshape(-1, 160) ** 2).mean(1)); still = e < .012; p, i = [], 0
while i < len(still):
    if still[i]:
        j = i
        while j < len(still) and still[j]: j += 1
        if i > 0 and j < len(still): p.append((j - i, i, j))
        i = j
    else: i += 1
p = sorted(sorted(p, reverse=True)[:len(S) - 1], key=lambda x: x[1]); g = [0] + [q for _, x, y in p for q in (x, y)] + [len(still)]
print("kuerzeste Schnittpause", min(x[0] for x in p) / 100, "s")
for n in range(len(S)):
    von, bis = max(0, g[2 * n] / 100 - .06), g[2 * n + 1] / 100 + .12
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(von), "-to", str(bis), "-i", f, "-q:a", "2", f"{M}v-{st}-{film}-{n}.mp3"]); print(n, round(bis - von, 2), S[n]["text"])
