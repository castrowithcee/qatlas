---
description: >
  Überblick über die expliziten Einstiegspunkte, die automatischen Core-Skills und die optionalen Packs von Qatlas.
---

# Skills

Qatlas trennt Skills, die nur der Nutzer startet, von Skills, die der Agent selbst lädt, wenn der Anlass
passt.

## Explizite Einstiegspunkte

- **`qatlas`:** die Modi `goal`, `shape`, `run` und `review` für Softwareentwicklung.
- **`qatlas-work`:** dieselben vier Modi für Arbeit ohne Code-Plattform.
- **`qatlas-project`:** ein Projekt einrichten, prüfen, in das gültige Layout übernehmen und seinen Wissensraum
  glattziehen.
- **`qatlas-core`:** seltene Verwaltung für dich und dein Gerät, also Statusline und Library.
- **`qatlas-skill`:** eigene Skills anlegen, verbessern, übernehmen und für jeden Host einbinden.
- **`qatlas-mode`:** Zusammenarbeitsmodi für den Rest der Session, etwa für Leser mit ADHS.
- **`qatlas-help`:** dieses Handbuch.

## Automatische Core-Skills

| Skill | Gilt, wenn | Zweck |
|---|---|---|
| `qatlas-core-navigation` | eine Anfrage Kontext aus dem Repo oder aus einer früheren Session braucht | Findet Wissen über Einstiegspunkte, Lesebedingungen und Frontmatter und liest aus der letzten Session nur das Gespräch |
| `qatlas-core-filing` | Dateien angelegt, geändert, verschoben oder importiert werden | Setzt Ort, Name und Frontmatter und hält Verweise konsistent |
| `qatlas-core-backlog` | Planungs- oder Taskarbeit ansteht, auch im Gespräch ohne Modus | Arbeitet im einzigen maßgeblichen Planungssystem nach dessen Regeln, schneidet Tasks zu, klärt sie im Gespräch bis `ready` und bindet oder wechselt das System auf Auftrag |
| `qatlas-core-git` | in einem Repo gearbeitet wird oder Commits und Pushes anstehen | Prüft den Zustand, schützt parallele Arbeit und hält Commits sauber |
| `qatlas-core-config` | eine Einstellung oder ein Nutzermodul angesehen, geändert oder eingerichtet wird | Kennt die Konfigurationsdateien, ihre Blöcke und die Module unter `~/.qatlas/plugins/hooks/` |

Jeder Core-Skill lädt zuerst nur seinen kurzen Kern und liest Details für die konkrete Operation.

## Optionale Packs

- **`qatlas-dev`:** Methode für Codearbeit, die kleinste Änderung, die den Task vollständig löst.
  `qatlas-dev-review` prüft eine Änderung und `qatlas-dev-audit` ein ganzes Repo.
- **`qatlas-design`:** Art Direction und ein strikter Hausstil für Webseiten und App-Screens, geprüft in einem
  echten Browser.