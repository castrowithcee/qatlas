---
description: >
  Modus improve: einen vorhandenen eigenen Skill nach einer Nutzung schärfen oder als Ganzes prüfen, ohne seinen
  Zweck zu ändern.
---

# Skill verbessern

Lies zuerst vollständig [Skills gestalten](../../references/skill-design.md) und dann den Skill mit allen seinen
Dateien. Arbeite am Original, nie an einer Weiterleitung im Ordner eines Hosts: Sie nennt den Ort des Originals.
Nennt der Nutzer keinen Skill, nimm den, der im Gespräch gewirkt hat. Einen Skill aus einem Plugin änderst du nicht,
weil das nächste Update ihn ersetzt. Schlage stattdessen einen eigenen Skill oder eine Regel vor.

## Nach einer Nutzung

1. Benenne, was im Gespräch anders lief als gewünscht, und die Stelle des Skills, die es verursacht hat: Die Regel
   fehlt, ist mehrdeutig, steht zu weit hinten, widerspricht einer anderen oder wurde nicht gelesen.
2. Ändere diese Stelle. Formuliere die Regel so, dass sie auch den nächsten ähnlichen Fall trifft, und ersetze den
   alten Text, statt eine Ausnahme anzuhängen.
3. Lag es nicht am Skill, sondern an einer fehlenden Vorgabe des Projekts, schlage den Ort dafür vor und lass den
   Skill, wie er ist.

## Als Prüfung

Führe `node <plugin-root>/scripts/qatlas-skill.js check <Ordner des Skills>` aus und beantworte dann:

- **Auslösung:** Lädt er zu oft, zu selten oder neben einem anderen Skill mit ähnlicher Beschreibung? Passt der
  Start von selbst oder von Hand noch?
- **Zuschnitt:** Trägt er mehrere Zwecke? Dann gehören sie in Modi oder in getrennte Skills. Haben Modi nichts mehr
  gemeinsam, trenne sie.
- **Umfang:** Was liest der Agent jedes Mal, obwohl es nur in einem Fall gilt? Was weiß er ohnehin?
- **Widersprüche:** Widersprechen sich zwei Stellen, oder widerspricht eine den Anweisungen des Nutzers?
- **Aktualität:** Gibt es jeden genannten Pfad, Befehl und Verweis noch?
- **Hosts:** Setzt ein Schritt ein Werkzeug voraus, das nur ein Host hat, ohne einen anderen Weg zu nennen?

Ist nichts zu verbessern, sage das, statt umzuformulieren.

## Ändern

Lege die Änderungen kurz vor, je Punkt mit Grund und Wirkung, und setze nach der Zustimmung um. Eine eindeutige
Korrektur, die der Nutzer im Gespräch schon verlangt hat, setzt du direkt um. Prüfe das Ergebnis und erneuere die
Zugänge nach den Schritten 5 und 6 in [Skill anlegen](../create/create.md). Bei einem neuen Namen benennst du Ordner
und `name` gemeinsam um und ziehst die Verweise nach.
