"""Hoert die fertige Mischung ab: versteht ein Spracherkenner jeden Satz trotz Musik? hoeren.py <film> ..."""
import sys, os, subprocess, numpy as np
from faster_whisper import WhisperModel
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../aus/kino/"); m = WhisperModel("small", device="cpu", compute_type="int8")
for f in sys.argv[1:]:
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{M}ton-{f}.wav", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    print(f, "|", " / ".join(f"{s.start:.1f} {s.text.strip()}" for s in m.transcribe(a, language="de", vad_filter=False)[0]))
