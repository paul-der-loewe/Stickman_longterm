#!/usr/bin/env python3
"""Wort-Zeitstempel fuer eine deutsche Sprachaufnahme -> work/words.json + work/phrases.json

Usage: python3 tools/timing.py projects/<slug>/work/voice.mp3 [projects/<slug>/script.txt] [--model small] [--out projects/<slug>/work]

- faster-whisper (mehrsprachiges Modell, language="de"). Das Skript dient als initial_prompt, damit Namen und
  Zahlwoerter so geschrieben werden wie im Skript.
- Danach werden die erkannten Woerter auf die Skript-Woerter ausgerichtet (difflib), damit Untertitel die
  Original-Schreibweise zeigen. Nicht zuordenbare Woerter behalten die Whisper-Schreibweise.
- words.json: [{w, s, e, i}] (i = laufender Index; scene.json referenziert Woerter ueber "word": i).
- phrases.json: Dauer, Frames, Saetze mit Start/Ende (Grundlage fuer die Shot-Planung).
Audio-Tags wie [thoughtful] oder [short pause] im Skript werden ignoriert.
"""
import json, os, re, sys, difflib, subprocess

args = [a for a in sys.argv[1:] if not a.startswith("--")]
opt = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
audio = args[0]; script = open(args[1], encoding="utf-8").read() if len(args) > 1 else ""
out = opt("--out", os.path.dirname(os.path.abspath(audio))); os.makedirs(out, exist_ok=True)
clean = re.sub(r"\[[^\]]*\]", " ", script); clean = re.sub(r"\s+", " ", clean).strip()

from faster_whisper import WhisperModel
model = WhisperModel(opt("--model", "small"), compute_type=opt("--compute", "int8"))
segs, info = model.transcribe(audio, language="de", word_timestamps=True, initial_prompt=clean[:800] or None, vad_filter=False)
W = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in s.words if w.word.strip()]

norm = lambda t: re.sub(r"[^\wäöüß]", "", t.lower())
if clean:
    sw = clean.split(" ")
    sm = difflib.SequenceMatcher(a=[norm(x["w"]) for x in W], b=[norm(x) for x in sw], autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
            for k in range(i2 - i1): W[i1 + k]["w"] = sw[j1 + k]
for i, w in enumerate(W): w["i"] = i

dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio], capture_output=True, text=True).stdout)
phr, cur = [], []
for w in W:
    cur.append(w)
    if re.search(r"[.!?:;]$", w["w"]) or (re.search(r",$", w["w"]) and len(cur) > 6):
        phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"], "w0": cur[0]["i"], "w1": cur[-1]["i"]}); cur = []
if cur: phr.append({"text": " ".join(x["w"] for x in cur), "s": cur[0]["s"], "e": cur[-1]["e"], "w0": cur[0]["i"], "w1": cur[-1]["i"]})
json.dump(W, open(os.path.join(out, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump({"duration": dur, "frames30": int(round(dur * 30)), "words": len(W), "wps": round(len(W) / dur, 2), "phrases": phr},
          open(os.path.join(out, "phrases.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(W)} Woerter, {dur:.1f} s, {len(W) / dur:.2f} Woerter/s -> {out}")
for p in phr[:8]: print(f"  {p['s']:7.2f}-{p['e']:7.2f}  w{p['w0']}-{p['w1']}  {p['text'][:90]}")
