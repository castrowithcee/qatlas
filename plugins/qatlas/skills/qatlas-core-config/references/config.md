---
description: >
  Qatlas-Einstellungen: Orte der Konfiguration, Vererbung, Blöcke, Schlüssel und ihre Wirkung.
---

# Konfiguration

Qatlas liefert jeden Standardwert mit. Es gibt zwei optionale JSON-Dateien. Jede enthält nur, was von den
Standardwerten abweicht. Init schreibt in einem neuen Projekt nur das Datum der ersten Prüfung des Wissensraums.
Eine fehlende Datei ist kein Fehler.

| Datei | Blöcke | Zweck |
|---|---|---|
| `~/.qatlas/plugins/config.json` | `protection`, `memory`, `audit`, `statusline`, `run`, `backlog`, `library` | Nutzerweite Einstellungen für alle Projekte |
| `<repo>/.qatlas/plugins/config.json` | `protection`, `memory`, `audit` | Versionierte Projektwerte: Ein gesetzter Wert überschreibt den nutzerweiten, ein fehlender erbt. Ein geänderter Projektwert gilt für die Schutzprüfung vor dem Commit erst, wenn die Datei mit ihm gestagt ist, für den lokalen Backlog erst, wenn sie mit ihm committet ist |

Den Block `run`, auch die Zahl gleichzeitiger Pakete je Projekt und für den Rechner, erklärt die
[Lauf-Konfiguration](../../qatlas/modes/run/playbook-run-config.md).

Jede Datei trägt `"format": 1`. Ohne diese Angabe ist sie ungültig. Ein Block in der falschen Datei und ein
unbekannter Schlüssel werden ignoriert. Doctor meldet beide. Eine ungültige Datei oder ein ungültiger Wert in
`protection` oder `memory` macht die Schutzprüfung vor dem Commit unmöglich (Exit 3), bis die Datei repariert
ist. Ist die Nutzerdatei kein gültiges JSON oder fehlt ihr `"format": 1`, stoppt zudem das Statusline-Setup.

```json
{
  "format": 1,
  "protection": { "personal-data": "warn" },
  "memory": { "enable": false }
}
```

## `protection` und `memory`

| Schlüssel | Datei | Wirkung |
|---|---|---|
| `protection.secrets` | beide | `block` oder `allow` für Secrets vor dem Commit, auch im lokalen Backlog, Standard `block` |
| `protection.personal-data` | beide | `block`, `ask`, `warn` oder `allow` für personenbezogene Daten, Standard `ask` |
| `protection.allow` | beide | Erlaubnisse bestätigter Fehlalarme |
| `memory.enable` | beide | `false` schaltet das Repo-Memory unter `.qatlas-brain/memory/` und das globale unter `~/qatlas/memory/` ab, Standard `true`. Eingeschaltet lehnt Qatlas in einem eingerichteten Projekt in Claude Code jeden Schreibversuch eines Dateiwerkzeugs ins lokale Memory des Hosts ab und nennt das Repo-Memory als Ziel |

`block` verhindert den Schritt, `ask` fragt vorher, `warn` meldet nur, `allow` prüft nicht. Eine bestandene
Prüfung bleibt stumm. Ob ein Repo öffentlich oder privat ist, leitet Qatlas nicht ab. Die Projektkonfiguration
drückt diese Absicht aus.

Ein vom Nutzer bestätigter Fehlalarm für `personal-data` kann dauerhaft erlaubt werden, damit spätere
Commits ihn nicht erneut melden. Die Erlaubnis gilt nur für `personal-data` mit `ask` oder `warn`. Secrets und
`block` lassen sich nie erlauben, und geänderter Inhalt wird erneut gemeldet. Ein Eintrag enthält nur
Kennungen, keinen Klartext. In der Projektdatei ist er im Commit sichtbar, in der Nutzerdatei gilt er sofort
und nur auf diesem Rechner. Trage ihn im Ablauf
[Commit und Push](../../qatlas-core-git/references/playbook-commit.md) ein.

## `audit`

Der Block steuert die wiederkehrende Prüfung des Wissensraums. Ist sie fällig, meldet es der Sessionstart in jeder
Session, bis sie erledigt, verschoben oder abgeschaltet ist. Ohne Datum gilt sie als fällig. Ein ungültiger Wert
schaltet sie ab.

| Schlüssel | Datei | Wirkung |
|---|---|---|
| `audit.mode` | beide | `remind` weist hin und wartet auf den Nutzer, `auto` prüft und zieht ohne Rückfrage glatt, was keine Aussage ändert, `off` schaltet ab, Standard `remind` |
| `audit.days` | beide | Tage bis zur nächsten Prüfung, gerechnet ab einer erledigten, Standard 30 |
| `audit.next` | Projekt | Datum der nächsten Prüfung als `YYYY-MM-DD`. Setze es nur mit `node <plugin-root>/scripts/qatlas-audit.js`, nach einer Prüfung mit `--done`, zum Verschieben mit `--until <YYYY-MM-DD>` |

Erkläre dem Nutzer vor `auto`, dass Qatlas dann auch Dateien mit `edit: locked` umordnet und das Ergebnis lokal
committet. In einem fremden oder geteilten Repo wirkt die Projektdatei bei allen, die daran arbeiten.

## `library`

Der Block gilt nur nutzerweit und nur auf diesem Gerät. Ein ungültiger Wert schaltet seine Funktion ab.

| Schlüssel | Wirkung |
|---|---|
| `library.commit` | `true` committet am Ende jeder Antwort und beim Sessionstart, was sich in der Library `~/qatlas/` geändert hat, `false` nicht, Standard `true` |
| `library.sync` | `full` holt beim Sessionstart vom Remote und pusht neue Commits am Ende einer Antwort, `read` holt nur, `off` macht beides nicht, Standard `off`. Ohne eingerichteten Upstream geschieht nichts |
| `library.skills.enable` | `true` gleicht beim Sessionstart die Zugänge der Hosts zu den Skills unter `~/qatlas/skills/` ab, `false` meldet nur einmal je Gerät, wenn ein Host sie nicht erreicht, Standard `false`. Schalte es nur über `qatlas-skill sync` ein, das vorher die Hosts prüft |
| `library.skills.exclude` | Liste der Skills, die auf diesem Gerät keinen Zugang bekommen |

Lies [Library abgleichen](library-sync.md), bevor du ein Remote einrichtest, `library.sync` änderst oder eine Meldung
unter `QATLAS LIBRARY` bearbeitest.

Uncommittet bleibt alles, solange ein Secret darin steht, jemand Änderungen gestagt hat, ein Merge oder Rebase
läuft oder die Library in einem größeren Repo liegt, ebenso `zone-import/`, `zone-export/` und jede Datei über
10 MB. Personenbezogene Daten halten den Commit nur mit `block` auf, den Push mit `library.sync` auch mit `ask`. Mit `warn` pusht Qatlas und meldet es.
Pusht der Nutzer selbst, prüft das niemand. Nenne ihm das, bevor er für die Library ein Remote einrichtet.

## `backlog`

Der Block gilt nur nutzerweit und ist die eigene Vorgabe für jeden neuen lokalen Backlog. Jeder der vier
Schlüssel `status`, `type`, `labels` und `custom` ersetzt die ausgelieferte Auswahl dieses Felds, ein
fehlender behält sie. Ein begonnener Backlog trägt seine Auswahl selbst und liest den Block nicht mehr.
Solange die Nutzerdatei ungültig ist oder der Block einen Fehler oder einen unbekannten Schlüssel enthält,
beginnt deshalb kein lokaler Backlog. Doctor meldet beides.

```json
{
  "format": 1,
  "backlog": {
    "type": [{ "name": "task" }, { "name": "bug" }, { "name": "idea", "work": false }],
    "labels": ["frontend", "backend"],
    "custom": { "priority": ["high", "normal", "low"], "kunde": null }
  }
}
```

- `status` ist eine Liste aus `name` und `means`, einem Status der Backlog-Norm oder `null`. Jeder Status der
  Norm braucht mindestens einen Wert. Stehen mehrere dafür, schreibt Qatlas den ersten.
- `type` ist eine Liste aus `name` und optional `"work": false` für einen Typ ohne Status, etwa eine Idee.
- `custom` nennt eigene Felder: mit einer Liste als Auswahl, mit `null` für freien Text.

Zugangsdaten gehören nie in eine `config.json`.
