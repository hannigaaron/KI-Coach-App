"""Misst am fertigen Film, ob er haengt oder zurueckspringt. nachsehen.py <film> ...
Haengt: ein Bild gleicht dem davor, obwohl die Szene laeuft. Zurueck: ein Bild gleicht einem,
das mindestens einen halben Sekunde frueher kam, und zwar auch die Bilder danach, der Reihe nach."""
import cv2, sys, os, numpy as np
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../aus/")
for f in sys.argv[1:]:
    c = cv2.VideoCapture(f"{D}daevo-kino-{f}.mp4"); B, Z = [], []
    while True:
        ok, b = c.read()
        if not ok: break
        Z.append(c.get(cv2.CAP_PROP_POS_MSEC)); B.append(cv2.cvtColor(cv2.resize(b, (108, 192), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype(np.float32))
    B = np.array(B); n = len(B); d = np.r_[9, np.abs(np.diff(B, axis=0)).mean((1, 2))]; hell = B.mean((1, 2)) > 12
    halt = [round(i / 24, 2) for i in range(2, n - 2) if hell[i] and d[i] < .12 and d[i] < .3 * min(d[i - 1], d[i + 1])]
    norm = (B - B.mean((1, 2), keepdims=True)) / (B.std((1, 2), keepdims=True) + 1); zur = []
    for i in range(12, n - 6):
        if not hell[i:i + 6].all(): continue
        for j in range(max(0, i - 120), i - 11):
            if np.abs(norm[i] - norm[j]).mean() < .1 and all(np.abs(norm[i + q] - norm[j + q]).mean() < .1 for q in (2, 5)) and np.abs(norm[j:i] - norm[i]).mean((1, 2)).max() > .3: zur.append((round(j / 24, 2), round(i / 24, 2))); break
    luecke = [round(z / 1000, 2) for z, y in zip(Z[1:], np.diff(Z)) if abs(y - 1000 / 24) > 2]
    print(f, n, "Bilder | haengt:", halt or "nein", "| springt zurueck:", zur[:8] or "nein", "| Zeitluecken:", luecke or "keine")
