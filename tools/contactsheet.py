#!/usr/bin/env python3
"""Kontaktbogen: Standbild jedes Shots + gesprochener Satz + Ort/Bauphase.

Aufruf:  python3 tools/contactsheet.py projects/<slug>
Vorher:  node tools/render.mjs projects/<slug> projects/<slug>/stills mid 0.5
Ergebnis: projects/<slug>/kontaktbogen/teil01.jpg ... (24 Bilder je Blatt)
"""
import glob, json, math, os, sys
from PIL import Image, ImageDraw, ImageFont

proj = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else sys.exit(__doc__)
t = open(os.path.join(proj, "web", "scene.js"), encoding="utf-8").read()
built, _ = json.JSONDecoder().raw_decode(t[t.index("{"):])
S = json.load(open(os.path.join(proj, "scene.json"), encoding="utf-8"))
P = json.load(open(os.path.join(proj, "work", "phrases.json"), encoding="utf-8"))["phrases"]
names = S.get("story", {}).get("stageNames", {})
ph = {w: i for i, p in enumerate(P) for w in range(p["w0"], p["w1"] + 1)}
try: F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
except OSError: F = ImageFont.load_default()
out = os.path.join(proj, "kontaktbogen"); os.makedirs(out, exist_ok=True)
for f in glob.glob(os.path.join(out, "*.jpg")): os.remove(f)
W, H, cols, per, ims = 480, 270, 4, 24, []
for k, s in enumerate(built["shots"]):
    m = math.floor((s["a"] + s["b"]) / 2 + 0.5)   # wie Math.round in render.mjs
    im = Image.open(os.path.join(proj, "stills", f"f{m:05d}.jpg")).resize((W, H)); d = ImageDraw.Draw(im)
    src = S["shots"][k]; i = ph.get(src["word"], 0); st = src.get("stage")
    where = " · Keller Kaiser" if src.get("altKeller") else (" · Keller, Regal vor dem Gang" if src.get("hideHole") else " · Keller" + (", Gang offen" if (st or 0) >= 1 else "")) if src.get("room") == "keller" else f" · {names.get(str(st), st)}" if st is not None else ""
    d.rectangle([0, 0, W, 38], fill=(0, 0, 0)); d.text((5, 3), f"{k + 1} · {s['id']}{where}", fill=(255, 210, 58), font=F)
    d.text((5, 20), P[i]["text"][:62], fill="white", font=F); ims.append(im)
for part in range(0, len(ims), per):
    sub = ims[part:part + per]; sheet = Image.new("RGB", (cols * W, ((len(sub) + cols - 1) // cols) * H), "black")
    for j, im in enumerate(sub): sheet.paste(im, ((j % cols) * W, (j // cols) * H))
    sheet.save(os.path.join(out, f"teil{part // per + 1:02d}.jpg"), quality=82)
print(f"{len(ims)} Bilder -> {out}/teil01..{(len(ims) - 1) // per + 1:02d}.jpg")
