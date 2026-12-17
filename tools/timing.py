#!/usr/bin/env python3
"""Wort-Zeitstempel + Sprecher + Mundkurve -> work/words.json, work/phrases.json, work/mouth.json

Usage: python3 tools/timing.py projects/<slug>/work/voice.mp3 [projects/<slug>/script.txt] [--whisper] [--model small]

Quelle der Zeiten:
  1. work/segments.json von tts.py mit Zeichen-Zeitstempeln von ElevenLabs (genau, kein Whisper nötig)
  2. sonst faster-whisper (language="de", Skript als initial_prompt), danach Ausrichtung auf die
     Skript-Wörter (difflib), damit Untertitel die Original-Schreibweise zeigen. --whisper erzwingt das.
Sprecher: jedes Wort bekommt "sp" (cast-ID oder "erzaehler"): aus segments.json (Zeit) oder aus dem Skript.

words.json:   [{w, s, e, i, sp}]   (scene.json referenziert Wörter über "word": i)
phrases.json: Dauer, Frames, Sätze mit Start/Ende/Sprecher (Grundlage für die Shot-Planung)
mouth.json:   {"fps": 30, "levels": "0012321..."}  Mundöffnung 0-3 pro Frame (Lautstärke, je Abschnitt
              normiert). Die Engine öffnet damit den Mund der Figur, die gerade spricht.
Audio-Tags wie [thoughtful] und Sprecher-Marken [Name]: werden nicht als Wörter gezählt.
"""
import json, os, re, sys, difflib, subprocess, array
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script_parse import segments, words as seg_words, NARRATOR

FPS = 30
args = [a for a in sys.argv[1:] if not a.startswith("--") and sys.argv[sys.argv.index(a) - 1] not in ("--model", "--compute")]
opt = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
audio = args[0]
work = os.path.dirname(os.path.abspath(audio))
proj = os.path.dirname(work)
script_path = args[1] if len(args) > 1 else os.path.join(proj, "script.txt")
script = open(script_path, encoding="utf-8").read() if os.path.exists(script_path) else ""
spath = os.path.join(proj, "scene.json")
cast = json.load(open(spath, encoding="utf-8")).get("cast", {}) if os.path.exists(spath) else {}
segp = os.path.join(work, "segments.json")
SEG = json.load(open(segp, encoding="utf-8"))["segments"] if os.path.exists(segp) else None

# Skript-Wörter mit Sprecher
SW = []
for s in segments(script, cast) if script else []:
    SW += [(w, s["sp"]) for w in seg_words(s["text"])]

W = []
if SEG and all("align" in s for s in SEG) and "--whisper" not in sys.argv:
    src = "ElevenLabs-Zeitstempel"
    for s in SEG:
        a = s["align"]; depth = 0; cur = None
        for ch, cs, ce in zip(a["chars"], a["s"], a["e"]):
            if ch == "[": depth += 1
            if depth or ch.isspace():
                if cur: W.append(cur); cur = None
            else:
                if cur is None: cur = {"w": "", "s": cs, "e": ce, "sp": s["sp"]}
                cur["w"] += ch; cur["e"] = ce
            if ch == "]": depth = max(0, depth - 1)
        if cur: W.append(cur)
    W = [w for w in W if re.search(r"\w", w["w"])]
else:
    src = "Whisper"
    from faster_whisper import WhisperModel
    clean = " ".join(w for w, _ in SW)
    model = WhisperModel(opt("--model", "small"), compute_type=opt("--compute", "int8"))
    segs, info = model.transcribe(audio, language="de", word_timestamps=True, initial_prompt=clean[:800] or None, vad_filter=False)
    W = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3), "sp": NARRATOR} for s in segs for w in s.words if w.word.strip()]
    norm = lambda t: re.sub(r"[^\wäöüß]", "", t.lower())
    if SW:
        sm = difflib.SequenceMatcher(a=[norm(x["w"]) for x in W], b=[norm(x) for x, _ in SW], autojunk=False)
        for tag, i1, i2, j1, j2 in sm.get_opcodes():
            if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
                for k in range(i2 - i1): W[i1 + k]["w"], W[i1 + k]["sp"] = SW[j1 + k]
    if SEG:   # Sprecher sicherer über die Zeit
        for w in W:
            m = (w["s"] + w["e"]) / 2
            hit = next((s for s in SEG if s["s"] - 0.05 <= m <= s["e"] + 0.05), None)
            if hit: w["sp"] = hit["sp"]
for i, w in enumerate(W):
    w["i"] = i; w["s"] = round(w["s"], 3); w["e"] = round(w["e"], 3)

dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio],
                           capture_output=True, text=True).stdout)

# Sätze (auch bei Sprecherwechsel trennen)
phr, cur = [], []
def flush():
    global cur
    if cur: phr.append({"text": " ".join(x["w"] for x in cur), "sp": cur[0]["sp"], "s": cur[0]["s"], "e": cur[-1]["e"], "w0": cur[0]["i"], "w1": cur[-1]["i"]})
    cur = []
for w in W:
    if cur and w["sp"] != cur[-1]["sp"]: flush()
    cur.append(w)
    if re.search(r"[.!?:;]$", w["w"]) or (re.search(r",$", w["w"]) and len(cur) > 6): flush()
flush()

# Mundkurve: RMS pro Frame, je Abschnitt (oder global) auf das 90%-Perzentil normiert
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True).stdout
smp = array.array("h", pcm); hop = 16000 // FPS
rms = [(sum(x * x for x in smp[k:k + hop]) / hop) ** 0.5 if k + hop <= len(smp) else 0 for k in range(0, len(smp), hop)]
ranges = [(int(s["s"] * FPS), int(s["e"] * FPS) + 1) for s in SEG] if SEG else [(0, len(rms))]
lv = [0] * len(rms)
for a, b in ranges:
    part = sorted(rms[a:b]) or [1]
    ref = part[int(len(part) * 0.9)] or 1
    for k in range(a, min(b, len(rms))):
        r = rms[k] / ref
        lv[k] = 0 if r < 0.12 else 1 if r < 0.4 else 2 if r < 0.75 else 3
json.dump({"fps": FPS, "levels": "".join(map(str, lv))}, open(os.path.join(work, "mouth.json"), "w"))

json.dump(W, open(os.path.join(work, "words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
json.dump({"duration": dur, "frames30": int(round(dur * FPS)), "words": len(W), "wps": round(len(W) / max(dur, 0.1), 2),
           "speakers": sorted({w["sp"] for w in W}), "phrases": phr},
          open(os.path.join(work, "phrases.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(W)} Wörter ({src}), {dur:.1f} s, {len(W) / max(dur, 0.1):.2f} Wörter/s -> {work}")
for p in phr[:10]: print(f"  {p['s']:7.2f}-{p['e']:7.2f}  w{p['w0']}-{p['w1']}  {p['sp']:<10} {p['text'][:80]}")
