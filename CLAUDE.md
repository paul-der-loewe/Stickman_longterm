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
   - **Mehrere Stimmen:** Normale Zeilen spricht der Erzähler. Figuren sprechen kurze Sätze in einer eigenen Zeile: `[Figurname]: Heute werde ich reich!` (Name = cast-ID oder `name` der Figur). Figuren-Sätze kurz halten (1–2 Sätze), der Erzähler trägt die Geschichte. Etwa alle 20–40 s ein Figuren-Satz.
   - **FREIGABE 1: Skript vom Nutzer bestätigen lassen.**
2. **Besetzung + Stimmen** (vor der Tonaufnahme):
   - Jede Figur in `scene.json` → `cast` bekommt `name` (wie im Skript), `gender` (`m`/`w`) und `age` (`kind`/`jung`/`mittel`/`alt`).
   - `python3 tools/voices.py projects/<slug>` wählt die Stimmen automatisch aus der ElevenLabs-Bibliothek, nur nach Geschlecht und Alter (Akzent egal, beliebteste zuerst). Keine zwei Figuren mit derselben Stimme oder demselben Sprecher, keine wie der Erzähler. Die Wahl steht danach fest in `scene.json` (`voice` je Figur, `narrator` oben).
   - Erzähler: ElevenLabs „Helmut - Distinctive and Authentic“ (`5KvpaGteYkNayiswuX2h`).
   - Hörproben (kostenlos, ca. 7 s, oft Englisch): `projects/<slug>/voices/<figur>.mp3` und alle zusammen in `voices/alle.mp3`, Liste in `voices/LISTE.md`. **Dem Nutzer die Liste „Figur → Stimme“ mit Hörproben zeigen, bevor die Tonspur entsteht.** Deutsche Proben: `--deutsch` (kostet ca. 90 Zeichen je Stimme, erst nach OK `--yes`). Eine Figur neu besetzen: `--neu <id>`.
   - Bibliotheks-Stimmen müssen in „Meine Stimmen“ liegen (Starter: 10 Plätze). voices.py legt sie mit „SM “ vorne an; `--aufraeumen` löscht „SM “-Stimmen, die das Projekt nicht braucht.
3. **Stimme (ElevenLabs Starter, 40.000 Zeichen/Monat)**: `python3 tools/tts.py projects/<slug>/script.txt projects/<slug>/work/voice.mp3` zeigt Kosten je Sprecher, erst nach OK mit `--yes` (ein Take). Erzeugt jeden Abschnitt mit der richtigen Stimme (Modell `eleven_v3`, Deutsch), setzt sie mit kurzen Pausen zusammen und schreibt `work/segments.json` (Sprecher, Zeiten, Zeichen-Zeitstempel). Ein Video mit 8–10 min braucht etwa 9.000 Zeichen.
   - Alternative Vidrush (nur eine Stimme): `vidrush_voiceover_quote` → Preis nennen → nach OK `vidrush_voiceover_generate` (ein Take, providerVoiceId der Stimme, languageCode `de`) → `vidrush_voiceover_get` → `audioUrl` nach `work/voice.mp3` laden.
4. **Timing**: `python3 tools/timing.py projects/<slug>/work/voice.mp3 projects/<slug>/script.txt` → `work/words.json` (jedes Wort mit Sprecher `sp`), `work/phrases.json`, `work/mouth.json` (Mundöffnung pro Frame). Nutzt die Zeitstempel aus `segments.json`; ohne sie Whisper.
   - Mund: Die Figur, deren Zeile gerade läuft, bewegt den Mund automatisch im Takt der Lautstärke (4 Stufen). Dafür muss sie im Shot als Darsteller stehen (`who` = cast-ID) und ihr Gesicht sichtbar sein. Während der Erzähler spricht, bleiben die Münder zu (außer bei `talk`-Beats).
   - Figuren-Sätze im Szenenplan immer mit Close/Medium auf die sprechende Figur zeigen, die anderen reagieren.
5. **Aussehen**: Figuren in `cast` gestalten (Outfit, Haare …), passend zu Geschlecht und Alter (`kind: true`, `size` ~0.75 für Kinder). Look fürs ganze Video mit `"style"` oben in `scene.json`: ohne Angabe weiße Köpfe, `"shadow"` = Schatten-Figuren (schwarzer Kopf, weiße Augen, Lider statt Brauen). Design-Blatt: `node tools/castsheet.mjs projects/<slug>` → `castsheet.jpg` (5 Ausdrücke je Figur + Stimme) und dem Nutzer zeigen. Keine dunklen Brillen im Schatten-Look (verdecken die Augen). **Markenzeichen des Kanals:** Jede Figur bekommt `glow` (eigene Leuchtfarbe: leuchtende Augen + farbiger Leuchtrand am Kopf). Sets bunt halten: kräftige Wandfarben, Lichterketten, Neon, Poster, viele kleine Requisiten.
6. **Logik-Liste** (vor dem Szenenplan): Aus dem Skript ableiten, was wann zu sehen sein muss, und als `"story"` in `scene.json` ablegen (bei geheime-stadt: `STORY` in `plan.py`):
   - `enter` (ab welchem Satz eine Figur an einem Ort auftauchen darf), `away` (wann sie nicht da ist), `wear` (Helm, Stirnlampe, Schlafanzug, Lehm … – wird automatisch angezogen), `hold` (Requisiten wie Spitzhacke, Taschenlampe – werden automatisch in die Hand gegeben), `stage` (was im Set schon gebaut ist), `flash` (Vorschau am Anfang, darf alles zeigen).
   - Orte, die in der Geschichte getrennt sind, auch im Set trennen (feste Wand, Kamera bleibt im Raum: `room` + `boundsFor` im Set). Nichts zeigen, bevor es erzählt wurde (Bauphasen, Figuren erst ab ihrem Auftritt, auch als Statisten).
   - `python3 tools/logic.py projects/<slug>` prüft jeden Satz gegen die Bilder (auch Stichwörter wie „Stirnlampe“, „Helm“, „Schaufel“ → muss im Bild sein) und schreibt `LOGIK.md` (Tabelle „Erzählt | Ort | Zu sehen“). Muss 0 Fehler melden.
7. **Szenenplan** `projects/<slug>/scene.json` (Format: `docs/SCENE_FORMAT.md`), Zeiten über `"word": i`:
   - Neue Einstellung spätestens alle 2–3 s (Langform darf etwas ruhiger sein als Shorts, nie über 4 s).
   - Jeder Satzteil bekommt eine Handlung der Figur UND eine Kamerabewegung. Gesichter wechseln alle 0,5–1 s.
   - In mindestens einem Viertel der Shots 3+ Figuren (Reaktionen). Jedes Substantiv bekommt ein Bild (Schild, Requisite, Effekt).
   - Ein Set pro Kapitel-Abschnitt, Wechsel per Reißschwenk. Kamera-Typen und Blickwinkel abwechseln, nie zweimal hintereinander dieselbe Bildgröße.
8. **Bauen + Prüfen**: `python3 tools/build_project.py projects/<slug>`, dann ein Standbild aus der Mitte jedes Shots: `node tools/render.mjs projects/<slug> projects/<slug>/stills mid 0.5`, Kontaktbogen mit Satz unter jedem Bild: `python3 tools/contactsheet.py projects/<slug>` und ansehen. Leere Bilder, abgeschnittene Gesichter, Verdeckungen korrigieren.
   - Vorher automatisch prüfen: `node tools/check.mjs projects/<slug>` (dauert Sekunden) meldet abgeschnittene/verdeckte Köpfe, überlappende Figuren, unsichtbare Schilder und Kollisionen: Figur steckt in Gegenstand (Mülltonne, Regal, Tisch, Schild) und Gegenstand steckt in Wand (muss 0 sein). Figuren rücken beim Bauen selbst zum nächsten freien Platz („… Figuren automatisch gerückt“), Schilder weichen Figuren und Gegenständen aus (Schild an fester Stelle: `sign"…"@[x/z]!`); sitzen: `sit` bzw. `sit=0.54` (Sitzhöhe) im Plan. Die Kamera sucht schon selbst den besten Winkel, Schilder rücken selbst ins Bild; was übrig bleibt, im Szenenplan ändern (Figuren nicht hinter Hecke/Tonnen, Kinder nach vorn).
   - **FREIGABE 2: Kontaktbogen + LOGIK.md vom Nutzer bestätigen lassen.**
9. **Ton**: Untertitel `python3 tools/captions.py projects/<slug>/work/words.json projects/<slug>/work/captions.ass`; Mischung: `python3 tools/mix.py projects/<slug>` → `work/mix.wav` (Stimme + selbst erzeugte Musik je Set-Stimmung, ~20 dB unter der Stimme mit Ducking + Geräusche aus dem Szenenplan: Reißschwenk, Schilder, dust, kick, exclaim … + Atmo; -14 LUFS). Kostenlos, keine fremden Dateien. Anhören: `--probe 90` mischt nur die ersten 90 s; lauter/leiser: `--musik-db -18`.
10. **Render-Paket**: `python3 tools/package.py projects/<slug> --name <Titel>` → Ordner `package/` auf den PC kopieren, `RENDER.bat` doppelklicken. Gerendert wird nur auf dem PC des Nutzers, die Cloud macht nur Standbilder.

## Regeln
- Stil übernehmen, nicht kopieren: eigene Figuren, Geschichten und Sets. Keine Figuren, Namen oder Logos fremder Kanäle.
- Figuren sind die einzigen 2D-Elemente. Alles andere (Münzen, Schilder, Rauch, Effekte) ist echtes 3D mit Umriss.
- Figuren bleiben unbeleuchtet (Gesichter behalten ihre Farbe: weiß oder im Schatten-Look schwarz), egal welches Licht im Set ist.
- Schatten-Look: eigene Hauptfiguren gestalten, nicht die Markenfigur eines anderen Kanals nachbauen (z. B. keinen türkisen Kapuzenpulli mit Strubbelhaaren).
- ElevenLabs/Vidrush: erst Kosten nennen, dann auf OK warten, ein Take. Keine API-Keys ins Repo und nie im Chat; in der Cloud kommt der Schlüssel über das Netzwerk-Geheimnis (api.elevenlabs.io, Header `xi-api-key`), auf dem PC über `ELEVENLABS_API_KEY`.
- Nie ein altes Render überschreiben (RENDER.bat nummeriert selbst hoch).

## Aufbau
```
engine/web/        Renderer (main.js), Director (director.js), Sets (sets/*.js), three.js, Texturen (paint.js)
engine/characters/ Figuren-Renderer (rick.js, rick_ext.js) aus dem Kit
tools/             voices.py (Stimmenwahl), tts.py (Ton), script_parse.py, timing.py, build_project.py, logic.py, check.mjs, contactsheet.py, mix.py,
                   render.mjs (Cloud-Standbilder), captions.py, package.py, pc/ (PC-Render)
projects/<slug>/   script.txt, scene.json, LOGIK.md, voices/ (Hörproben, LISTE.md),
                   work/ (voice.mp3, segments.json, words.json, mouth.json, captions.ass, mix.wav)
docs/              SCENE_FORMAT.md, kit/ (Original-Doku des Kits)
blender/           Blender-Weg aus dem Kit (noch nicht an 16:9 angepasst)
```
