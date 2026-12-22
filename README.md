---
edit: locked
---

# Qatlas

Qatlas gibt Coding-Agents wie Claude Code und Codex ein Gedächtnis und eine Ordnung, die im Repo liegen. So
weiß die nächste Sitzung, der andere Agent und das zweite Gerät, was im Projekt gilt.

| Ohne Qatlas | Mit Qatlas |
|---|---|
| Jede Sitzung beginnt bei null | Projektwissen, Entscheidungen und Memory liegen im Repo und werden beim Start geladen |
| Der Agent liest ganze Ordner, um etwas zu finden | Ein Einstieg nennt, welche Datei vor welcher Arbeit zu lesen ist |
| Dateien landen irgendwo | Jede Datei hat einen festen Ort und einen festen Namen |
| Aufgaben stehen in Chats und Notizen | Je Projekt gibt es genau ein Planungssystem, im Repo oder extern |
| Parallele Agenten überschreiben sich | Jede Aufgabe bekommt einen eigenen Arbeitsbaum und einen eigenen Pull Request |
| Zugangsdaten rutschen in einen Commit | Eine Prüfung sucht vor jedem Commit nach Zugangsdaten und personenbezogenen Daten |

Immer gilt:

- Deine Anweisungen und die des Projekts gehen vor.
- Von selbst wirkt nur Kontext. Werkzeuge und Modi startest du.
- Qatlas ordnet und erklärt. Es entscheidet nicht für dich.

## Installation

Du brauchst Claude Code oder Codex, Git und Node.js ab Version 18.15.

**Claude Code**

```text
/plugin marketplace add castrowithcee/qatlas
/plugin install qatlas@qatlas
```

Ein Update holen `claude plugin marketplace update qatlas` und `claude plugin update qatlas@qatlas`.

**Codex**

```text
codex plugin marketplace add castrowithcee/qatlas
codex plugin add qatlas@qatlas
```

Starte danach eine neue Sitzung. Ein Update holt `codex plugin marketplace upgrade qatlas`.

**Empfohlen für Claude Code: Verdichtung später auslösen**

Claude Code fasst lange Sitzungen bei Modellen mit 1M-Kontext ohne eigene Einstellung schon bei rund 400.000
Tokens zusammen. In langen Läufen von `qatlas run` gehen dabei Details verloren. Am sichersten hebst du die Grenze
vor dem ersten Lauf an, auf jedem Gerät einmal, in `~/.claude/settings.json`:

```json
"autoCompactWindow": 900000
```

`/autocompact 900k` hebt die Grenze nur für das gerade gewählte Modell an, eine neue Modellversion fällt auf den
Standard zurück. Die Anhebung ist keine Voraussetzung. Lange Sitzungen können damit mehr Tokens verbrauchen. Liegt die
Grenze unter 600.000, weist Qatlas dich einmal je Gerät und bei jedem Start von `qatlas run` darauf hin.

## Erste Schritte

Einen Skill rufst du in Claude Code mit `/<name>` auf, in Codex mit `$<name>` oder über das Menü `/skills`.

1. `qatlas-core init` richtet das Projekt ein und ersetzt nichts Vorhandenes.
2. `qatlas-help` führt dich durch alles Weitere.
3. `qatlas-core doctor` prüft den Zustand und ändert nichts.

## Die Modi

Jeder Modus dient einem eigenen Zweck. Du rufst sie in beliebiger Reihenfolge auf, und keiner startet einen
anderen.

| Modus | Aufruf | Was passiert |
|---|---|---|
| Ziel klären | `qatlas goal` | Im Gespräch wird eine Idee zu einem bestätigten Ziel oder verworfen |
| Zuschneiden | `qatlas shape` | Aus Gespräch, Datei oder Backlog werden ausführungsreife Aufgaben im Planungssystem |
| Ausführen | `qatlas run` | Agenten arbeiten die Aufgaben ab, ohne dass du dabei bist |
| Abschließen | `qatlas review` | Du bekommst vorgelegt, was nur du entscheiden, ausprobieren oder tun kannst |

## Fehler melden

Unter https://github.com/castrowithcee/qatlas/issues mit der Vorlage für Fehlermeldungen. Trage dort keine
privaten Projektdaten ein.

## Lizenz

MIT, siehe `LICENSE`. Übernommene Inhalte und ihre Lizenzen nennt die Datei `THIRD-PARTY-LICENSES.md` im
jeweiligen Plugin.
