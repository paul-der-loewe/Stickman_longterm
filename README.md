# Stickman-Langform

Automatische deutsche Stickman-Videos (8–10 Minuten, 16:9) aus einer kurzen Themenvorgabe. 2D-Figuren in einer getuschten 3D-Welt, die Kamera ist ständig in Bewegung.

Aufbauend auf dem [Ricks Clips Style Kit](docs/kit/) von @caesarscales (MIT-Lizenz, siehe `docs/kit/LICENSE_KIT.txt`). Neu gegenüber dem Kit: Die Welt und die Einstellungen werden nicht mehr für jedes Video von Hand programmiert. Ein Szenenplan (`scene.json`) beschreibt Sets, Figuren, Aktionen und Kamerabewegungen, und die Engine setzt ihn automatisch um.

## Ablauf
1. Thema → Gliederung → Skript mit Erzähler und kurzen Figuren-Sätzen `[Name]: …` (Freigabe)
2. Stimmen automatisch aus der ElevenLabs-Bibliothek nach Geschlecht und Alter (`tools/voices.py`), Liste mit Hörproben
3. Tonspur mit ElevenLabs (`tools/tts.py`), Wort-Timing, Sprecher und Mundbewegung (`tools/timing.py`)
4. Szenenplan `scene.json` → Engine → Kontaktbogen (Freigabe)
5. Untertitel + Tonmischung
6. Render-Paket → `RENDER.bat` auf dem PC

Details: [CLAUDE.md](CLAUDE.md), Szenenformat: [docs/SCENE_FORMAT.md](docs/SCENE_FORMAT.md).

## Schnelltest (ohne Ton)
```bash
python3 tools/build_project.py projects/demo
node tools/render.mjs projects/demo /tmp/stills mid 0.5
```

## Voraussetzungen
- Cloud/Entwicklung: Python 3, Node 22, ffmpeg, Playwright mit Chromium, `pip install faster-whisper numpy soundfile pillow`
- PC zum Rendern: Windows, Node.js LTS, ffmpeg, Microsoft Edge. Richtwert aus dem Kit: ~1 s pro Frame auf einer GTX 1660, also etwa 5 Stunden für 10 Minuten.
