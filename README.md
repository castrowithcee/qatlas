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

Drei Dinge gelten immer:

- Deine Anweisungen und die des Projekts gehen vor.
- Von selbst wirkt nur Kontext. Werkzeuge und Modi startest du.
- Qatlas ordnet und erklärt. Es entscheidet nicht für dich.

## Installation

Du brauchst Claude Code oder Codex, Git und Node.js ab Version 18.15. Fehlt Node, sagt der Start einer Sitzung
das in einer Zeile, und Qatlas lädt nichts.

**Claude Code**

```text
/plugin marketplace add castrowithcee/qatlas
/plugin install qatlas@qatlas
```

In der Kommandozeile heißt dasselbe `claude plugin marketplace add castrowithcee/qatlas` und
`claude plugin install qatlas@qatlas`. Ein Update holen `claude plugin marketplace update qatlas` und
`claude plugin update qatlas@qatlas`.

Setze für `qatlas run` in `~/.claude/settings.json` den Wert `"autoCompactWindow": 600000` oder mehr. Ohne
ihn verdichtet Claude Code bei Modellen mit 1M-Fenster schon nahe 400k Tokens, und ein Lead verliert mitten in
seinem Paket seinen Verlauf. Qatlas kann den Wert nicht selbst anheben. `qatlas-core doctor` meldet einen zu
kleinen.

**Codex**

```text
codex plugin marketplace add castrowithcee/qatlas
codex plugin add qatlas@qatlas
```

Starte danach eine neue Sitzung. Ein Update holt `codex plugin marketplace upgrade qatlas`.

Auf Windows ist Qatlas nicht am Gerät geprüft. Claude Code braucht dort Git for Windows, weil die Hooks in Git
Bash laufen. Ob sie unter Codex auf Windows laufen, ist offen.

## Erste Schritte

Einen Skill rufst du in Claude Code mit `/<name>` auf, in Codex mit `$<name>` oder über das Menü `/skills`.

1. `qatlas-core init` richtet das Projekt ein und ersetzt nichts Vorhandenes: Git-Repo, `AGENTS.md`,
   `CLAUDE.md`, `README.md`, den Wissensraum `.qatlas-brain/` und deine Bibliothek `~/qatlas/`.
2. `qatlas-help` führt dich durch alles Weitere.
3. `qatlas-core doctor` prüft den Zustand und ändert nichts.

## Die Modi

Vier Modi, jeder für einen eigenen Zweck. Du rufst sie in beliebiger Reihenfolge auf, in einer Session oder
in mehreren. Keiner startet einen anderen.

| Modus | Aufruf | Was passiert |
|---|---|---|
| Ziel klären | `qatlas goal [Idee, Task oder Datei] [--check]` | Im Gespräch wird eine Idee zu einem bestätigten Ziel oder verworfen |
| Zuschneiden | `qatlas shape [Datei, Task oder backlog]` | Aus Gespräch, Datei oder Backlog werden kleine, ausführungsreife Aufgaben im Planungssystem |
| Ausführen | `qatlas run [Scope] [--limit <n\|0>]` | Agenten arbeiten die Aufgaben parallel ab, ohne dass du dabei bist |
| Abschließen | `qatlas review [Scope]` | Du bekommst einzeln vorgelegt, was nur du entscheiden, ausprobieren oder tun kannst |

`goal` ist freiwillig. Wer weiß, was er will, beginnt mit `shape`, und Unreifes klärt `shape` selbst.

Ein Lauf bringt jede Aufgabe über einen Pull Request auf den Branch, den dein Projekt dafür nennt, sonst auf
den Hauptbranch. Als Nachweis zählt der Status, den eine Prüfung deines Projekts am Commit meldet. Der Lauf
braucht deshalb eine Code-Plattform, ein Planungssystem außerhalb des Repos und deine Erlaubnis für Push, Pull
Request und Merge. Er veröffentlicht nichts und liefert nichts aus.

Was dein Projekt anders macht als der Standard, etwa das Ziel der Integration oder die Form des Merges, steht
in seinen eigenen Dateien. Qatlas fragt danach, bevor es darauf aufbaut, und trägt deine Antwort dort ein.

### Arbeit ohne Pull Request

`qatlas-work` bietet dieselben vier Modi für Texte, Konzepte, Vorlagen oder
Büroarbeit. Der Lauf arbeitet Aufgaben, die aufeinander aufbauen, der Reihe nach ab und Unabhängiges parallel.
In einem Git-Repo sichert er jede Aufgabe als eigenen Commit und pusht nichts. Die mitgelieferte Aufgabenliste
im Repo genügt dafür.

## Was von selbst geschieht

- Beim Start einer Sitzung bekommt der Agent die Regeln von Qatlas, den Einstieg ins Projektwissen und die
  Übersicht von Memory und Planung.
- Nach einer Dateiänderung erinnert ein Hook an Regeln des Wissensraums, etwa wenn eine Datei zu lang wird.
- Was du ausdrücklich als dauerhaft sagst, trägt der Agent ins Projektwissen ein und nennt es dir in einer
  Zeile. Was er nur ableitet, schlägt er vor.
- Sein Memory führt der Agent im Repo. In Claude Code lehnt ein Hook Schreibversuche ins lokale Memory des
  Hosts ab und nennt das Repo als Ziel. Das lässt sich abschalten.
- Während eines Laufs setzen Hooks in Claude Code die eingestellte Modellwahl durch und halten die Sitzung
  offen, solange der Lauf nicht beendet ist.

Sonst schreibt Qatlas nur auf deinen Aufruf in dein Projekt.

## Wo Qatlas etwas ablegt

| Ort | Inhalt |
|---|---|
| `.qatlas-brain/` im Repo | Der Wissensraum: Absicht, Regeln, Wissen, Memory und die Bindung an die Planung |
| `.qatlas/plugins/config.json` im Repo | Einstellungen des Projekts |
| `.qatlas/local/` im Repo | Arbeitsdateien dieses Checkouts, nie versioniert |
| Branch `qatlas-backlog` im Repo | Die mitgelieferte Aufgabenliste, getrennt von der Historie des Codes |
| `~/qatlas/` | Deine Bibliothek mit der Arbeitsvereinbarung `AGENTS.qatlas.md`, die für alle Projekte gilt |
| `~/.qatlas/` | Technischer Zustand: persönliche Einstellungen, Statuszeile, Laufprotokolle, Arbeitsbäume |

## Plugins

| Plugin | Rolle |
|---|---|
| `qatlas` | Das Fundament und die einzige Standardinstallation |
| `qatlas-dev` | Optional. Methode für Codearbeit: die kleinste Änderung, die eine Aufgabe vollständig löst, dazu Review einer Änderung und Audit eines Repos |
| `qatlas-design` | Optional. Art Direction für Webseiten und App-Screens, geprüft in einem echten Browser |

Die optionalen Packs brauchen `qatlas`. `qatlas-design` braucht zusätzlich Node.js ab Version 22, Chrome, Edge
oder Chromium und Internetzugang. Es lädt Bilder aus offenen Sammlungen, und die fertige Seite bindet
Schriften und Skripte fremder Server ein, solange du sie nicht lokal ablegst.

## Unterschiede zwischen den Hosts

| Thema | Claude Code | Codex |
|---|---|---|
| Rollen im Lauf | eigene Agententypen für Lead und Worker | allgemeiner Subagent, der die Rollendatei liest |
| Modellwahl im Lauf | wird durchgesetzt | setzt allein der Agent |
| Lokales Memory des Hosts | Schreibversuche werden abgelehnt | nur per Anweisung, kein Hook erreicht es |
| Statuszeile | eigene Zeile mit 13 Bausteinen | Auswahl aus den eingebauten Feldern |

## Fehler melden

Unter https://github.com/castrowithcee/qatlas/issues mit der Vorlage für Fehlermeldungen. Trage dort keine
privaten Projektdaten ein.

## Lizenz

MIT, siehe `LICENSE`. Übernommene Inhalte und ihre Lizenzen nennt die Datei `THIRD-PARTY-LICENSES.md` im
jeweiligen Plugin.
