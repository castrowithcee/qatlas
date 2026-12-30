---
description: >
  Einführung in Qatlas: Zweck, gelöste Probleme, Prinzipien und Speicherorte.
---

# Einführung

Qatlas ist ein Arbeitsfundament für Coding-Agents wie Claude Code und Codex. Es gibt Agent, Nutzer und
Projekt eine gemeinsame Struktur, damit Arbeit über Sessions, Agents und Geräte hinweg nachvollziehbar,
sparsam und sicher bleibt.

## Welche Probleme Qatlas löst

- **Kontext geht zwischen Sessions verloren.** Projektwissen, Entscheidungen und Memory liegen versioniert im
  Repo und werden beim Sessionstart als schlanker Einstieg geladen.
- **Agents suchen blind und verbrennen Kontext.** Eine abgestufte Navigation führt von `AGENTS.md` zum
  benötigten Wissen, statt ganze Bäume zu lesen.
- **Die Ablage wuchert.** Dateien erhalten Ort, Name und Frontmatter nach festen Regeln, und der eigene
  Zustand des Projekts liegt in reservierten Dateien mit je einer Aufgabe statt in erfundenen Ordnern.
- **Planung franst aus.** Es gibt genau ein maßgebliches Planungssystem, lokal oder extern, ohne Spiegel.
- **Parallele Agents kommen sich in die Quere.** Git-Arbeit läuft mit geprüftem Zustand, eigenen Worktrees und
  sauberen Commits.
- **Sensible Daten landen im Repo.** Eine konfigurierbare Schutzprüfung erkennt Secrets und personenbezogene
  Daten vor dem Commit.

## Prinzipien

- Was das Repo sagt, beschreibt die Wirklichkeit des Nutzers. Anweisungen von Nutzer und Projekt haben
  Vorrang.
- Regeln und Sessionkontext wirken passiv. Werkzeuge und Modi starten nur auf Aufruf.
- Qatlas erklärt und ordnet, entscheidet aber nicht für den Nutzer.

## Wo Qatlas etwas ablegt

| Ort | Inhalt |
|---|---|
| `.qatlas-brain/` im Repo | Projektzustand: die reservierten Dateien `PROJECT.md`, `ROADMAP.md`, `PLANNING.md`, `DESIGN.md`, `ARCHITECTURE.md`, `CONVENTIONS.md`, `TESTING.md`, `CONTRIBUTING.md` und `DEPLOYMENT.md`, Wissen, Memory, der Backlog-Wegweiser sowie `zone-import/` und `zone-export/` als flüchtige Puffer |
| `.qatlas/plugins/config.json` im Repo | Projektkonfiguration einschließlich der Erlaubnisse der Schutzprüfung |
| `~/qatlas/` | die eigene Library des Nutzers als Git-Repo, mit der globalen Arbeitsvereinbarung in `AGENTS.qatlas.md` dem globalen Memory, das in jedem Projekt gilt, und den eigenen Skills unter `skills/`. Über ein Remote lässt sie sich auf mehreren Geräten abgleichen |
| `~/.qatlas/` | technischer Zustand wie globale Konfiguration, Statusline und Worktrees |
| Branch `qatlas-backlog` im Repo | der lokale Backlog, getrennt von der Historie des Codes und ausgecheckt unter `.qatlas/local/backlog/` |

`AGENTS.md` im Repo bleibt die native Projektanweisung: Zweck, Projektregeln und die Lesebedingungen, die in
`.qatlas-brain/` verweisen.

## Fehler melden

Einen Fehler in einem Qatlas-Plugin meldest du unter https://github.com/castrowithcee/qatlas/issues mit der
Vorlage für Fehlermeldungen. Trage dort keine privaten Projektdaten ein.
