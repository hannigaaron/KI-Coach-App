"""Setzt zwischen je zwei Bilder ein gerechnetes: optischer Fluss auf halber Groesse, das
Bild von beiden Seiten zur Mitte gezogen. Wo beide sich nicht einig sind, gilt das naehere
Original, sonst entstehen doppelte Haende. zwischen.py <ordner>: 0001 0002 wird 0001 0003, dazwischen 0002."""
import cv2, sys, os, glob, numpy as np
cv2.setNumThreads(1); d = sys.argv[1]; L = sorted(glob.glob(d + "/r*.jpg")); F = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
def grau(b): return cv2.cvtColor(cv2.resize(b, (540, 960), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
y, x = np.mgrid[0:1920, 0:1080].astype(np.float32); a = cv2.imread(L[0]); ga = grau(a); n = 1
def schreib(b):
    global n; cv2.imwrite(f"{d}/{n:04d}.jpg", b, [cv2.IMWRITE_JPEG_QUALITY, 94]); n += 1
schreib(a)
for p in L[1:]:
    b = cv2.imread(p); gb = grau(b); h = cv2.resize(F.calc(ga, gb, None), (1080, 1920)) * 2; r = cv2.resize(F.calc(gb, ga, None), (1080, 1920)) * 2
    A = cv2.remap(a, x - h[..., 0] * .5, y - h[..., 1] * .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); B = cv2.remap(b, x - r[..., 0] * .5, y - r[..., 1] * .5, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    un = cv2.GaussianBlur(np.abs(A.astype(np.float32) - B).max(2), (0, 0), 5); w = np.clip((un - 18) / 30, 0, 1)[..., None]
    schreib((((A.astype(np.float32) + B) / 2) * (1 - w) + a.astype(np.float32) * w).astype(np.uint8)); schreib(b); a, ga = b, gb
for p in L: os.remove(p)
