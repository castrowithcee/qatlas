---
description: >
  Umfangsgrenzen für Markdown-Dateien im Wissensraum und für Dokumentation außerhalb davon: Grenze je
  Datei mit Zählweise und Ausnahmen, Vorgehen bei einer Überschreitung, Vorschlag zum Straffen und Teilen,
  Teilen wegen einer eigenen Lesebedingung und Meldung einer notwendig längeren Datei.
---

# Umfangsgrenzen

## Grenzen

- `PROJECT.md`: höchstens 800 Wörter, weil sie in jeder Session geladen wird.
- Jede andere reservierte Datei: höchstens 3.000 Wörter.
- Jede andere Markdown-Datei im Wissensraum: höchstens 3.500 Wörter.
- `MEMORY.md`, im Projekt wie global: höchstens 40 Einträge und 6.000 Zeichen.

Zähle das Frontmatter mit. Ausgenommen sind die Zonen und `templates/`. Für Dokumentation, die du außerhalb
des Wissensraums anlegst, gilt die Grenze jeder anderen Datei, solange das Projekt keine eigene nennt.

## Bei einer Überschreitung

Ein Memory-Index wird nie geteilt: Schärfe, vereine oder entferne Einträge nach „Memory“ in [Projektwissen
aktuell halten](playbook-keep-current.md). Bei jeder anderen Datei gehe in dieser Reihenfolge vor:

1. **Prüfen:** Ist die Länge berechtigt, etwa durch eine einzelne Tabelle? Dann bleibt die Datei, und du
   meldest sie (siehe unten).
2. **Straffen:** Streiche zuerst, was eine Datei des Ordners schon festhält, und lass nur ihre Lesebedingung
   stehen. Kürze dann Erzählung, Wiederholung und Beispiele ohne eigenen Wert. Teile nicht vorher, sonst
   entstehen aus einer aufgeblähten Datei mehrere aufgeblähte.
3. **Teilen:** Schneide nach Gegenstand, nicht nach Datum:
   - Bei einer reservierten Datei verlagere Details in den gleichnamigen Ordner in Kleinschreibung, etwa
     `conventions/`, und behalte die Datei als Einstieg, der jede Datei dort mit ihrer Lesebedingung nennt.
   - Jede andere Datei teile in mehrere Dateien desselben Ordners, je Gegenstand eine.

## Vorschlag statt Änderung

Darfst du eine zu lange Datei im laufenden Auftrag nicht straffen oder teilen, etwa in einem Lauf oder wegen
`edit: locked`, gehe die Schritte oben trotzdem durch und schlage dem Nutzer das Ergebnis vor. Lies dafür die
Datei vollständig, eine reservierte zusammen mit den Dateien ihres Ordners, damit nichts in eine Datei zieht,
die selbst zu lang ist oder wird. Viel neuer Inhalt in kurzer Zeit erklärt die Länge, berechtigt sie aber
nicht. Nenne je Datei, was zutrifft:

- **Straffen:** welche Abschnitte entfallen oder kürzer werden und warum, bei einer Wiederholung mit dem Ort,
  an dem die Aussage schon steht.
- **Teilen:** jede neue Datei mit Pfad, den Abschnitten, die dorthin ziehen, und ihrer Lesebedingung.
- **Behalten:** warum weder Straffen noch Teilen hilft.

Schätze dazu die Wortzahl jeder Datei danach.

## Eigene Lesebedingung

Teile eine reservierte Datei auch unter ihrer Grenze, wenn ein Teil nur für eine engere Arbeit gebraucht wird
als die Datei selbst. Der Teil zieht in ihren Ordner, und die reservierte Datei nennt ihn mit der Arbeit, vor
der er gelesen wird. Teile nicht, wenn beide Teile vor derselben Arbeit gelesen würden.

## Notwendig längere Datei

Bleibt eine Datei notwendig länger, nenne dem Nutzer Datei, Wortzahl und Grund im selben Zug, in einem Modus
mit Abschlussblock dort.
