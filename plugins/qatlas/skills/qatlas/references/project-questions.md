---
description: >
  Karte der Fragen, die ein Projekt für den Arbeitsloop beantwortet: je Frage der Ort der Antwort und was
  ohne Antwort geschieht, dazu der Umgang jedes Modus mit einer fehlenden Antwort.
---

# Fragen ans Projekt

Diese Fragen beantwortet das Projekt, nicht dieser Skill. Die Karte nennt nur, wo eine Antwort steht. Sie
enthält selbst keine Antwort und keine Regel.

| Frage | Ort der Antwort | Ohne Antwort |
|---|---|---|
| Was soll das Projekt sein, und was nicht? | `PROJECT.md` | klären |
| Was muss ein Zuschnitt mitziehen? | `PLANNING.md` | Standard |
| Wo liegt die Planung, und woran zeigt sie einen Status? | `backlog/BACKLOG.md` | Standard |
| In welchem Repo liegt der Code, den ein Task ändert? | `AGENTS.md` oder `ARCHITECTURE.md` | Standard |
| Auf welchem Branch im Remote landet die Arbeit eines Laufs? | `CONTRIBUTING.md` | Standard |
| Darf ein Lauf pushen, Pull Requests öffnen und mergen, und mit welchen Mitteln? | `CONTRIBUTING.md` | klären |
| In welcher Form wird gemergt, wer mergt, und ist Auto-Merge erlaubt? | `CONTRIBUTING.md` | Standard |
| Welche Prüfung meldet den Status am Commit? | `TESTING.md` | klären |
| Welche Prüfungen laufen vor einem Push, und welche Ressource ist exklusiv? | `TESTING.md` | Standard |
| Wie entstehen Version, Tag, Release und Auslieferung, und wer gibt sie frei? | `OPERATIONS.md` | Standard |
| Ab welchem freien Platz wird bereinigt, und womit? | `OPERATIONS.md` | Standard |
| In welcher Sprache und nach welchen Mustern entstehen Code und Dateien? | `CONVENTIONS.md` | Standard |

Die reservierten Dateien liegen in `.qatlas-brain/`. Eine Antwort gilt auch, wenn sie in den nativen
Projektanweisungen steht.

- **Standard:** Fehlt die Antwort, gilt, was der Modus dafür selbst festlegt. Frage nicht nach.
- **klären:** Fehlt die Antwort, kann der Modus, der sie braucht, nicht arbeiten. Kläre sie mit dem Nutzer,
  bevor du auf ihr aufbaust.

## Antwort suchen

Suche eine Antwort nach „Quellen“ in [der Navigation](../../qatlas-core-navigation/SKILL.md), bevor du sie
als fehlend wertest. Nimm nie einen Standard, wo eine Quelle etwas anderes sagt.

## Fehlende Antwort

- **`goal`:** Prüfe die Fragen, die der Plan berührt. Kläre eine fehlende Antwort im Gespräch, auch eine mit
  Standard, wenn der Plan vom Standard abweicht.
- **`shape`:** Beantworte jede Frage, die die Tasks des Zuschnitts brauchen. Lege eine fehlende Antwort mit
  `klären` jetzt als Entscheidung vor, statt sie dem Lauf zu überlassen.
- **`run`:** Beantworte vor dem Start jede Frage zu Lauf, Prüfung und Auslieferung. Eine fehlende Antwort mit
  `klären` gehört in die gebündelte Rückfrage vor dem Start.
- **`review`:** Beantwortet der Nutzer mit einer Übergabe eine dieser Fragen, halte die Antwort fest.

Halte jede Antwort des Nutzers an ihrem Ort fest, nach [Projektwissen aktuell
halten](../../qatlas-core-filing/references/playbook-keep-current.md).
