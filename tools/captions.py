#!/usr/bin/env python3
"""Untertitel (16:9) als .ass aus work/words.json.

Usage: python3 tools/captions.py projects/<slug>/work/words.json projects/<slug>/work/captions.ass [--words 2] [--fix "a=b,c d=cd"]

Look: Lilita One, weiss mit schwarzer Kontur, 1-2 Woerter gleichzeitig, mittig im unteren Drittel (y=880 von 1080),
jedes Wortpaar ploppt in 70 ms von 88 % auf 100 %. Luecken < 0.4 s werden ueberbrueckt (kein Flackern).
Lange Woerter (deutsche Komposita) stehen allein. Nach dem Erzeugen die Woerter gegenlesen (--fix).
"""
import json, sys
src, dst = sys.argv[1], sys.argv[2]
per = int(sys.argv[sys.argv.index("--words") + 1]) if "--words" in sys.argv else 2
fixes = {}
if "--fix" in sys.argv:
    for pair in sys.argv[sys.argv.index("--fix") + 1].split(","):
        a, b = pair.split("="); fixes[a.strip().lower()] = b.strip()
W = json.load(open(src, encoding="utf-8"))
for w in W:
    core = w["w"].strip(".,!?\"'„“:;").lower()
    if core in fixes: w["w"] = w["w"].lower().replace(core, fixes[core])
groups, cur = [], []
for w in W:
    long_word = len(w["w"]) > 11
    if cur and (len(cur) >= per or long_word or len(cur[-1]["w"]) > 11 or cur[-1]["w"][-1:] in ".!?,:;" or w["s"] - cur[-1]["e"] > 0.35):
        groups.append(cur); cur = []
    cur.append(w)
if cur: groups.append(cur)
ts = lambda t: f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"
head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: W,Lilita One,92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,8,3,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = []
for k, g in enumerate(groups):
    s, e = g[0]["s"], g[-1]["e"]
    end = groups[k + 1][0]["s"] if k + 1 < len(groups) and groups[k + 1][0]["s"] - e < 0.4 else e + 0.1
    text = " ".join(x["w"] for x in g).strip(",;:")
    lines.append(f"Dialogue: 0,{ts(s)},{ts(end)},W,,0,0,0,,{{\\pos(960,880)\\fscx88\\fscy88\\t(0,70,\\fscx100\\fscy100)}}{text.upper()}")
open(dst, "w", encoding="utf-8").write(head + "\n".join(lines) + "\n")
print(len(lines), "Untertitel ->", dst)
