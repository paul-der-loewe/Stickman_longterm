#!/usr/bin/env python3
"""Logik-Prüfung: Was wird erzählt – was ist zu sehen?

Aufruf:  python3 tools/logic.py projects/<slug>

Liest scene.json (Shots + "story"-Regeln) und work/phrases.json und prüft jeden Satz des Skripts gegen die Bilder:
  1. Auftritt:    Figur ist zu sehen, bevor sie in der Geschichte an diesem Ort auftaucht ("enter")
  2. Abwesenheit: Figur ist zu sehen, obwohl sie gerade nicht da ist ("away")
  3. Kleidung:    Helm, Stirnlampe, Schlafanzug ... fehlen ("wear")
  4. Requisiten:  Spitzhacke, Taschenlampe ... fehlen ("hold")
  5. Bauphase:    Set zeigt mehr oder weniger, als schon gebaut ist ("stage")
  6. Stichworte:  Der Satz nennt ein Ding (Stirnlampe, Helm, Schaufel ...), aber in keinem Bild dazu ist es zu sehen
Schreibt LOGIK.md: Tabelle je Kapitel "Erzählt | Ort | Zu sehen" mit allen Fundstellen – zum Lesen und Freigeben.
Rückgabe 1, wenn Fehler gefunden wurden.
"""
import json, os, re, sys

# Stichwort im Text -> was im Bild dazu zu sehen sein muss (erweiterbar für neue Folgen)
#   ("prop", name): eine Figur hält das Ding   ("wear", key, value): eine Figur trägt es   ("sign",): ein Schild mit dem Wort genügt auch
KEYWORDS = {
    "stirnlampe": ("wear", "headlamp", True), "helm": [("wear", "hat", "hardhat"), ("prop", "helmet")], "schlafanzug": ("wear", "outfit", "pajama"),
    "lehm": ("wear", "mud", True), "spitzhacke": ("prop", "pickaxe"), "taschenlampe": ("prop", "flashlight"), "schaufel": ("prop", "shovel"),
    "zollstock": ("prop", "zollstock"), "stethoskop": ("prop", "stethoscope"), "radar": ("prop", "radar"), "döner": ("prop", "doener"),
    "klemmbrett": ("prop", "clipboard"), "koffer": ("prop", "briefcase"), "notizbuch": ("prop", "book"), "ticket": ("prop", "ticket"),
    "brief": ("prop", "envelope"), "telefon": ("prop", "phone"), "anruf": ("prop", "phone"), "rufst": ("prop", "phone"),
}
SKIP_WORDS = {"lehm": r"wand aus lehm"}   # Stichwort in diesem Zusammenhang nicht prüfen


def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    proj = sys.argv[1].rstrip("/")
    S = json.load(open(os.path.join(proj, "scene.json"), encoding="utf-8"))
    P = json.load(open(os.path.join(proj, "work", "phrases.json"), encoding="utf-8"))["phrases"]
    ST = S.get("story", {})
    names = {k: v.get("name", k) for k, v in S.get("cast", {}).items()}
    shots = S["shots"]
    ph_of_word = {}
    for i, p in enumerate(P):
        for w in range(p["w0"], p["w1"] + 1): ph_of_word[w] = i
    starts = [s["word"] for s in shots] + [10 ** 9]
    # Kapitel aus dem Skript (Überschriften "# Kapitel ...") den Satzstücken zuordnen
    chap_at, chap = {}, None
    try:
        lines = open(os.path.join(proj, "script.txt"), encoding="utf-8").read().split("\n")
        norm = lambda t: re.sub(r"\W+", "", re.sub(r"\[[^\]]*\]", "", t)).lower()
        flat, marks = "", []
        for ln in lines:
            if ln.startswith("# Kapitel"): marks.append((len(flat), ln[2:].strip()))
            elif not ln.startswith("#"): flat += norm(re.sub(r"^\[[^\]]+\]:", "", ln))
        pos = 0
        for i, p in enumerate(P):
            k = flat.find(norm(p["text"]), pos)
            if k >= 0: pos = k
            for m, title in marks:
                if m <= pos: chap = title
            chap_at[i] = chap
    except FileNotFoundError: pass

    def loc(s):
        if s.get("altKeller"): return "kaiserkeller"
        return s["set"]
    def flash(i): return any(a <= i <= b for a, b in ST.get("flash", []))
    def stage_for(i): return next((st for lim, st in ST.get("stage", []) if i <= lim), None)

    issues = {}   # Shot-Index -> Liste
    def bad(n, txt, level="FEHLER"): issues.setdefault(n, []).append((level, txt))

    for n, s in enumerate(shots):
        i = ph_of_word.get(s["word"], 0)
        if flash(i): continue
        L = loc(s)
        for A in s.get("actors", []):
            who = A["who"]; nm = names.get(who, who)
            ent = ST.get("enter", {}).get(who, {})
            first = ent.get(L, ent.get("*"))
            if first is not None and i < first: bad(n, f"{nm} ist zu sehen ({L}), kommt dort aber erst ab Satz {first} vor: „{P[first]['text']}“")
            for w2, a0, a1, why in ST.get("away", []):
                if w2 == who and a0 <= i <= a1: bad(n, f"{nm} ist zu sehen, sollte hier nicht da sein ({why})")
            for w2, a0, a1, wear, why in ST.get("wear", []):
                if w2 != who: continue
                have = A.get("wear", {})
                if a0 <= i <= a1:
                    miss = [k for k, v in wear.items() if have.get(k) != v]
                    if miss: bad(n, f"{nm}: {why} fehlt ({', '.join(miss)})")
            for w2, a0, a1, prop, why in ST.get("hold", []):
                if w2 == who and a0 <= i <= a1 and prop not in (A.get("propL"), A.get("propR")): bad(n, f"{nm}: {why} fehlt (Requisite {prop})")
        if s["set"] == "untergrund" and not s.get("altKeller") and ST.get("stage"):
            want = stage_for(i)
            if want is not None and s.get("stage") != want: bad(n, f"Bauphase {s.get('stage')} statt {want} ({ST.get('stageNames', {}).get(str(want), '')})")

    # 6. Stichworte: jedes Ding, das ein Satz nennt, muss in mindestens einem Bild während des Satzes zu sehen sein
    for i, p in enumerate(P):
        if flash(i): continue
        t = p["text"].lower()
        ns = [n for n in range(len(shots)) if starts[n] <= p["w1"] and starts[n + 1] > p["w0"]]
        if not ns: continue
        for kw, need in KEYWORDS.items():
            if not re.search(r"\b" + kw, t) or (kw in SKIP_WORDS and re.search(SKIP_WORDS[kw], t)): continue
            ok = False
            for need in (need if isinstance(need, list) else [need]):
              for n in ns:
                s = shots[n]
                if any(kw in fx.get("text", "").lower() for fx in s.get("fx", []) if fx["type"] == "sign") and need[0] == "prop": ok = True
                for A in s.get("actors", []):
                    if need[0] == "prop" and need[1] in (A.get("propL"), A.get("propR")): ok = True
                    if need[0] == "wear" and {**S["cast"].get(A["who"], {}), **A.get("wear", {})}.get(need[1]) == need[2]: ok = True
            if not ok: bad(ns[0], f"Satz {i} nennt „{kw}“, im Bild ist es nicht zu sehen", "HINWEIS")

    # Bericht
    def who_str(s):
        out = []
        for A in s.get("actors", []):
            extra = [v for v in (A.get("propL"), A.get("propR")) if v] + [f"{k}" if v is True else f"{v}" for k, v in A.get("wear", {}).items()]
            out.append(names.get(A["who"], A["who"]) + (f" ({', '.join(extra)})" if extra else ""))
        return ", ".join(out) or "–"
    def where(s):
        if s.get("altKeller"): return "Keller Kaiser"
        if s.get("room") == "keller": return "Keller" + (" · Regal vor dem Gang" if s.get("hideHole") else " · Gang offen" if (s.get("stage") or 0) >= 1 else " · normal")
        if s["set"] == "untergrund":
            st = s.get("stage"); return f"Untergrund · {ST.get('stageNames', {}).get(str(st), st)}"
        return {"reihenhaus": "Reihenhaus", "street": "Straße", "office": "Bauamt"}.get(s["set"], s["set"]) + ("" if s.get("light") in (None, "day", "interior") else f" ({s['light']})")
    md = ["# Logik-Prüfung: Was wird erzählt – was ist zu sehen?", "",
          "Jede Zeile = ein Bild (Shot). ⚠ = passt nicht zur Geschichte, 💡 = Hinweis.", ""]
    last_chap = None; nerr = nhint = 0
    for n, s in enumerate(shots):
        i = ph_of_word.get(s["word"], 0); c = chap_at.get(i)
        if c != last_chap: md += ["", f"## {c or 'Anfang'}", "", "| Bild | Erzählt | Ort | Zu sehen |", "|---|---|---|---|"]; last_chap = c
        txt = P[i]["text"].replace("|", "/")
        if P[i]["sp"] != "erzaehler": txt = f"*{names.get(P[i]['sp'], P[i]['sp'])}:* {txt}"
        note = ""
        for lev, m in issues.get(n, []):
            note += f"<br>{'⚠' if lev == 'FEHLER' else '💡'} {m}"; nerr += lev == "FEHLER"; nhint += lev != "FEHLER"
        md.append(f"| {n + 1} | {txt} | {where(s)}{' · Vorschau' if s.get('preview') else ''} | {who_str(s)}{note} |")
    open(os.path.join(proj, "LOGIK.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")
    for n in sorted(issues):
        for lev, m in issues[n]: print(f"{lev:8s} {shots[n]['id']:12s} {m}")
    print(f"\n{nerr} Fehler, {nhint} Hinweise. Bericht: {os.path.join(proj, 'LOGIK.md')}")
    sys.exit(1 if nerr else 0)


if __name__ == "__main__":
    main()
