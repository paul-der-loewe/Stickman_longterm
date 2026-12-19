# scene.json – Szenenformat

Claude schreibt pro Video eine `projects/<slug>/scene.json`. `tools/build_project.py` rechnet Zeiten in Frames um und baut daraus das Web-Paket. Die Engine (`engine/web/director.js`) wertet es Frame für Frame aus.

## Zeiten
- `"t": 12.4` – Sekunden ab Videostart
- `"word": 57` – Startzeit von Wort Nr. 57 aus `work/words.json` (optional `"dt": 0.1` als Versatz)
- `dur`, `talk` – Dauer in Sekunden
- Ein Shot endet automatisch, wo der nächste beginnt. Der letzte Shot endet mit der Tonspur (oder `duration`).

## Oberste Ebene
```json
{ "title": "...", "fps": 30, "duration": 20,          // duration nur ohne Tonspur
  "style": "shadow",                                     // optional: Schatten-Look für alle Figuren
  "narrator": { "id": "5KvpaGteYkNayiswuX2h", "name": "Helmut - Distinctive and Authentic" },  // von voices.py
  "cast": { "<id>": { Figur } },
  "shots": [ { Shot }, ... ] }
```

## Figur (`cast`)
Gezeichnet mit `engine/characters/rick.js`. Felder:
- Stimme: `name` (so heißt die Figur im Skript, `[name]: …`), `gender` (`m`/`w`), `age` (`kind`/`jung`/`mittel`/`alt`). `voice` trägt `tools/voices.py` selbst ein, nicht von Hand ändern (neu wählen: `voices.py … --neu <id>`).
- `outfit`: `tee`, `suit`, `trench`, `lab`, `toga`, `hoodie`, `vest`, `pilot`, `school`, `overalls`, `dress`, `uniform`, `apron`
- Farben: `top`, `pants`, `shirt`, `tie`, `trim`, `sash`
- Kopf: `hat` (`cap`, `fedora`, `hardhat`, `straw`, `pilot`, `beanie`, `tophat`, `flatcap`, `bowler`, `gendarme`) mit `hatCol`; oder `hairStyle` (`hair`, `bun`, `long`, `pigtails`, `curly`, `spiky`, `bald`) mit `hair`
- Look: `skin` (`shadow` = schwarzer Kopf mit weißen Augen; Standard weiß). Oben gesetztes `style` gilt für alle Figuren ohne eigenes `skin`.
- Markenzeichen (Schatten-Look): `glow` = Leuchtfarbe der Figur (z. B. `"#ff9a1f"`). Die Augen leuchten in dieser Farbe, am Kopf sitzt ein farbiger Leuchtrand, dazu ein Vinyl-Glanz. Jede Figur bekommt eine eigene, klar unterscheidbare Farbe.
- Look der Welt: Oberflächen glänzen (Comic-Glanzpunkt), Leuchtendes (Lampen, Neon, Lichterketten) strahlt über den Glow-Pass. Pro Licht-Preset: `bloom` (Stärke des Leuchtens), `gloss` (Stärke des Glanzes). In Sets: `glowMat(farbe, stärke)` für leuchtende Teile.
- Extras: `glasses` (`round`, `aviator`, `goggles`), `beard` (Farbe), `moustache` (true), `goatee` (Farbe), `backpack` (Farbe), `kid` (true), `size` (Skalierung)

## Shot
```json
{ "id": "spott", "t": 3.6, "set": "street", "light": "day",
  "cam": { Kamera },
  "actors": [ { Darsteller } ],
  "fx": [ { Effekt } ],
  "kicks": [4.1], "flash": [] }
```
- `set`: siehe Sets unten. `light`: `day`, `golden`, `night`, `interior`.
- `kicks`: Kamera-Rüttler bei Aufprall. `flash`: Weißblitz (max. 1 pro Video, nur bei echtem Licht).

### Kamera (`cam`)
- `type`: `push_in`, `pull_back`, `orbit` (`sweep` in Grad), `truck` (seitlich, `dist` in m), `crane` (`hFrom`, `hTo`), `tilt_up` (`yFrom`), `static` (leichte Drift)
- `target`: Darsteller-ID, Liste von IDs (Gruppe, Abstand passt sich an), Ankername oder `[x, z]`
- Bildgröße: `from` / `to` oder `framing` aus `establish`, `wide`, `full`, `medium`, `close`, `macro`
- `az`: Blickwinkel in Grad (0 = frontal), `thirds`: `left`/`right` (Drittelregel), `zoom`, `roll`
- `in`: `whip` (Reißschwenk, Standard bei Set-Wechsel) oder `cut`. Ohne Angabe gleitet die Kamera im selben Set aus der Endposition des vorigen Shots in die neue Einstellung (kein harter Schnitt).
- `lockAz: true` schaltet die automatische Verdeckungsvermeidung ab.
- Automatisch: schnelle Ankunft (~0,45 s), danach langsame Drift, Handkamera-Rauschen, leichte Neigung, Begrenzung auf das Set.

### Darsteller (`actors`)
```json
{ "who": "hero", "at": "shop", "expr": "grin", "L": "hang", "R": "holdUp", "propR": "cash", "face": "left",
  "from": 3.0, "until": 6.0,
  "beats": [ { "t": 4.0, "expr": "shock", "R": "point", "talk": 1.2, "walkTo": "bank", "dur": 2.0, "hop": 0.15, "squash": true, "look": 0.5 } ] }
```
- `at`: Ankername des Sets oder `[x, z]`. Fehlt `at`, bleibt die Figur, wo sie im vorigen Shot (gleiches Set) stand.
- `expr`: `neutral`, `grin`, `beam`, `smile`, `smugsmile`, `smirk`, `sly`, `bored`, `sleepy`, `stern`, `angry`, `shock`, `nervous`, `think`, `laugh`, `wink`
- Arme `L`/`R`: `hang`, `hip`, `wave`, `up`, `point`, `hold`, `holdUp`, `staff`, `chin`, `mouth`, `cross`, `thumb`
- Requisiten `propL`/`propR`: `pipe`, `clipboard`, `flask`, `pitchfork`, `wrench`, `briefcase`, `scroll`, `phone`, `book`, `magnifier`, `coffee`, `coin`, `envelope`, `bill`, `cash`, `cigar`, `zollstock`, `shovel`, `pickaxe`, `flashlight`, `stethoscope`, `radar`, `doener`, `ticket`, `helmet`
- `wear` (nur in diesem Shot): überschreibt das Aussehen aus `cast`, z. B. `{"hat": "hardhat"}`, `{"headlamp": true}` (Stirnlampe über Mütze/Haaren), `{"mud": true}` (Lehmflecken), `{"outfit": "pajama"}`
- Shot-Felder für Sets mit Bauphasen (untergrund): `stage` (was schon gebaut ist), `hideHole` (Regal vor dem Gang), `room: "keller"` (Kamera bleibt im Keller), `altKeller` + `crack` (Keller von Herrn Kaiser mit Riss), `preview` (Vorschau-Shot)
- `story` (oben in scene.json): Logik-Regeln `enter`/`away`/`wear`/`hold`/`stage`/`flash`, geprüft von `tools/logic.py`
- `face`: `left`/`right` spiegelt die Figur. Beim Gehen automatisch in Laufrichtung.
- Beats wechseln Ausdruck, Arme (weich überblendet), Requisiten, Blick; `talk` bewegt den Mund von Hand (für eigene Skript-Zeilen nicht nötig: die bewegen den Mund automatisch nach `work/words.json` + `work/mouth.json`); `walkTo` lässt laufen; `hop` springt; `squash` staucht.
- Automatisch: Blinzeln, Atmen, Kopfneigung, Augenbewegungen.

### Effekte (`fx`) – alle echt 3D
- `coins`, `bills`, `confetti`: `n`, `r` (Radius), `h` (Starthöhe), `dur`
- `dust`: Staubwolke am Boden
- `sparkle`: Funkeln um eine Figur
- `exclaim`, `question`: `!` / `?` über dem Kopf
- `sign`: 3D-Schild mit Text: `text` (Zeilenumbruch mit `\n`), `w`, `h`, `y`, `ry` (Drehung), `bg`, `fg`
- `at`: Darsteller-ID, Anker oder `[x, z]`

## Sets und Anker
| Set | Anker | Lebendige Umgebung |
|---|---|---|
| `street` | `center`, `left`, `right`, `far`, `shop`, `bank`, `stall`, `bench`, `crates`, `front` | Rauch, Vögel, Bäume im Wind, Fahne |
| `office` | `center`, `desk`, `behindDesk`, `left`, `right`, `door`, `window`, `cooler`, `shelf`, `front` | Ventilator, Uhr, Bildschirm, Wasserspender, Staub im Licht |
| `reihenhaus` | `center`, `ben`, `benDoor`, `benGarden`, `kaiser`, `kaiserDoor`, `kaiserGarden`, `hedge`, `tonne`, `wagon`, `gully`, `street`, `left`, `right`, `front` | Tulpen im Wind, Vögel, Schornsteinrauch, Laterne |
| `untergrund` | `keller`, `regal`, `loch`, `treppe`, `tunnel`, `pumpe`, `dynamo`, `kino`, `leinwand`, `imbiss`, `theke`, `lore`, `bowling`, `bunker`, `werkbank`, `bahn`, `center`, `left`, `right`, `front` | schwingende Glühbirnen, Dönerspieß, Kino-Leinwand flackert, Kerzen, Modelleisenbahn fährt |

Licht im `untergrund` immer `interior`. Die Räume liegen nebeneinander entlang x (Keller links, Bunker rechts); ein Shot sollte auf einen Raum zielen.

Neue Sets: `engine/web/sets/<name>.js` anlegen und in `sets/index.js` eintragen. Ein Set liefert `anchors`, `bounds` (Kamera-Grenzen) und `update(f)` für die Umgebungsbewegung.
