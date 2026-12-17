"""Sprechertext mit ElevenLabs erzeugen: Erzähler + Figuren-Stimmen. EIN Take.

Aufruf:
  python3 tools/tts.py projects/<slug>/script.txt projects/<slug>/work/voice.mp3        # nur Kosten zeigen
  python3 tools/tts.py projects/<slug>/script.txt projects/<slug>/work/voice.mp3 --yes  # wirklich erzeugen
  Optionen: --model eleven_v3|eleven_multilingual_v2

Skript: normale Zeilen = Erzähler, "[Figurname]: Satz" = Figur (siehe tools/script_parse.py).
Stimmen kommen aus projects/<slug>/scene.json: "narrator" und cast.<id>.voice
(vorher `python3 tools/voices.py projects/<slug>` laufen lassen). Ohne scene.json spricht alles der Erzähler.

Ergebnis:
  voice.mp3            die ganze Tonspur
  work/segments.json   je Abschnitt: Sprecher, Text, Start/Ende in voice.mp3 und (wenn ElevenLabs sie
                       liefert) Zeichen-Zeitstempel. timing.py nutzt diese statt Whisper.

Schlüssel: In der Cloud setzt das Netzwerk-Geheimnis (api.elevenlabs.io, Header xi-api-key) ihn ein.
Auf dem PC: Umgebungsvariable ELEVENLABS_API_KEY oder .env. Nie ins Repo.
"""
import base64, json, os, subprocess, sys, tempfile, urllib.request, urllib.error, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from script_parse import segments, NARRATOR

API = "https://api.elevenlabs.io"
DEFAULT_NARRATOR = {"id": "5KvpaGteYkNayiswuX2h", "name": "Helmut - Distinctive and Authentic"}
GAP_SAME, GAP_TURN = 0.18, 0.35          # Pause zwischen Abschnitten / bei Sprecherwechsel (s)
SETTINGS = {NARRATOR: {"stability": 0.5, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": 1.0},
            "figur": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.45, "use_speaker_boost": True, "speed": 1.0}}


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def api_key():
    key = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("ELEVEN_API_KEY")
    if not key and os.path.exists(".env"):
        for line in open(".env", encoding="utf-8"):
            if line.startswith(("ELEVENLABS_API_KEY=", "ELEVEN_API_KEY=")): key = line.split("=", 1)[1].strip()
    return key


def request(path, body=None, accept="application/json"):
    headers = {"Accept": accept}
    if api_key(): headers["xi-api-key"] = api_key()
    data = json.dumps(body).encode() if body is not None else None
    if data: headers["Content-Type"] = "application/json"
    req = urllib.request.Request(API + path, data=data, headers=headers, method="POST" if data else "GET")
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return r.read(), None
    except urllib.error.HTTPError as e:
        return None, f"{e.code}: {e.read().decode(errors='replace')[:400]}"


def speak(voice, text, model, settings):
    """-> (mp3 bytes, alignment or None). Versucht erst den Endpunkt mit Zeitstempeln."""
    body = {"text": text, "model_id": model, "language_code": "de", "voice_settings": settings}
    for path, ts in ((f"/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128", True),
                     (f"/v1/text-to-speech/{voice}?output_format=mp3_44100_128", False)):
        for b in (body, {k: v for k, v in body.items() if k != "language_code"}):
            raw, err = request(path, b, "application/json" if ts else "audio/mpeg")
            if raw is None:
                last = err
                if err.startswith(("401", "402", "403", "429")): sys.exit("ElevenLabs-Fehler " + err)
                continue
            if not ts: return raw, None
            d = json.loads(raw)
            return base64.b64decode(d["audio_base64"]), d.get("alignment")
    sys.exit("ElevenLabs-Fehler " + last)


def to_wav(mp3, wav):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mp3, "-ar", "44100", "-ac", "1", wav], check=True)
    with wave.open(wav) as w: return w.getnframes() / w.getframerate()


def silence(path, sec):
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100); w.writeframes(b"\0\0" * int(44100 * sec))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--") and sys.argv[sys.argv.index(a) - 1] != "--model"]
    if len(args) < 2: sys.exit(__doc__)
    script, out = args[0], args[1]
    model = opt("--model", "eleven_v3")
    proj = os.path.dirname(os.path.abspath(script))
    spath = os.path.join(proj, "scene.json")
    S = json.load(open(spath, encoding="utf-8")) if os.path.exists(spath) else {}
    cast = S.get("cast", {})
    narr = S.get("narrator") or DEFAULT_NARRATOR

    segs = segments(open(script, encoding="utf-8").read(), cast)
    voice_of = {NARRATOR: narr}
    for s in segs:
        if s["sp"] != NARRATOR:
            v = cast[s["sp"]].get("voice")
            if not v: sys.exit(f"Figur '{s['sp']}' hat noch keine Stimme: erst python3 tools/voices.py {os.path.relpath(proj)}")
            voice_of[s["sp"]] = v

    chars = sum(len(s["text"]) for s in segs)
    raw, err = request("/v1/user/subscription")
    if raw is None: sys.exit("ElevenLabs nicht erreichbar: " + err)
    sub = json.loads(raw); left = sub["character_limit"] - sub["character_count"]
    print(f"{len(segs)} Abschnitte, {chars} Zeichen, Modell {model}")
    for sp in voice_of:
        n = sum(len(s["text"]) for s in segs if s["sp"] == sp)
        if n: print(f"  {sp:<12} {voice_of[sp]['name']:<45} {n:>6} Zeichen")
    print(f"Kosten: etwa {chars} Zeichen. Noch frei diesen Monat: {left} von {sub['character_limit']}")
    if chars > left: sys.exit("Nicht genug Zeichen übrig. Nichts erzeugt.")
    if "--yes" not in sys.argv: sys.exit("Nichts erzeugt. Mit --yes starten, wenn die Kosten okay sind.")

    tmp = tempfile.mkdtemp(prefix="tts_")
    wavs, info, t = [], [], 0.0
    for i, s in enumerate(segs):
        if i:
            gap = GAP_TURN if s["sp"] != segs[i - 1]["sp"] else GAP_SAME
            g = os.path.join(tmp, f"gap{i:03d}.wav"); silence(g, gap); wavs.append(g); t += gap
        audio, align = speak(voice_of[s["sp"]]["id"], s["text"], model,
                             SETTINGS[NARRATOR if s["sp"] == NARRATOR else "figur"])
        mp3 = os.path.join(tmp, f"seg{i:03d}.mp3"); open(mp3, "wb").write(audio)
        wav = mp3[:-4] + ".wav"; d = to_wav(mp3, wav); wavs.append(wav)
        rec = {"i": i, "sp": s["sp"], "voice": voice_of[s["sp"]]["id"], "text": s["text"], "s": round(t, 3), "e": round(t + d, 3)}
        if align:
            rec["align"] = {"chars": align["characters"],
                            "s": [round(t + x, 3) for x in align["character_start_times_seconds"]],
                            "e": [round(t + x, 3) for x in align["character_end_times_seconds"]]}
        info.append(rec); t += d
        print(f"  {i + 1}/{len(segs)} {s['sp']:<12} {d:5.1f} s{'  (Zeitstempel)' if align else ''}")

    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    lst = os.path.join(tmp, "list.txt")
    open(lst, "w").write("".join(f"file '{w}'\n" for w in wavs))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst,
                    "-c:a", "libmp3lame", "-b:a", "192k", out], check=True)
    work = os.path.dirname(os.path.abspath(out))
    json.dump({"duration": round(t, 3), "model": model, "segments": info},
              open(os.path.join(work, "segments.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"geschrieben: {out} ({t:.1f} s) + segments.json")


if __name__ == "__main__":
    main()
