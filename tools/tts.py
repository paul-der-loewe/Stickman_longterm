"""Sprechertext mit ElevenLabs erzeugen. EIN Take.

Aufruf:
  python3 tools/tts.py script.txt out.mp3                 # zeigt nur Kosten + Restguthaben
  python3 tools/tts.py script.txt out.mp3 --yes           # erzeugt wirklich (verbraucht Zeichen)
  Optionen: --voice ID  --model eleven_v3|eleven_multilingual_v2

Schlüssel:
- In der Cloud setzt das Netzwerk-Geheimnis (Host api.elevenlabs.io, Header xi-api-key)
  den Schlüssel selbst ein. Dann braucht dieses Skript keinen.
- Auf dem PC: Umgebungsvariable ELEVENLABS_API_KEY (oder .env mit ELEVENLABS_API_KEY=...).
  Nie ins Repo einchecken.

Stimme: Standard ist "Otto - Casual and Normal" (deutsch, auch im Gratis-Tarif per API nutzbar).
"Otto - German Accent" (vIERrrzU4FdRcAQVRMYE) ist eine Library-Stimme, die ElevenLabs
Gratis-Konten per API nicht erlaubt; die geht dort erst ab Starter oder über Vidrush.

Lange Skripte werden an Absätzen in Teile zu höchstens MAX_CHARS Zeichen geteilt
und mit ffmpeg zu einer Datei zusammengesetzt.
"""
import os, sys, json, subprocess, tempfile, urllib.request, urllib.error

API = "https://api.elevenlabs.io"
DEFAULT_VOICE = "FTNCalFNG5bRnkkaP5Ug"   # Otto - Casual and Normal (de)
MAX_CHARS = 2500


def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def api_key():
    key = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("ELEVEN_API_KEY")
    if not key and os.path.exists(".env"):
        for line in open(".env", encoding="utf-8"):
            if line.startswith(("ELEVENLABS_API_KEY=", "ELEVEN_API_KEY=")):
                key = line.split("=", 1)[1].strip()
    return key


def request(path, body=None, accept="application/json"):
    headers = {"Accept": accept}
    key = api_key()
    if key:
        headers["xi-api-key"] = key
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(API + path, data=data, headers=headers,
                                 method="POST" if data else "GET")
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs-Fehler {e.code}: {e.read().decode(errors='replace')[:400]}")


def chunks(text):
    parts, cur = [], ""
    for para in [p.strip() for p in text.split("\n") if p.strip()]:
        while len(para) > MAX_CHARS:            # sehr langer Absatz: am Satzende teilen
            cut = max(para.rfind(". ", 0, MAX_CHARS), para.rfind("! ", 0, MAX_CHARS),
                      para.rfind("? ", 0, MAX_CHARS))
            cut = cut + 1 if cut > 0 else MAX_CHARS
            if cur: parts.append(cur); cur = ""
            parts.append(para[:cut].strip()); para = para[cut:].strip()
        if cur and len(cur) + 1 + len(para) > MAX_CHARS:
            parts.append(cur); cur = para
        else:
            cur = (cur + "\n" + para) if cur else para
    if cur: parts.append(cur)
    return parts


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")
            and sys.argv[sys.argv.index(a) - 1] not in ("--voice", "--model")]
    if len(args) < 2: sys.exit(__doc__)
    script, out = args[0], args[1]
    voice = opt("--voice", os.environ.get("ELEVENLABS_VOICE_ID", DEFAULT_VOICE))
    model = opt("--model", "eleven_v3")

    text = open(script, encoding="utf-8").read().strip()
    parts = chunks(text)
    sub = json.loads(request("/v1/user/subscription"))
    left = sub["character_limit"] - sub["character_count"]
    print(f"{len(text)} Zeichen in {len(parts)} Teil(en), Stimme {voice}, Modell {model}")
    print(f"Kosten: etwa {len(text)} Zeichen. Noch frei diesen Monat: {left} von {sub['character_limit']}")
    if len(text) > left:
        sys.exit("Nicht genug Zeichen übrig. Nichts erzeugt.")
    if "--yes" not in sys.argv:
        sys.exit("Nichts erzeugt. Mit --yes starten, wenn die Kosten okay sind.")

    settings = {"stability": 0.5, "similarity_boost": 0.8, "style": 0.3,
                "use_speaker_boost": True, "speed": 1.0}
    tmp = tempfile.mkdtemp(prefix="tts_")
    files = []
    for i, part in enumerate(parts):
        body = {"text": part, "model_id": model, "language_code": "de", "voice_settings": settings}
        audio = request(f"/v1/text-to-speech/{voice}?output_format=mp3_44100_128", body, "audio/mpeg")
        fn = os.path.join(tmp, f"part{i:03d}.mp3")
        open(fn, "wb").write(audio); files.append(fn)
        print(f"  Teil {i+1}/{len(parts)} fertig")

    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    if len(files) == 1:
        os.replace(files[0], out)
    else:
        lst = os.path.join(tmp, "list.txt")
        open(lst, "w").write("".join(f"file '{f}'\n" for f in files))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
                        "-i", lst, "-c", "copy", out], check=True)
    print("geschrieben:", out)


if __name__ == "__main__":
    main()
