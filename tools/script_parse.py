"""Skript in Sprecher-Abschnitte zerlegen (gemeinsam für tts.py, timing.py, captions.py).

Format von script.txt:
  Normale Zeilen spricht der Erzähler.
  [Figurname]: Kurzer Satz.     <- diese Zeile spricht die Figur (Name = cast-ID oder cast.name)
  Zeilen, die mit # beginnen, sind Notizen (Kapitel-Überschriften) und werden nicht gesprochen.
  Audio-Tags wie [short pause] oder [laughs] dürfen überall stehen. Ein Tag mit Doppelpunkt
  direkt am Zeilenanfang ist immer ein Sprecher.
"""
import re

NARRATOR = "erzaehler"
SPEAKER = re.compile(r"^\s*\[([^\]]+)\]\s*:\s*(.*)$")
TAG = re.compile(r"\[[^\]]*\]")


def speaker_map(cast):
    m = {}
    for cid, c in (cast or {}).items():
        m[cid.lower()] = cid
        if c.get("name"): m[c["name"].lower()] = cid
    return m


def segments(text, cast=None, max_chars=2500):
    """-> [{"sp": cast-ID oder "erzaehler", "text": ...}]; Erzähler-Absätze werden bis max_chars zusammengefasst."""
    names = speaker_map(cast)
    out = []
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#"): continue
        m = SPEAKER.match(line)
        if m:
            who = m.group(1).strip().lower()
            if who not in names:
                raise SystemExit(f"Sprecher '[{m.group(1)}]' steht nicht in scene.json -> cast (ID oder name).")
            sp, t = names[who], m.group(2).strip()
        else:
            sp, t = NARRATOR, line
        if not t: continue
        if out and out[-1]["sp"] == sp == NARRATOR and len(out[-1]["text"]) + 1 + len(t) <= max_chars:
            out[-1]["text"] += "\n" + t
        else:
            out.append({"sp": sp, "text": t})
    # sehr lange Erzähler-Abschnitte am Satzende teilen
    res = []
    for s in out:
        t = s["text"]
        while len(t) > max_chars:
            cut = max(t.rfind(". ", 0, max_chars), t.rfind("! ", 0, max_chars), t.rfind("? ", 0, max_chars))
            cut = cut + 1 if cut > 0 else max_chars
            res.append({"sp": s["sp"], "text": t[:cut].strip()}); t = t[cut:].strip()
        res.append({"sp": s["sp"], "text": t})
    return res


def words(text):
    """gesprochene Wörter eines Abschnitts (ohne Audio-Tags)"""
    return re.sub(r"\s+", " ", TAG.sub(" ", text)).strip().split(" ") if TAG.sub("", text).strip() else []
