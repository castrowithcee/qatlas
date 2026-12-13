---
name: qatlas
description: >
  Steuert auf ausdrücklichen Aufruf den Qatlas-Arbeitsloop: Ziele klären, Arbeit zuschneiden und einplanen,
  Tasks eigenständig ausführen und menschliche Übergaben abschließen. Ohne Modus nur die Modus-Karte zeigen.
  Nie automatisch starten.
disable-model-invocation: true
argument-hint: "[goal|shape|run|review] [idea|task|file|backlog] [--check] [--limit <n|0>]"
---

# Qatlas

Der Qatlas-Arbeitsloop startet nur auf ausdrücklichen Aufruf.
Ein Modus autorisiert nie stillschweigend den nächsten.

## Vorrang des Projekts

Arbeite nach diesem Skill, soweit das Projekt nichts anderes vorgibt. Eine Vorgabe des Projekts hat Vorrang.
Im Lauf gelten zwei Ausnahmen: Nur ein Pull Request führt auf das Integrationsziel des Projekts, auch in einem
Projekt, das sonst direkt dorthin pusht. Abnahme, Landen und Abschluss eines Tasks gehören dem, der sein
Paket führt. Welcher Branch das Ziel ist, in welcher Form gemergt wird, welche Prüfungen laufen und wie Tags
entstehen, bestimmt weiter das Projekt.

## Modus wählen

Lies zuerst [den gemeinsamen Vertrag](references/playbook-contract.md) und dann die Datei des gewählten
Modus, beide vollständig. Die Modusdatei nennt jeden weiteren Block und wann du ihn liest.

- **`goal`:** [Ziel klären](modes/goal/goal.md).
- **`shape`:** [Zuschneiden](modes/shape/shape.md).
- **`run`:** [Run](modes/run/run.md).
- **`review`:** [Übergaben abschließen](modes/review/review.md).

## Ohne Modus

Antworte nur mit dem Inhalt dieser Karte als normalem Text, nie in einem Code-Block. Lies nichts, empfiehl
keinen Modus und ändere nichts:

```markdown
### Qatlas

Du musst einen Modus wählen. Einige Beispiele:  
- `qatlas goal [Idee, Task oder Datei] [--check]`
- `qatlas shape [Datei, Task oder Backlog]`
- `qatlas run [Scope] [--limit <n|0>]`
- `qatlas review [Scope]`
```
