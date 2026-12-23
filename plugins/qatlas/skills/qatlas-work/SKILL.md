---
name: qatlas-work
description: >
  Startet auf ausdrücklichen Aufruf einen der zweckgebundenen Qatlas-Modi für Arbeit: ein Vorhaben klären,
  in Aufgaben schneiden, Aufgaben eigenständig ausführen, an die letzte Session anknüpfen und Übergaben an
  den Menschen abschließen. Ohne Modus nur die Modus-Karte zeigen. Nie automatisch starten.
disable-model-invocation: true
argument-hint: "[goal|shape|run|review] [idea|task|file|backlog]"
---

# Qatlas Work

Jeder Modus dient einem eigenen Zweck und startet nur auf ausdrücklichen Aufruf. Die Modi bilden keine feste
Abfolge: Der Nutzer ruft sie in beliebiger Reihenfolge auf, in derselben Session oder in einer neuen. Ein
Modus autorisiert nie stillschweigend einen anderen.

## Vorrang des Projekts

Was ein Projekt ist und was in ihm gilt, sagen seine eigenen Dateien: die Agentendatei und der Wissensraum.
Arbeite nach diesem Skill, soweit das Projekt nichts anderes vorgibt. Eine Vorgabe des Projekts hat Vorrang.
Dieser Skill prüft keine Projektart und sperrt keinen Ordner.

## Modus wählen

Lies zuerst [den gemeinsamen Vertrag](references/playbook-work-contract.md) und dann die Datei des gewählten
Modus, beide vollständig. Die Modusdatei nennt jeden weiteren Block und wann du ihn liest.

- **`goal`:** [Vorhaben klären](modes/goal/work-goal.md).
- **`shape`:** [In Aufgaben schneiden](modes/shape/work-shape.md).
- **`run`:** [Aufgaben ausführen](modes/run/work-run.md).
- **`review`:** [An die letzte Session anknüpfen, Übergaben abschließen](modes/review/work-review.md).

## Ohne Modus

Antworte nur mit dem Inhalt dieser Karte als normalem Text, nie in einem Code-Block. Lies nichts, empfiehl
keinen Modus und ändere nichts:

```markdown
### Qatlas Work

Du musst einen Modus wählen. Einige Beispiele:  
- `qatlas-work goal [Idee, Aufgabe oder Datei]`
- `qatlas-work shape [Datei, Aufgabe oder Backlog]`
- `qatlas-work run [Scope]`
- `qatlas-work review [Backlog oder Aufgabe]`
```
