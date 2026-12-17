#!/usr/bin/env python3
"""Stimmen für Erzähler und Figuren aus der ElevenLabs-Bibliothek wählen.

Aufruf:
  python3 tools/voices.py projects/<slug>            # wählt fehlende Stimmen, lädt Hörproben, zeigt die Liste
  python3 tools/voices.py projects/<slug> --neu      # wählt alle Figuren-Stimmen neu
  python3 tools/voices.py projects/<slug> --neu hero # nur diese Figur neu (andere Stimme als bisher)
  python3 tools/voices.py projects/<slug> --aufraeumen   # macht Plätze frei: löscht "SM "-Stimmen,
                                                         # die dieses Projekt nicht braucht
  python3 tools/voices.py projects/<slug> --deutsch [--yes]  # deutsche Hörprobe je Stimme (kostet Zeichen)

Regeln:
- Figuren in scene.json -> cast brauchen "gender" ("m" | "w") und "age" ("kind" | "jung" | "mittel" | "alt").
  Optional "name" (so heißt die Figur im Skript: [Name]: ...). Sonst gilt die cast-ID als Name.
- Auswahl nur nach Geschlecht und Alter, Sprache/Akzent egal. Sortiert nach Beliebtheit (cloned_by_count).
- Keine zwei Figuren mit derselben Stimme und keine wie der Erzähler. Weil ein Sprecher oft mehrere
  Stimmen anbietet, darf auch kein Anbieter (public_owner_id) doppelt vorkommen.
- Die Wahl wird in scene.json gespeichert ("voice" pro Figur, "narrator" oben), damit sie fest bleibt.
- Bibliotheks-Stimmen müssen in "Meine Stimmen" liegen (Starter: 10 Plätze). Das Skript legt sie dort an,
  Name beginnt mit "SM ". Gelöscht wird nur mit --aufraeumen und nur Stimmen mit "SM " vorne.
- Hörproben: projects/<slug>/voices/<figur>.mp3 (kostenlose Bibliotheks-Probe, oft Englisch).
"""
import json, os, re, subprocess, sys, urllib.request, urllib.error, urllib.parse

API = "https://api.elevenlabs.io"
NARRATOR = {"id": "5KvpaGteYkNayiswuX2h", "name": "Helmut - Distinctive and Authentic",
            "owner": ""}
AGE = {"kind": "young", "jung": "young", "mittel": "middle_aged", "alt": "old"}
GENDER = {"m": "male", "w": "female", "male": "male", "female": "female"}
KIDNAME = re.compile(r"\b(kid|kids|child|children|little|very young|kinder|kind|boy|girl|junge|mädchen)\b", re.I)
PREFIX = "SM "
SAMPLE_DE = "Hallo! Ich bin {name}. Und ehrlich gesagt: Das hier ist eine ziemlich verrückte Geschichte."


def key():
    k = os.environ.get("ELEVENLABS_API_KEY")
    if not k and os.path.exists(".env"):
        for line in open(".env", encoding="utf-8"):
            if line.startswith("ELEVENLABS_API_KEY="): k = line.split("=", 1)[1].strip()
    return k


def call(path, body=None, method=None, accept="application/json", raw=False):
    h = {"Accept": accept}
    if key(): h["xi-api-key"] = key()
    data = json.dumps(body).encode() if body is not None else None
    if data: h["Content-Type"] = "application/json"
    req = urllib.request.Request(API + path, data=data, headers=h, method=method or ("POST" if data else "GET"))
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            b = r.read()
            return b if raw else json.loads(b or b"{}")
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs-Fehler {e.code} bei {path}: {e.read().decode(errors='replace')[:300]}")


def is_kid(v):
    return bool(KIDNAME.search(v.get("name", ""))) or v.get("descriptive") == "childish"


def candidates(gender, age):
    q = {"page_size": 100, "sort": "cloned_by_count", "gender": GENDER[gender], "age": AGE[age]}
    if age == "kind": q["use_cases"] = "characters_animation"
    out = []
    for page in range(3):
        q["page"] = page
        d = call("/v1/shared-voices?" + urllib.parse.urlencode(q))
        vs = d.get("voices", [])
        out += [v for v in vs if (is_kid(v) if age == "kind" else not is_kid(v))]
        if len(out) >= 40 or not d.get("has_more"): break
    return out


def ensure_in_library(v, label):
    """Bibliotheks-Stimme nach 'Meine Stimmen' holen (gleiche voice_id)."""
    r = urllib.request.Request(API + f"/v1/voices/{v['id']}", headers={"xi-api-key": key()} if key() else {})
    try:
        urllib.request.urlopen(r, timeout=60).read(); return
    except urllib.error.HTTPError:
        pass
    sub = call("/v1/user/subscription")
    if sub.get("voice_slots_used", 0) >= sub.get("voice_limit", 10):
        sys.exit(f"Alle {sub.get('voice_limit')} Stimmen-Plätze belegt. Mit --aufraeumen alte 'SM '-Stimmen löschen.")
    call(f"/v1/voices/add/{v['owner']}/{v['id']}", {"new_name": f"{PREFIX}{label} – {v['name']}"[:100]})


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args: sys.exit(__doc__)
    proj = args[0]; only = set(args[1:])
    path = os.path.join(proj, "scene.json")
    S = json.load(open(path, encoding="utf-8"))
    cast = S.get("cast", {})
    narr = S.setdefault("narrator", dict(NARRATOR))
    if not narr.get("owner"):   # Anbieter nachschlagen
        hit = [v for v in call("/v1/shared-voices?" + urllib.parse.urlencode({"search": narr["name"], "page_size": 20}))["voices"] if v["voice_id"] == narr["id"]]
        if hit: narr["owner"] = hit[0]["public_owner_id"]

    if "--aufraeumen" in sys.argv:
        keep = {narr["id"]} | {c["voice"]["id"] for c in cast.values() if c.get("voice")}
        for v in call("/v2/voices?page_size=100").get("voices", []):
            if v["name"].startswith(PREFIX) and v["voice_id"] not in keep:
                call(f"/v1/voices/{v['voice_id']}", method="DELETE"); print("gelöscht:", v["name"])

    if "--neu" in sys.argv:
        for cid, c in cast.items():
            if not only or cid in only:
                if c.get("voice"): c.setdefault("_alt", []).append(c["voice"]["id"])
                c.pop("voice", None)

    used_ids = {narr["id"]} | {c["voice"]["id"] for c in cast.values() if c.get("voice")}
    used_owner = {narr.get("owner")} | {c["voice"].get("owner") for c in cast.values() if c.get("voice")}
    for cid, c in cast.items():
        if c.get("voice"): continue
        g, a = c.get("gender"), c.get("age")
        if g not in GENDER or a not in AGE:
            sys.exit(f"Figur '{cid}': gender (m/w) und age (kind/jung/mittel/alt) fehlen oder sind falsch.")
        avoid = set(c.pop("_alt", []))
        pick = next((v for v in candidates(g, a) if v["voice_id"] not in used_ids | avoid
                     and v["public_owner_id"] not in used_owner), None)
        if not pick: sys.exit(f"Keine freie Stimme für '{cid}' ({g}, {a}) gefunden.")
        c["voice"] = {"id": pick["voice_id"], "name": pick["name"], "owner": pick["public_owner_id"],
                      "lang": pick.get("language"), "accent": pick.get("accent"), "preview": pick.get("preview_url")}
        used_ids.add(pick["voice_id"]); used_owner.add(pick["public_owner_id"])
    for c in cast.values(): c.pop("_alt", None)

    ensure_in_library(narr, "Erzähler")
    for cid, c in cast.items(): ensure_in_library(c["voice"], c.get("name", cid))
    json.dump(S, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    # Hörproben
    vd = os.path.join(proj, "voices"); os.makedirs(vd, exist_ok=True)
    rows = [("Erzähler", "–", "–", narr)] + [(c.get("name", cid), c["gender"], c["age"], c["voice"]) for cid, c in cast.items()]
    german = "--deutsch" in sys.argv
    if german:
        chars = sum(len(SAMPLE_DE.format(name=r[0])) for r in rows)
        print(f"Deutsche Hörproben: {len(rows)} Stimmen, zusammen {chars} Zeichen.")
        if "--yes" not in sys.argv: sys.exit("Nichts erzeugt. Mit --yes starten, wenn das okay ist.")
    for label, g, a, v in rows:
        fn = os.path.join(vd, re.sub(r"\W+", "_", label.lower()) + (".de.mp3" if german else ".mp3"))
        if german:
            audio = call(f"/v1/text-to-speech/{v['id']}?output_format=mp3_44100_128",
                         {"text": SAMPLE_DE.format(name=label), "model_id": "eleven_v3", "language_code": "de"},
                         accept="audio/mpeg", raw=True)
            open(fn, "wb").write(audio)
        elif not os.path.exists(fn):
            url = v.get("preview") or call(f"/v1/voices/{v['id']}").get("preview_url")
            if url:
                url = re.sub(r"^https://api\.[a-z]+\.elevenlabs\.io", API, url)   # gleiche API, erlaubter Host
                h = {"xi-api-key": key()} if key() and url.startswith(API) else {}
                with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=60) as r:
                    open(fn + ".lang.mp3", "wb").write(r.read())
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", fn + ".lang.mp3", "-t", "7",
                                "-af", "afade=t=out:st=6.2:d=0.8", "-ac", "1", "-b:a", "128k", fn], check=True)
                os.remove(fn + ".lang.mp3")
        v["sample"] = os.path.relpath(fn, proj)

    # alle Proben hintereinander (0,7 s Pause) -> voices/alle.mp3
    files = [os.path.join(proj, r[3]["sample"]) for r in rows if r[3].get("sample")]
    if files:
        inp = sum([["-i", f] for f in files], [])
        flt = "".join(f"[{i}:a]aresample=44100,aformat=channel_layouts=mono,apad=pad_dur=0.7[a{i}];" for i in range(len(files)))
        flt += "".join(f"[a{i}]" for i in range(len(files))) + f"concat=n={len(files)}:v=0:a=1[out]"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inp, "-filter_complex", flt, "-map", "[out]",
                        "-b:a", "128k", os.path.join(vd, "alle.de.mp3" if german else "alle.mp3")], check=True)

    lines = ["| Figur | Geschlecht | Alter | Stimme | Sprache | Hörprobe |", "|---|---|---|---|---|---|"]
    for label, g, a, v in rows:
        lines.append(f"| {label} | {g} | {a} | {v['name']} | {v.get('lang') or 'de'} {v.get('accent') or ''} | {v.get('sample', '')} |")
    open(os.path.join(vd, "LISTE.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
