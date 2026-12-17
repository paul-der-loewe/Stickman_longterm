# Stickman-Langform: Arbeitsanleitung für Claude

Ziel: Aus einer kurzen Themenvorgabe entsteht ein deutsches Stickman-Video mit 8–10 Minuten Länge im Querformat 16:9 (1920x1080, 30 fps). Der Look: flache 2D-Figuren mit dickem Umriss in einer detaillierten, getuschten 3D-Welt, die Kamera ist ständig in Bewegung.

Lies vor der Arbeit: `docs/SCENE_FORMAT.md` (Szenenformat), `docs/kit/RULEBOOK.md` (Regelwerk aus dem Kit, auf Shorts ausgelegt; Abweichungen für Langform siehe unten).

## Ablauf (zwei Freigaben durch den Nutzer)

1. **Gliederung + Skript** → `projects/<slug>/script.txt`
   - 8–10 Minuten = etwa 8.000–9.500 Zeichen gesprochener Text (Erfahrungswert Vidrush: ~16,5 Zeichen/s).
   - 6–8 Kapitel zu je 60–90 s. Jedes Kapitel hat einen eigenen Mini-Bogen: Haken → Konflikt → Wendung → Übergang ins nächste Kapitel (offene Frage).
   - Immer eine Geschichte (Person, Trick, Wendung), nie ein Erklärvideo. Konkrete Zahlen, eine Pointe etwa alle 15 s, Präsens.
   - Jeder Satz muss spielbar sein: ein Verb, das eine Figur tun kann, oder ein Ding, das die Kamera zeigen kann.
   - Zahlen ausschreiben, wie sie gesprochen werden. Audio-Tags wie `[thoughtful]`, `[short pause]` sind erlaubt.
   - **FREIGABE 1: Skript vom Nutzer bestätigen lassen.**
2. **Stimme (ElevenLabs über `tools/tts.py`, oder Vidrush Voice Studio)**: `python3 tools/tts.py projects/<slug>/script.txt projects/<slug>/work/voice.mp3` zeigt Kosten, erst nach OK mit `--yes`. Gratis-Tarif: 10.000 Zeichen/Monat, Standardstimme „Otto - Casual and Normal“ (`FTNCalFNG5bRnkkaP5Ug`); „Otto - German Accent“ geht per API erst ab bezahltem Tarif oder über Vidrush. Vidrush-Weg:: `vidrush_voiceover_quote` → Preis nennen → nach OK `vidrush_voiceover_generate` (ein Take; Standardstimme: ElevenLabs „Otto English – German Accent“, providerVoiceId `vIERrrzU4FdRcAQVRMYE`, voiceType `default`, languageCode `de`) → `vidrush_voiceover_get` bis fertig → `audioUrl` nach `projects/<slug>/work/voice.mp3` laden (curl).
3. **Timing**: `python3 tools/timing.py projects/<slug>/work/voice.mp3 projects/<slug>/script.txt` → `work/words.json`, `work/phrases.json`.
4. **Besetzung**: neue Figuren für jedes Video in `scene.json` → `cast`. Design-Sheet zeigen.
5. **Szenenplan** `projects/<slug>/scene.json` (Format: `docs/SCENE_FORMAT.md`), Zeiten über `"word": i`:
   - Neue Einstellung spätestens alle 2–3 s (Langform darf etwas ruhiger sein als Shorts, nie über 4 s).
   - Jeder Satzteil bekommt eine Handlung der Figur UND eine Kamerabewegung. Gesichter wechseln alle 0,5–1 s.
   - In mindestens einem Viertel der Shots 3+ Figuren (Reaktionen). Jedes Substantiv bekommt ein Bild (Schild, Requisite, Effekt).
   - Ein Set pro Kapitel-Abschnitt, Wechsel per Reißschwenk. Kamera-Typen und Blickwinkel abwechseln, nie zweimal hintereinander dieselbe Bildgröße.
6. **Bauen + Prüfen**: `python3 tools/build_project.py projects/<slug>`, dann ein Standbild aus der Mitte jedes Shots: `node tools/render.mjs projects/<slug> projects/<slug>/stills mid 0.5` und Kontaktbogen ansehen. Leere Bilder, abgeschnittene Gesichter, Verdeckungen korrigieren.
   - **FREIGABE 2: Kontaktbogen vom Nutzer bestätigen lassen.**
7. **Ton**: Untertitel `python3 tools/captions.py projects/<slug>/work/words.json projects/<slug>/work/captions.ass`; Mischung (Stimme + Musik ~20 dB leiser + Effekte) nach `work/mix.wav`. Bis die Mischung automatisiert ist: `ffmpeg -i work/voice.mp3 -ar 48000 -ac 2 work/mix.wav`.
8. **Render-Paket**: `python3 tools/package.py projects/<slug> --name <Titel>` → Ordner `package/` auf den PC kopieren, `RENDER.bat` doppelklicken. Gerendert wird nur auf dem PC des Nutzers, die Cloud macht nur Standbilder.

## Regeln
- Stil übernehmen, nicht kopieren: eigene Figuren, Geschichten und Sets. Keine Figuren, Namen oder Logos fremder Kanäle.
- Figuren sind die einzigen 2D-Elemente. Alles andere (Münzen, Schilder, Rauch, Effekte) ist echtes 3D mit Umriss.
- Figuren bleiben unbeleuchtet (Gesichter immer weiß), egal welches Licht im Set ist.
- Vidrush: erst Preis nennen, dann auf OK warten, ein Take. Keine API-Keys ins Repo.
- Nie ein altes Render überschreiben (RENDER.bat nummeriert selbst hoch).

## Aufbau
```
engine/web/        Renderer (main.js), Director (director.js), Sets (sets/*.js), three.js, Texturen (paint.js)
engine/characters/ Figuren-Renderer (rick.js, rick_ext.js) aus dem Kit
tools/             build_project.py, render.mjs (Cloud-Standbilder), timing.py, captions.py, package.py, pc/ (PC-Render)
projects/<slug>/   script.txt, scene.json, work/ (voice.mp3, words.json, captions.ass, mix.wav)
docs/              SCENE_FORMAT.md, kit/ (Original-Doku des Kits)
blender/           Blender-Weg aus dem Kit (noch nicht an 16:9 angepasst)
```
