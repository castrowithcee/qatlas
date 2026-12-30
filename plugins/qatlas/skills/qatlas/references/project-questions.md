---
description: >
  Karte der Fragen, die ein Projekt für die Modi beantwortet, je mit dem Ort der Antwort, dazu der
  Umgang jedes Modus mit einer fehlenden Antwort.
---

# Fragen ans Projekt

Diese Fragen beantwortet das Projekt, nicht dieser Skill. Die Karte ist ein Wegweiser: Sie nennt je Frage
nur, wo die Antwort steht.

| Frage | Ort der Antwort |
|---|---|
| Was soll das Projekt sein, und was nicht? | `PROJECT.md` |
| Wie soll sich eine Funktion oder ein Bereich verhalten? | `project/`, genannt in `PROJECT.md` |
| Was steht im Fokus, und welche Reihenfolgen sind zwingend? | `ROADMAP.md` |
| Was muss ein Zuschnitt mitziehen? | `PLANNING.md` |
| Wie sieht die Oberfläche aus, wie bedient sie sich, und welcher Entwurf ist maßgeblich? | `DESIGN.md` |
| Wie sind Daten, Schnittstellen und Rechte gebaut? | `ARCHITECTURE.md` |
| Wo liegt die Planung, und woran zeigt sie einen Status und den Bereich eines Tasks? | `backlog/BACKLOG.md` |
| In welchem Repo liegt der Code, den ein Task ändert? | `AGENTS.md` oder `ARCHITECTURE.md` |
| Auf welchem Branch im Remote landet die Arbeit eines Laufs? | `CONTRIBUTING.md` |
| Darf ein Lauf pushen, Pull Requests öffnen und mergen, und mit welchen Mitteln? | `CONTRIBUTING.md` |
| In welcher Form wird gemergt, und ist Auto-Merge erlaubt? | `CONTRIBUTING.md` |
| Welche Prüfung meldet den Status am Commit? | `TESTING.md` |
| Welche Prüfungen laufen vor einem Push, und welche Ressource ist exklusiv? | `TESTING.md` |
| Wie entstehen Version, Tag, Release und Auslieferung, und wer gibt sie frei? | `DEPLOYMENT.md` |
| Ab welchem freien Platz wird bereinigt, und womit? | `TESTING.md` |
| In welcher Sprache und nach welchen Mustern entstehen Code und Dateien? | `CONVENTIONS.md` |

Die reservierten Dateien liegen in `.qatlas-brain/`. Eine Antwort gilt auch, wenn sie in den nativen
Projektanweisungen steht. Was jede Datei darüber hinaus beantwortet, nennen die Kernfragen in [Reservierte
Datei füllen](../../qatlas-core-filing/references/playbook-reserved-files.md).

## Antwort suchen

Suche eine Antwort nach „Quellen“ in [der Navigation](../../qatlas-core-navigation/SKILL.md), bevor du sie
als fehlend wertest. Fehlt sie, gilt, was der Modus für diesen Fall festlegt: sein Standard oder die Klärung
mit dem Nutzer. Nimm nie einen Standard, wo eine Quelle etwas anderes sagt.

## Fehlende Antwort

- **`goal`:** Prüfe die Fragen, die das Ziel berührt, und kläre im Gespräch, wo es eine Antwort braucht, die
  fehlt oder vom Standard abweicht.
- **`shape`:** Beantworte jede Frage, die die Tasks des Zuschnitts brauchen. Lege eine fehlende Antwort, ohne
  die ein Lauf nicht startet, jetzt als Entscheidung vor, statt sie dem Lauf zu überlassen. Bindet das
  Projekt den lokalen Backlog, sage vor dem Zuschnitt, dass ein Lauf mit ihm nicht startet, und lege vor, ob
  zuerst ein anderes Planungssystem nach [der Backlog-Norm](../../qatlas-core-backlog/SKILL.md) angebunden
  wird.
- **`run`:** Beantworte vor dem Start jede Frage zu Lauf und Prüfung. Fragen zur Auslieferung halten einen
  Lauf nicht an, weil er nichts ausliefert.
- **`review`:** Beantwortet der Nutzer mit einer Übergabe eine dieser Fragen, halte die Antwort fest.

Halte jede Antwort des Nutzers an ihrem Ort fest, nach [Projektwissen aktuell
halten](../../qatlas-core-filing/references/playbook-keep-current.md).
