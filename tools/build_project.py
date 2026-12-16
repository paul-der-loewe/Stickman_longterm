#!/usr/bin/env python3
"""Baut aus projects/<slug>/scene.json ein renderfertiges Web-Paket projects/<slug>/web/.

Usage: python3 tools/build_project.py projects/<slug>

scene.json (von Claude geschrieben) benutzt Sekunden oder Wort-Indizes, die Engine rechnet in Frames:
  - "t": Sekunden (absolut), "word": Wort-Index in work/words.json  ->  "f": Frame
  - Shots: Start per "t"/"word"; das Ende ist der Start des naechsten Shots (letzter Shot: Ende der Tonspur / "duration")
  - "dur", "talk" in Beats/FX: Sekunden -> Frames; Actor "from"/"until": Sekunden -> Frames
  - "kicks", "flash": Liste aus Sekunden oder {"word": i}
Kopiert engine/web, baut toon.js (toonbase + Figuren + optionale <slug>_cast.js) und schreibt web/scene.js.
"""
import json, os, sys, shutil, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
proj = os.path.abspath(sys.argv[1])
S = json.load(open(os.path.join(proj, "scene.json"), encoding="utf-8"))
fps = S.get("fps", 30)
wpath = os.path.join(proj, "work", "words.json")
words = json.load(open(wpath, encoding="utf-8")) if os.path.exists(wpath) else []
ppath = os.path.join(proj, "work", "phrases.json")
duration = S.get("duration") or (json.load(open(ppath))["duration"] if os.path.exists(ppath) else None)
if duration is None: sys.exit("scene.json braucht 'duration' (Sekunden), solange es keine Tonspur gibt")

def sec(o):
    if isinstance(o, (int, float)): return float(o)
    if "word" in o:
        i = o["word"]
        if i >= len(words): sys.exit(f"Wort-Index {i} existiert nicht ({len(words)} Woerter)")
        return words[i]["s"] + o.get("dt", 0)
    return float(o["t"])
fr = lambda s: int(round(s * fps))

def conv(o):
    """converts t/w -> f, dur/talk seconds -> frames (in place, recursively in beats/fx)"""
    if "t" in o or "word" in o: o["f"] = fr(sec(o)); o.pop("t", None); o.pop("word", None); o.pop("dt", None)
    for k in ("dur", "talk"):
        if k in o: o[k] = fr(o[k])
    return o

shots = S["shots"]
starts = [fr(sec(s)) for s in shots]
total = fr(duration)
for i, s in enumerate(shots):
    s["a"] = starts[i]; s["b"] = (starts[i + 1] - 1) if i + 1 < len(shots) else total - 1
    for k in ("t", "word", "dt"): s.pop(k, None)
    for A in s.get("actors", []):
        for b in A.get("beats", []): conv(b)
        for k in ("from", "until"):
            if k in A: A[k] = fr(sec(A[k]))
    for e in s.get("fx", []): conv(e)
    for k in ("kicks", "flash"):
        if k in s: s[k] = [fr(sec(x)) for x in s[k]]
    if s["b"] < s["a"]: sys.exit(f"Shot {s.get('id')} hat keine Laenge (Startzeiten pruefen)")
scene = {"fps": fps, "width": S.get("width", 1920), "height": S.get("height", 1080), "frames": total, "cast": S.get("cast", {}), "shots": shots}

web = os.path.join(proj, "web")
if os.path.exists(web): shutil.rmtree(web)
shutil.copytree(os.path.join(ROOT, "engine", "web"), web)
os.makedirs(os.path.join(web, "fonts"), exist_ok=True)
shutil.copy(os.path.join(ROOT, "tools", "fonts", "LilitaOne.ttf"), os.path.join(web, "fonts"))
parts = [open(os.path.join(ROOT, "engine", "web", "toonbase.js"), encoding="utf-8").read(),
         open(os.path.join(ROOT, "engine", "characters", "rick.js"), encoding="utf-8").read(),
         open(os.path.join(ROOT, "engine", "characters", "rick_ext.js"), encoding="utf-8").read()]
for cast in glob.glob(os.path.join(proj, "*_cast.js")): parts.append(open(cast, encoding="utf-8").read())
open(os.path.join(web, "toon.js"), "w", encoding="utf-8").write("\n".join(parts))
open(os.path.join(web, "scene.js"), "w", encoding="utf-8").write("export default " + json.dumps(scene, ensure_ascii=False) + ";\n")
print(f"{os.path.relpath(web, ROOT)}: {len(shots)} Shots, {total} Frames ({total / fps:.1f} s)")
for s in shots: print(f"  {s.get('id', '?'):<16} f{s['a']:>5}-{s['b']:<5} {s['set']:<8} {s.get('cam', {}).get('type', '-')}")
