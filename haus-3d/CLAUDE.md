# Unser Wolfhaus – Übergabe für neue Sitzungen

3D-Modell vom eigenen Haus (Wolf-Haus) mit Grundstück in Scharnstein, eine einzige Datei: `index.html` (Three.js r0.160, importmap von jsdelivr).
Öffentliches Artefakt „Unser Wolfhaus“: https://claude.ai/artifact/13FiCyiqrZkZMrnaK7M7uV (slug `00508d9d-4aeb-46ef-ad6c-cd4ecf5b513c`, öffentlich geteilt).

## Arbeitsregeln (vom Besitzer festgelegt)
- **Pushen nur auf Zuruf** („push“ / „hochladen“). Lokal committen ist ok.
- **Stand-Zeit** (`Stand TT.MM.JJJJ, HH:MM`, Europe/Vienna) bei jeder Änderung aktualisieren.
- **Artefakt und Repo synchron halten**: nach jeder Änderung das Artefakt neu veröffentlichen (publish mit `shared_live: "public"`, `artifact_title: "Unser Wolfhaus"`, aktuelle `base_version`).
- Antworten auf **Deutsch**, kurz (Nutzer meist am Handy).
- Browser-Aufgaben (z. B. Möbel recherchieren): **Chrome** verwenden.
- Rückfragen nur, wenn wirklich nötig; Annahmen kurz nennen.
- Commit-Autor: `-c user.name=mrothauer -c user.email=mrothauer@users.noreply.github.com`; Push: `git -c push.negotiate=true push origin main`.

## Koordinaten und Himmelsrichtungen
- Plan-Koordinaten in **cm**: `X = x/100 - 5.085`, `Z = y/100 - 3.785` (Welt in m, Y = Höhe).
- Höhen in m, ±0,00 = Fußboden EG. OG-Fußboden 2,96.
- **Himmelsrichtungen des Nutzers** (wichtig, im Code teils anders benannt!):
  - **Norden = Plan −x** (Straße, Haustür-Seite, Carport)
  - **Süden = Plan +x** (Garten hinten)
  - **Osten = Plan −y** (Container, Nachbar 1004/4)
  - **Westen = Plan +y** (hoher Lärchenzaun)
- Im Code heißen manche Wände nach einem älteren Schema (z. B. „north wall“ y −9…29 ist die Container-/Ostseite des Nutzers). Bei Richtungsangaben des Nutzers immer obige Zuordnung verwenden.
- Haus ca. x 0…1003 (Außenwände bis −9 bzw. 1026), y −9…766. Container x 400…1026, y −330…−9, Balkon darauf (Gruppe `balconyG`).

## Gelände
- `gAt(x)` Geländehöhe nach Plan-x (vorne −0,47, ab x 700 −0,30); `gw(Xwelt)`.
- Garten ist **eben**; die Umgebung fällt ab (`D0(x,y)`): Ostgrenze hinten 90 cm tiefer, nach vorne bis x −80 (Nachbarzaun/Eingangsstiege) auf 0; Südgrenze 90 → 30 cm bis zum hohen Zaun (y 696).
- Böschung auf unserem Grund, Fuß auf der Grenze, Oberkante parallel: Garten 1,10 m (`TER.W`), neben Container/Schotter 0,50 m (`TER.WN`, Übergang x 1226–1326), Süd 0,50 m (`TER.WS`). `terrainAt(x,y)`, `bankAt`, `lawnPolygon`.

## Wichtige Bauteile / Entscheidungen
- **Terrassendach** + Vordach über Containertür = eine Fläche: an der Wand 3,355 (Wandanschlussblech-OK 30 cm unter Schlafzimmerfenster ⑩), Unterkante vordere Pfette 2,35 über Beton-Terrasse, ca. 10,5°. Vordach reicht bis ans Balkongeländer.
- **Balkongeländer** Süd ist 30 cm eingerückt (x 992–996), Dielen bis x 1025. Bambus endet 15 cm unter Handlauf. Bank (frisches Holz) + Lärchen-Tischchen 50×50 (vergraut).
- **Stiegenfenster ⑧**: Außenrollo in der Laibung, silberne Lamellen mit Abstand, außen nach oben gekippt.
- **Fensterbänke außen**: braunes Blech, durchgehend über die Laibung (`mat.sillOut`), nicht bei bodentiefen Verglasungen.
- **Wohnzimmer**: Eiche geölt, Dielen 13,5 / 17 / 21 cm, keine Äste, kein durchgehender Stoß. Esstisch 90×140 mittig zum Fenster ④ (Gruppe `dining`), keine Barhocker. Ofenplatte dunkel anthrazit. Küchenfliesen 60×60: gerade bis eine Fliese weiter, dann Schräge zur Ecke Kühlschrank/Wand.
- **Couch-Auswahl** (Buttons + echte Bezugsfarben + Preise): HOLMSUND (Bestand), IKEA VIMLE 3er-Bettsofa mit Récamiere, mömax Raven, mömax River; Button „Ausgezogen“. Nur ausziehbare Modelle.
- **Carport-Varianten**: Start ist „Ist“ (ohne Carport). Variante 1b ist die ausgearbeitete Planung.
- **Garten**: Baum beim Container winterlich kahl (ein Stamm, 4 Nebenstämme). Holler in der SO-Ecke, Hagebutte, lockere kleine Sträucher an der Böschungskante (Durchgang zum Nur-Dach-Haus), 10 m Apfelbaumhecke (15 Bäumchen) entlang der Ostgrenze. Trampolin (2860,−50) und Nur-Dach-Haus (3023,533) bleiben, wo sie sind.
- **Nachbar Ost**: Lagerplatz hinter seinem Zaun (Steher 3 m weiter östlich, schwarze Folie, Betonplatten 50×50).

## Verschieben-Modus
- Knopf (Pfeilkreuz) unten rechts: Objekte antippen/ziehen, 15° drehen. Registriert mit `movable(name, group)`: Trampolin, Pool, Nur-Dach-Haus, Esstisch, Couchtisch, Couch …, Balkonbank, Balkontischchen, Autos (Lage je Carport-Variante, Name „Auto … (Variante n)“).
- „Speichern“ schreibt die Lage in die Artefakt-Datenbank (Doc `layout/moves`, schreiben nur Owner/Editor; Capability `db` deklariert), Fallback localStorage `wolfhaus.moves`.
- Gespeicherte Lage mit `db_get` (Doc `layout/moves`) lesen, wenn der Nutzer sie fest in den Plan übernehmen will.

## Hilfsfunktionen im Code
`box(x0,x1,y0,y1,h0,h1,mat,group,opts)`, `rbox(...)` (abgerundet), `F` (= rbox mit Kollision), `addMesh`, `M(color,opts)`, `wall(...)` (Wände mit Öffnungen, Fensterrahmen, Fensterbänke), `tiltPanel` (Terrassendach), `sculpt` (organische Figuren), `flat(poly,h,mat)` (Bodenflächen). Gruppen: `groups.eg/og/roof/site`, sichtbar je nach Ansicht (Außen / EG offen / OG offen).

## Testen
- Syntax: Modul-Script extrahieren und `node --check` (`awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/m.mjs`).
- Render-Test: Playwright + Chromium (swiftshader), three.js lokal aus `node_modules/three` einspielen, Kamera über `window.__cam` / `window.__ctl` setzen (per `sed` nach `const controls = new OrbitControls` einfügen). Screenshots ansehen, bevor veröffentlicht wird.
