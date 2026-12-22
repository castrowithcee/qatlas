---
description: >
  Die Statusline des aktuellen Hosts einrichten und konfigurieren: den Qatlas-Renderer unter Claude Code, die
  native TUI-Fußzeile unter Codex CLI.
---

# Statusline konfigurieren

Konfiguriere die Statusline des Hosts, auf dem dieser Skill läuft. Bestimme den Host aus der aktuellen
Session, nie aus installierten Konfigurationsordnern. Claude Code und Codex können beide auf einem Gerät
installiert sein.

## Wann

- Nur auf direkte Bitte des Nutzers. Das erste Setup ändert die globale Nutzerkonfiguration und darf nie
  automatisch starten.
- Unter Codex ist das Ziel die CLI-TUI. Wird der Skill aus der Desktop-App oder einer IDE aufgerufen,
  konfiguriere künftige CLI-Sessions und sage deutlich, dass die Fußzeile in der aktuellen Oberfläche nicht
  erscheint.

## Aufruf ohne Argumente

Prüfe zuerst, ob die Statusline schon eingerichtet ist: unter Claude Code zeigt `statusLine` in
`~/.claude/settings.json` auf `~/.qatlas/plugins/statusline.js` und die Datei existiert, unter Codex gibt es
eine Liste `status_line`.

- Ist sie es nicht, richte sie ein.
- Ist sie es, ändere nichts. Nenne in einem Satz, was vom Standard abweicht, und frage, ob der Nutzer sie
  anpassen, mit `reset` auf den Standard zurücksetzen oder entfernen will.

## Plugin-Root

Verwende das vom Router aufgelöste `<plugin-root>`. Setze vor einem Skriptaufruf den echten absoluten Pfad
ein. Schreibe ihn nie fest ein, denn der Installationspfad trägt die Version.

## Claude Code

Ändere das Aussehen nur über den optionalen Block `statusline` in `~/.qatlas/plugins/config.json`. Er enthält
allein Abweichungen von den ausgelieferten Standardwerten. Bearbeite nie die Kopie des Renderers unter
`~/.qatlas/plugins/`.

### Einrichten

1. Führe aus: `node "<plugin-root>/scripts/qatlas-statusline-claude.js" setup`
2. Sage, dass die Zeile mit der nächsten Interaktion erscheint und eine frühere Claude-Statusline ersetzt.
3. Frage, ob das Layout passt. Schneidet der dynamische Umbruch Widgets ab oder verhält er sich im Terminal
   schlecht, setze `"layout": "fixed"` im Block `statusline`.

Nenne dem Nutzer aus der Ausgabe des Skripts, was es angelegt und was es beiseitegelegt hat. Einen früheren
`statusLine`-Eintrag der `~/.claude/settings.json` stellt `remove` wieder her. Das Setup schreibt keine
`config.json`, und nach einem Plugin-Update ist kein neues Setup nötig.

### Zurücksetzen

Bei `reset`:

1. Fehlt der Block `statusline` in `~/.qatlas/plugins/config.json`, sage, dass der Standard schon gilt, und
   ändere nichts.
2. Zeige sonst, welche eigenen Einstellungen verloren gehen, und hole die Zustimmung des Nutzers ein.
3. Entferne nur den Block `statusline`. Schreibe keine Standardwerte hinein, denn ohne Block gelten auch
   künftig geänderte Standardwerte. Alle anderen Blöcke bleiben unverändert.
4. Prüfe die Datei mit `node "<plugin-root>/scripts/qatlas-doctor.js"`.

### Entfernen

Führe aus: `node "<plugin-root>/scripts/qatlas-statusline-claude.js" remove`

Das Skript stellt den früheren `statusLine`-Eintrag wieder her oder entfernt den Qatlas-Eintrag, löscht
Renderer- und Loader-Kopie und überlässt den Block `statusline` dem Nutzer. Ein Eintrag, der
nicht der Qatlas-Renderer ist, bleibt unverändert. Sage, dass die Änderung mit der nächsten Interaktion
sichtbar wird.

### Widgets

Ohne `widgets` im Block `statusline` gelten Auswahl und Reihenfolge des Standards, auch künftig geänderte. Im
Standard ist nur `out` aus, und nur `model` und `thinking` tragen kein Label. Ein Objekt `widgets` ist die
Auswahl: Ein aufgeführtes Widget erscheint, außer es trägt `"on": false`. Fehlende Widgets bleiben aus, neu
ausgelieferte ebenso. Bei `layout: wrap` bestimmt die Reihenfolge der Einträge auch die Renderreihenfolge.
Jeder Eintrag ist ein Objekt, übernimmt die Standardwerte seines Widgets und überschreibt nur, was er selbst
setzt. `"dir": {}` zeigt das Widget im Standardaussehen.

`model` | `thinking` | `dir` | `branch` | `diff` | `out` | `context` | `session` | `session-reset` |
`weekly` | `weekly-reset` | `method` | `cost`

- Git-Widgets verschwinden außerhalb eines Repos.
- Nutzungslimits brauchen ein Abonnement und verschwinden bei API-Nutzung. `method` macht den Grund sichtbar.
- Unbekannte Widget-Namen und Einträge, die kein Objekt sind, werden ignoriert. Doctor meldet sie.

### Teile und Farben

Gestalte ein Widget über seine Teile, je ein Objekt mit `fg`, `bg` und `bold` im Widget-Eintrag, etwa
`"cost": { "value": { "fg": "green" } }`:

- `label`: jedes Widget
- `value`: jedes Widget außer `diff`, bei `context`, `session` und `weekly` der Prozentwert
- `add`, `del`, `sync`: `diff`
- `bar`: `context`, `session`, `weekly`
- `suffix`: `context`

Was ein Teil nicht setzt, nimmt er für `label` aus `defaults.label`, für jeden anderen Teil aus
`defaults.value`. Ist auch das leer, bleibt die Terminalfarbe. Ein leerer String setzt keine eigene Farbe,
`"bold": true` am Teil oder im Standard macht fett. `"label": { "on": false }` blendet das Label eines Widgets
aus, `"defaults": { "label": { "on": false } }` jedes Label, das sein Widget nicht wieder einschaltet. Der
Separator trägt dieselben Felder unter `separator`. Standard ist `"fg": "#aee414"` mit `"bold": true`.

`fg` und `bg` akzeptieren `#rgb`, `#rrggbb`, `rgb(r,g,b)` sowie `dim`, `cyan`, `green`, `yellow`, `blue`,
`magenta`, `orange`, `red`, `diffgreen` und `diffred`. `dim` wirkt nur als `fg`. `NO_COLOR` erzwingt reinen
Text.

Die Standardwerte stehen in `<plugin-root>/scripts/runtime/config-loader.js`. Schreibe nur Abweichungen davon
in den Block. Die ausgelieferte Palette passt zu dunklen Terminals. Für einen hellen Hintergrund setze
dunklere Farben unter `defaults` und je Widget. Ein neues Setup ist unnötig. Ersetze eine vorhandene
Widget-Auswahl nur mit Zustimmung des Nutzers.

### Balken

`bar`, `value` und `suffix` von `context`, `session` und `weekly` nehmen die Schwellenfarbe, sofern der Teil
kein eigenes `fg` setzt. Die Schwellen stehen unter `widgets.<widget>.bar.thresholds` als Liste von
`{ "from": <Prozent>, "fg": <Farbe> }`. Die höchste erreichte gewinnt. Eigene `thresholds` ersetzen die
Standardliste des Widgets vollständig. Der Kontextbalken misst das aktive Modellfenster, die Nutzungsbalken
ihre Limits.

### Argumente und Layout

Bei Wünschen wie `disable out, weekly-reset`, `enable method`, `put cost first`, `make cost green`,
`dim all labels` oder `hide all labels` schreibe nur die Abweichung in den Block `statusline` von
`~/.qatlas/plugins/config.json` und lege die Datei mit `"format": 1` an, falls sie fehlt. Schalte `on` um,
verschiebe einen Widget-Eintrag oder ändere den Stil seiner Teile. Fehlt `widgets`, trage zuerst alle im
Standard sichtbaren Widgets in ihrer Reihenfolge als leere Objekte ein, sonst verschwinden die nicht
genannten. Führe das Setup nicht erneut aus.

- `wrap` ist der Standard. Widgets fließen in der Reihenfolge von `widgets` von links nach rechts und
  umbrechen bei Bedarf.
- `fixed` nutzt vier feste Zeilen: model/thinking/dir, branch/diff, out/context/cost sowie Limits und
  method. Die Reihenfolge in `widgets` gilt dort nicht.
- `separator.text` setzt den Text zwischen den Widgets.

## Codex CLI

Codex besitzt den Renderer und feste native Felder. Die Quelle ist die Tabelle `[tui]` in
`$CODEX_HOME/config.toml`, ersatzweise `~/.codex/config.toml`. Lege keinen Codex-Renderer an und spiegle
diese Wahl nicht in den Block `statusline`.

### Einrichten

Führe aus: `node "<plugin-root>/scripts/qatlas-statusline-codex.js" setup`

Eine vorhandene Liste lässt das Setup ohne Optionen unverändert. Will der Nutzer stattdessen das
Qatlas-Preset, verfahre nach „Zurücksetzen“. Das Skript schreibt nur `tui.status_line` und
`tui.status_line_use_colors`, behält alle anderen Werte und Kommentare und weist doppelte oder gemischte
TOML-Definitionen zurück. Das Qatlas-Preset ist:

`model-with-reasoning` | `project-name` | `context-used` | `used-tokens` | `weekly-limit` |
`five-hour-limit` | `git-branch` | `branch-changes` | `permissions` | `approval-mode` | `context-window-size`

Bitte den Nutzer nach dem Setup um eine neue Codex-CLI-Session. Der native Picker `/statusline` ist die
maßgebliche Oberfläche, um die Felder interaktiv anzuzeigen, umzuschalten und zu ordnen.

### Zurücksetzen

Zeige bei `reset` die vorhandene Liste, die das Preset ersetzt, und hole die Zustimmung des Nutzers ein. Führe
dann aus: `node "<plugin-root>/scripts/qatlas-statusline-codex.js" setup --defaults --colors on`

### Entfernen

Führe aus: `node "<plugin-root>/scripts/qatlas-statusline-codex.js" remove`

Das Skript stellt die native Liste wieder her, die das Setup vorgefunden hat, oder entfernt das Preset samt
einer leer gewordenen `[tui]`-Tabelle. Bitte danach um eine neue Codex-CLI-Session.

### Native Unterschiede

- `branch-changes` zählt committete Änderungen gegenüber dem Standard-Branch. Es ist nicht Claudes
  nicht committeter Diff plus ein Zustand wie `dirty`, `push` oder `synced`.
- Token-Zähler sind für die Session kumulativ, nicht nur Claudes letzter `out`-Wert.
- Codex zeigt Kontext und primäre/sekundäre Nutzungslimits, aber nicht Kosten, Reset-Countdown, method oder
  die passenden Qatlas-Widgets.
- Codex setzt Layout und Separator. Farben kommen als eine native Einstellung aus dem aktiven Theme. Es gibt
  keine Qatlas-Palette je Widget.

### Argumente

Übersetze Änderungen in die nativen Optionen des Setup-Skripts:

- `--enable item[,item]`
- `--disable item[,item]`
- `--colors on|off`
- `--defaults` stellt das Qatlas-Preset wieder her

Ohne `--defaults` geht das Skript beim Ein- oder Ausschalten von der vorhandenen nativen Liste aus. Erkennt
es ein natives Feld nicht, verweise auf `/statusline`, statt einen Bezeichner zu raten. Verlangt ein
Argument Kosten, Reset-Timer, method, Farben je Widget, Separator oder Umbruch, melde genau diese
Claude-Funktion unter Codex als nicht unterstützt.
