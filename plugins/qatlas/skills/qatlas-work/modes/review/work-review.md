---
description: >
  Offene Übergaben an den Nutzer abschließen: jede Entscheidung, Durchsicht oder Handlung aus der Aufgabe als
  Karte vorlegen, die Antwort festhalten und den Status setzen, ohne auszuführen.
---

# Übergaben abschließen

Lege dem Nutzer vor, was nur er entscheiden, ansehen oder tun kann, und halte seine Antwort fest.

## Aufruf

Nimm bei `review [Scope]` eine Aufgabe, ein Vorhaben oder ohne Scope alle Aufgaben in `review`. Lies vor dem
ersten Schritt vollständig [die Backlog-Norm](../../../qatlas-core-backlog/SKILL.md). Führe nichts aus,
löse keine Außenwirkung aus und lass keine Entwürfe reifen.

## Ablauf

1. Nimm jede Übergabe aus dem aktuellen Eintrag ihrer Aufgabe. Ergänze nichts aus eigener Deutung und frage
   nichts, was der Eintrag schon klärt. Fehlt eine Angabe, die der Nutzer für seine Antwort braucht, nenne
   sie auf der Karte als Lücke.
2. Nenne die Zahl der Übergaben und lege dann eine Karte nach der anderen vor.
3. Für eine **Durchsicht**, bei der der Nutzer ein Ergebnis ansehen muss, ersetzt diese Form die Optionen:

   ```markdown
   **<Thema>, Durchsicht 1/3**

   - **Wo:** <vollständiger Pfad oder volle Adresse>
   - **Ansehen:** <worauf es ankommt, in einem Satz>

   Antwort: ok, die Änderung beschreiben oder überspringen.
   ```

4. Nach `ok` ist die Aufgabe `done`, wenn sonst nichts offen ist. Eine gewünschte Änderung trägst du als
   konkrete Korrektur in die Aufgabe ein und setzt sie auf `ready`. Übersprungenes bleibt unverändert in
   `review`.

## Abschluss

Lege, sobald jede Übergabe beantwortet oder übersprungen ist, das Dauerhafte fürs Projekt, das noch eine
Bestätigung braucht, als letzte Karte mit nummerierten Punkten vor. Dazu gehört der Vorschlag, eine Wirkung aus
dem Fokus einer vorhandenen `.qatlas-brain/ROADMAP.md` zu streichen, für die weder offene Aufgaben noch ein
Epic bestehen. Hat der Lauf Dateien in einem Git-Repo geändert, lege nach [der
Git-Norm](../../../qatlas-core-git/SKILL.md) genau einen lokalen Commit darüber an. Pushe nichts.
