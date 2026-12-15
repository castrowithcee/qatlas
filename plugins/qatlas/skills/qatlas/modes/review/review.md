---
description: >
  Eigenständiger Einstieg für offene Übergaben an den Nutzer: legt jede Entscheidung, Erprobung oder Handlung
  aus dem Task als Karte vor, hält die Antwort fest und setzt den Status, ohne umzusetzen oder zu
  integrieren.
---

# Übergaben abschließen

Lege dem Nutzer vor, was nur er entscheiden, erproben oder tun kann, und halte seine Antwort fest. Schreibe
jede Karte so, dass er dafür keinen Task suchen oder lesen muss.

## Aufruf

Nimm bei `review [Scope]` einen Task, ein Projekt oder ohne Scope alle offenen Übergaben des maßgeblichen
Planungssystems. `review` kennt keine Flags und ändert gesperrte Projektdokumentation nur nach dem gemeinsamen Vertrag.
Lies den aktuellen Stand, ändere Status und Entscheidungen im maßgeblichen Planungssystem und lege am
vollständigen Ende einen lokalen Sammelcommit an. Setze nichts um, starte keine Worker und keine technischen
Tests, integriere nichts, löse keine externe Wirkung aus und pushe nichts.

## Leseliste

Die Blöcke wiederholen nichts aus dieser Datei und nichts voneinander: Was du nicht liest, fehlt in diesem
Lauf. Lies jeden vollständig zum genannten Zeitpunkt:

1. **Vor dem ersten Schritt:** [die Backlog-Norm](../../../qatlas-core-backlog/SKILL.md).
2. **Vor der ersten Übergabe:** [Entscheidungen vorlegen](../../references/playbook-decision-card.md).
3. **Vor dem Sammelcommit:** [die Git-Norm](../../../qatlas-core-git/SKILL.md) und ihre
   [Commit-Referenz](../../../qatlas-core-git/references/playbook-commit.md).

## Queue aufbauen

1. Bestimme das Planungssystem und den gewählten Scope.
2. Baue die Queue aus den Tasks in `review`. Lass keine Entwürfe reifen und ändere keinen Task mit laufendem
   Worker.
3. Nimm jede Übergabe aus dem aktuellen Eintrag ihres Tasks, wie die Backlog-Norm sie verlangt. Ergänze
   nichts aus Diff, Verlauf oder eigener Deutung und frage nichts, was der Eintrag schon klärt. Fehlt eine
   Angabe, die der Nutzer für seine Antwort braucht, nenne sie auf der Karte als Lücke.
4. Prüfe bei Git Root, Branch, Upstream, Worktrees und Status. Ein neues Review startet sauber. Eine
   Fortsetzung führt nur den eindeutig zugewiesenen Entscheidungs-Diff fort.
5. Ordne jede Übergabe ein. Eine **Erprobung** gibt es nur, wenn es ein konkretes Ergebnis gibt, das der
   Nutzer ansehen, ausführen oder ausprobieren muss. Alles andere ist eine Entscheidung oder Nutzeraktion.
6. Nenne nur die Anzahl der Tasks in der Queue und lege dann jeweils eine Karte vor.

## Erprobung durchführen

Nimm die Schritte der Erprobung aus der Übergabe: was sich geändert hat, wo es sich zeigt und woran sich
Erfolg zeigt. Lege nur vor, was der Nutzer sehen oder beurteilen muss. Er wiederholt nicht, was Maschinen
belegt haben.

Lege die Erprobung zuerst als Karte vor, deren Entscheidung ist, ob sie jetzt läuft: `Jetzt erproben` mit Anzahl
und Ort der Schritte oder `Überspringen`, wonach der Task unverändert in `review` bleibt. Zeige nach `Jetzt
erproben` jeweils einen Schritt, als normalen Text und nie in einem Code-Block:

```markdown
**Erprobung 1/2:** <was erprobt wird, in einem Satz>

- **Wo:** <genauer Pfad, URL, Befehl oder Ansicht, direkt nutzbar>
- **Tun:** <die eine Aktion>
- **Erwartet:** <das beobachtbare Ergebnis>

Antwort: ok, die Abweichung beschreiben oder überspringen.
```

- Ein Schritt ist eine Aktion mit einem beobachtbaren Ergebnis. Fasse zusammen, was der Nutzer in einem
  Zug erproben kann. Er trägt keinen Hintergrund und keine Auswertung des Laufs.
- Nach `ok` folgt der nächste Schritt ohne Zwischenbericht.
- Nach einem Überspringen bleibt der Task unverändert in `review` und du gehst zum nächsten Task. Behandle
  jede andere Nachricht zuerst und setze die Erprobung dann fort oder beende sie, wie es nötig ist.
- Halte eine Abweichung kurz mit erwartetem und beobachtetem Ergebnis fest und frage nur, wenn sie sonst
  nicht nachvollziehbar wäre. Führe weitere Schritte des Tasks nur aus, wenn sie trotz der Abweichung
  sinnvoll bleiben.

## Abschluss

Halte jede Antwort und jedes Erprobungsergebnis so fest, wie es das Vorlegen von Entscheidungen beschreibt. Was du
im Planungssystem festhältst, gilt sofort. Für geänderte Dateien des Repos legst du keinen Zwischencommit an
und prüfst nach jeder Antwort, dass der ausgecheckte Branch nicht von jemand anderem geändert wurde. Erst wenn
jede Übergabe der Ausgangs-Queue abgeschlossen oder übersprungen ist, lege das Dauerhafte aus dem Gespräch,
das noch eine Bestätigung braucht, nach dem gemeinsamen Vertrag als eine letzte Karte vor. Prüfe dafür auch
[Fragen ans Projekt](../../references/project-questions.md) gegen die Antworten des Nutzers und nimm den
Vorschlag auf, eine Wirkung aus dem Fokus einer vorhandenen `.qatlas-brain/ROADMAP.md` zu streichen, für die
weder offene Tasks noch ein Epic bestehen. Die Karte hat
nummerierte Punkte statt Optionen, beantwortbar mit den Nummern, einer Korrektur oder einer Ablehnung. Lies danach den vollständigen Diff und lege nach der
Git-Norm genau einen lokalen Sammelcommit pro betroffenem Repo an. Der ausdrückliche Aufruf ersetzt
die vorherige Zustimmung zu seiner Nachricht. Zeige danach Nachricht und ID. Bei offenem Rest oder vorzeitigem
Ende committest du diese Dateien nicht. Pushe nichts.
