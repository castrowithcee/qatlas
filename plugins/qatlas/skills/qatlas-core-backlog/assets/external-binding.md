---
description: >
  Verweist auf das externe maßgebliche Planungssystem und bindet Zugang, Statusmerkmale, Reihenfolge und
  Lesepolitik ohne lokalen Spiegel.
edit: shared
---

# Backlog

- [<projekttitel>](<kanonische-url>) - <anbieter, owner oder workspace und objekt> ist das einzige
  maßgebliche Planungssystem.

## Bindung

- **Zugang:** <werkzeug oder verbindung für lesen und schreiben, nötige laufzeitvoraussetzung, keine secrets>
- **Arbeitspakete:** <objekttyp und container, ein objekt pro task>
- **Entwürfe:** <wo unausgereifte arbeit und ideen leben>
- **Epics:** <merkmal am issue, an dem ein epic erkennbar ist, etwa typ, label oder titelpräfix, und wie es
  schließt>
- **Bereiche:** <merkmal am issue, an dem der bereich eines tasks erkennbar und filterbar ist, etwa label
  oder feld, sonst "keine">
- **Größe:** <merkmal am issue, das die größe eines tasks trägt und in der übersicht lesbar ist, etwa label
  oder feld, sonst "keine">
- **Art:** <merkmal am issue, an dem ein bug erkennbar ist, etwa typ oder label, sonst "keine">
- **Status:** `draft` = <merkmal>, `ready` = <merkmal>, `in-progress` = <merkmal>, `review` = <merkmal>,
  `waiting` = <merkmal>, `deferred` = <merkmal>. <wie ein wechsel das bisherige merkmal ersetzt>
- **Abschluss:** `done` = <merkmal und schreibschritt>, verworfen = <merkmal>, Duplikat = <merkmal>
- **Reihenfolge:** <woran erkennbar ist, welcher `ready`-task zuerst drankommt, und wo abhängigkeiten in der
  übersicht lesbar stehen, etwa als beziehung „blocked by“ oder feld>
- **Kopplung:** <merkmal am issue, das tasks verbindet, die dieselben stellen umbauen, in der übersicht
  lesbar, etwa beziehung, label oder feld, sonst "keine">
- **Anspruch:** <woran erkennbar ist, wer einen task bearbeitet>
- **Aktueller Datensatz:** <objekt oder felder mit dem vollständigen aktuellen taskvertrag>
- **Historie:** <kanal für kommentare oder verlauf, nicht maßgeblich>
- **Lesepolitik:** <was eine übersicht liest und wann der vollständige datensatz oder die historie>
- **Lokaler Spiegel:** keiner

<!-- Nach .qatlas-brain/backlog/BACKLOG.md kopieren, alle Platzhalter ersetzen und diesen Kommentar
     entfernen. -->
