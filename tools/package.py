#!/usr/bin/env python3
"""Stellt das Render-Paket fuer den PC zusammen: projects/<slug>/package/

Usage: python3 tools/package.py projects/<slug> [--name Titel_ohne_Leerzeichen]
Inhalt: web/ (fertig gebaut), render_pc.mjs, RENDER.bat (LAST/NAME gesetzt), captions.ass, mix.wav, fonts/, package.json.
Danach den Ordner package/ auf den PC kopieren (z. B. <Projekte>\\<Projekt>\\Claude\\) und RENDER.bat doppelklicken.
"""
import json, os, re, shutil, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
proj = os.path.abspath(sys.argv[1]); slug = os.path.basename(proj)
name = sys.argv[sys.argv.index("--name") + 1] if "--name" in sys.argv else slug
web = os.path.join(proj, "web"); work = os.path.join(proj, "work"); pk = os.path.join(proj, "package")
if not os.path.exists(os.path.join(web, "scene.js")): sys.exit("Erst bauen: python3 tools/build_project.py " + sys.argv[1])
total = int(re.search(r'"frames": (\d+)', open(os.path.join(web, "scene.js"), encoding="utf-8").read()).group(1))
for need in ("captions.ass", "mix.wav"):
    if not os.path.exists(os.path.join(work, need)): print("WARNUNG: work/" + need + " fehlt")
if os.path.exists(pk): shutil.rmtree(pk)
shutil.copytree(web, os.path.join(pk, "web"))
shutil.copy(os.path.join(ROOT, "tools", "pc", "render_pc.mjs"), pk)
bat = open(os.path.join(ROOT, "tools", "pc", "RENDER.bat"), encoding="utf-8").read().replace("__LAST__", str(total - 1)).replace("__NAME__", name)
open(os.path.join(pk, "RENDER.bat"), "w", encoding="utf-8", newline="\r\n").write(bat)
os.makedirs(os.path.join(pk, "fonts"), exist_ok=True); shutil.copy(os.path.join(ROOT, "tools", "fonts", "LilitaOne.ttf"), os.path.join(pk, "fonts"))
for f in ("captions.ass", "mix.wav"):
    if os.path.exists(os.path.join(work, f)): shutil.copy(os.path.join(work, f), pk)
json.dump({"name": "stickman-render", "private": True, "type": "module"}, open(os.path.join(pk, "package.json"), "w"))
print(f"Paket: {os.path.relpath(pk, ROOT)}  ({total} Frames = {total / 30 / 60:.1f} min, LAST={total - 1}, NAME={name})")
