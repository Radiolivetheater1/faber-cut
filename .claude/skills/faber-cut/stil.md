# Mein Schnittstil

angelegt beim Onboarding am 2026-12-02

Das ist mein Stil. Was mir nach einem Video nicht gefällt, sage ich Claude im Chat ("Untertitel kleiner", "mehr
Zooms"), dann setzt es das um und trägt die neue Regel hier ein.

Die Zahlen dazu (Farben, Schrift, Maße, Lautstärke der Effekte) stehen in `src/lib/stil.ts`.

## Format

- 1080x1920, 30 fps, hochkant, für Instagram Reels und TikTok.
- Sprache der Videos: Deutsch.
- Länge: so lang wie nötig, keine feste Vorgabe. Kontext geht vor Kürze.
- Talking Head, Handy hochkant. Ein Grade für alles, keine Gesichts-Verfolgung.
- Keine Musik: die lege ich selbst in Instagram oder TikTok drunter. Das Video kommt mit Stimme und Soundeffekten.

## Hook (die ersten 1-2 Sekunden)

- Der Hook-Satz steht **ab dem ersten Frame fest** oben, ohne Serienzeile darüber, nicht eingeblendet.
- Kein Leerlauf am Anfang: sobald die Kamera steht, geht es los.

## Untertitel

- Jedes Video hat Untertitel, Wort für Wort, 2-3 Wörter pro Seite.
- Keine Akzentfarbe: Schrift weiß, auch das gesprochene Wort.
- Geist, fett, Satzschreibung (keine Großbuchstaben), dünne dunkle Kontur und weicher Schatten.
- Vollbild: y 1340. Splitscreen: auf der Naht (y 872), etwas kleiner.

## Grafiken

- **Wenige Grafiken:** nur bei den wichtigsten Wörtern (Kernaussage, Zahl, Tool-Name), sonst ruhiges Bild mit
  Untertiteln.
- Neutral und sauber: weiße Karten mit dunkler Schrift, keine Akzentfarbe, keine glühende KI-Optik.
- Jede Grafik kommt **auf ihr Wort** (2 Frames vor dem Laut) und geht wieder, wenn sie fertig ist.
- Leichte Punch-in-Zooms (bis 1,1) auf betonte Wörter, nur im Vollbild.
- Text in Grafiken mindestens 42 px.

## Schnitt und Ton

- Tempo zügig: Füllwörter immer raus, Pausen ab 0,3 s raus, aber keine Mini-Jump-Cuts.
- Kontext vor Tempo: der Grund hinter einer Aussage und jeder Teil des Aufrufs bleiben.
- J-Cuts an Satzanfängen: der nächste Satz ist 0,1 s zu hören, bevor er zu sehen ist.
- Leise Soundeffekte (Pop, Whoosh) unter der Stimme, ≥ 6 dB Abstand, aber hörbar (Lautstärke 0,16). -14 LUFS.

## Aufruf und Ende

- Der Aufruf (z. B. Folgen) kommt ans Ende, nicht in die Mitte.
- Das Ende hält mich im Bild (~0,6 s nach dem letzten Wort), dann ist Schluss. Kein leeres Bild mit Grafik.

## Arbeitsweise

- Erst drei Varianten als Text, ich wähle, dann wird geschnitten.
- Vorschau zuerst (halbe Größe), Claude prüft mit eigenen Messungen (ohne Gemini), dann ich. Vollversion erst nach
  meinem OK.
- Regieanweisungen spreche ich im Take ("Claude, füg hier … ein"): die werden umgesetzt und rausgeschnitten.
- Speichern ins GitHub-Repo nur nach Rückfrage.

## Meine Notizen (neue Regeln kommen hier dazu)

<!-- Claude: trag hier jede Geschmacksregel ein, die der Nutzer beim Schnitt sagt, mit seinem Satz und Datum. -->
- 2026-12-03 (Entweder oder): "Gib mir am Anfang eine spannende Hook aus dem Video": vorne eine starke Frage mit
  Antwort aus dem Video als Kalt-Einstieg, danach die Titelkarte.
- 2026-12-03: Titelkarte wie im Zauberpark-Beispiel: Bild abgedunkelt, Titel in Großbuchstaben, jedes Wort eine Zeile,
  "linksbündig und nicht auf dem Gesicht", unter dem Kopf, aber über der Zone von Instagram; Name in einer Zeile.
- 2026-12-03: Unser RadioLiveTheater-Logo (logo1.eps im Drive) oben rechts auf die Titelkarte, in der sicheren Fläche.
- 2026-12-03: Fotos nur gemeinfrei (Public Domain/CC0), "klar erkennbar" und so zugeschnitten, dass das Ganze zu sehen
  ist (Gegenstände komplett, Personen mit Kopf). Bei Quiz-Videos gefiel die Emoji-Fassung besser als Fotos.
- 2026-12-03: Nachfragen und angefangene Wörter nach der letzten Antwort rausschneiden: "lass ihn direkt antworten".
- 2026-12-08 (3 Fragen an Hardy): "Nimm das Originalvideo ... verzichte auf Veränderungen am Bild und Aussehen des
  Looks": die Vollversion mit `npm run original -- <Komposition> <projekt>` bauen (Bild unverändert aus den
  iPhone-Originalen in HDR/HLG, Grafiken darüber; braucht `quellen.json` und die Prop `bild` im Video). Grafiken
  dabei so hell wie die hellen Stellen im Bild, nicht grau: "Die Emojis, die Bilder, das endbild und die Untertitel
  sind sehr grau und blass im vergleich zum Video".
