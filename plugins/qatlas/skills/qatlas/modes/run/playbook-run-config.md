---
description: >
  Den optionalen Block run der nutzerweiten config.json mit der Zahl gleichzeitiger Pakete je Lauf, Projekt
  und Rechner und mit Modell und Effort für Lead und jedes Worker-Profil lesen, Subagents damit starten und
  den Block einrichten oder prüfen.
---

# Lauf-Konfiguration

Der Block `run` in `~/.qatlas/plugins/config.json` ist optional und gehört dem Nutzer. Ändere ihn nur nach
seiner Zustimmung. Fehlt `hosts` oder dessen Abschnitt für den aktuellen Host, starte jeden Subagent des Laufs
ohne Modell und Effort. Was er dann erbt, bestimmt der Host.

```json
"run": {
  "profiles": { "light": "<Beschreibung>", "standard": "<Beschreibung>", "demanding": "<Beschreibung>" },
  "hosts": {
    "claude-code": {
      "lead": { "model": "opus", "effort": "medium" },
      "worker": {
        "light": { "model": "haiku", "effort": "low" },
        "standard": { "model": "sonnet", "effort": "high" },
        "demanding": { "model": "opus", "effort": "high" }
      }
    }
  }
}
```

`profiles` und `hosts` stehen nur gemeinsam. Die Beschreibungen unter `profiles` entscheiden, wie Arbeit
geschnitten wird. `hosts` trägt je Host (`claude-code`, `codex`) für `lead` und unter `worker`
für jedes Profil `model` und `effort`, jeweils als Text oder `null`.

## Gleichzeitige Pakete

Diese Schlüssel legen fest, wie viele Pakete gleichzeitig arbeiten, damit Läufe den Rechner nicht überlasten.
Sie sind unabhängig von `profiles` und `hosts` und ändern nicht die Paketgrenze des ganzen Laufs (`--limit`).

```json
{
  "format": 1,
  "run": {
    "max-packages-total": 12,
    "max-packages-per-run": 4,
    "projects": {
      "shop-app": { "max-packages-per-run": 8 },
      "notes": { "max-packages-per-run": 2, "enable": false }
    }
  }
}
```

| Schlüssel | Wirkung |
|---|---|
| `max-packages-per-run` | Höchstzahl gleichzeitiger Pakete eines Laufs, ganze Zahl ab 1, Standard 4 |
| `projects.<name>.max-packages-per-run` | Ausnahme für ein Projekt |
| `projects.<name>.enable` | Ohne Angabe `true`. Mit `false` bleibt der Eintrag stehen, und für das Projekt gilt der allgemeine Wert |
| `max-packages-total` | Obergrenze über alle Läufe des Rechners, ganze Zahl ab 1. Ohne Eintrag gibt es keine |

`<name>` ist der Name des Projektordners, bei Git des Hauptarbeitsbaums, nicht sein Pfad und nicht der Name
des Repos auf der Code-Plattform. Haben zwei Projekte denselben Ordnernamen, nenne eines mit dem Namen seines
Zustandsordners `<name>-uid<kennung>` unter `~/.qatlas/projects/`. Dieser Eintrag geht dem unter dem
Ordnernamen vor. Die Datei `path` in jedem Zustandsordner nennt den Projektpfad.

Liegt die Summe der Werte aller aktiven Läufe über `max-packages-total`, erhält jeder
`max-packages-total × eigener Wert / Summe`, abgerundet und mindestens 1: Aus 8, 2 und 4 werden bei 12 also 6,
1 und 3. Aktiv ist ein nicht beendeter Lauf, den `begin` noch nicht als verlassen wertet. Der eigene zählt
immer. Begonnene Pakete laufen weiter, ein neuer Wert wirkt beim nächsten Bilden von Paketen. Durch
„mindestens 1“ und begonnene Pakete kann die Summe der Pakete gewollt über der Obergrenze liegen. Ein
ungültiger Wert hält keinen Lauf an: Es gilt der nächste gültige, zuletzt der Standard, und ein ungültiges
`max-packages-total` wirkt wie keines.

`<run> report --brief` nennt den geltenden Wert als `maxConcurrentPackages`. Liegt er unter dem eigenen, nennt
es auch `ownMaxConcurrentPackages` und die Zahl der anderen aktiven Läufe als `otherRuns`. Nenne die
Verringerung dann mit Grund, etwa „Arbeitet mit 3 statt 4 Paketen, weil noch zwei andere Läufe laufen“.

Verlangt der Nutzer etwa „shop-app auf 8 Pakete“, gilt das für `projects.shop-app.max-packages-per-run`, aus
jedem Projekt heraus. Prüfe den Ordnernamen an den `path`-Dateien, zeige alten und neuen Wert und trage ihn
nach Zustimmung ein. Steht der Eintrag auf `"enable": false`, entferne das dabei.

## Lesen

Existiert der Block, lies ihn vor der Task-Auswahl. Seine `profiles` ersetzen die Profilbeschreibungen aus
„Einen Task ausführen“. Sind `profiles` oder `hosts` ungültig oder verlangt es der Nutzer, richte sie nach
„Einrichten und prüfen“ ein und starte keinen Task, bis das geklärt ist. Ein gültiger Eintrag hält den Lauf
nicht an, auch wenn ein Modell dir veraltet erscheint: Halte das nach „Nebenbefunde festhalten“ in [Einen Task
ausführen](playbook-task-execution.md) als Task fest und lege es im Abschlussblock unter `Entscheiden` vor.

Behandle die eingetragenen Rollen und Profile als Allowlist: Verwende weder ein anderes Modell noch einen
anderen Effort als eingetragen. `null` heißt, dass du den Wert beim Start weglässt und der Host ihn vererbt.
Bei `effort` ist das für ein Modell ohne Effort-Unterstützung nötig.

## Subagents starten

Starte den Lead mit Modell und Effort seiner Rolle, einen Worker mit Modell und Effort seines
Profils. Starte jeden anderen Subagent des Laufs, auch eine schreibgeschützte Analyse des Supervisors, als
Worker mit einem Profil. So:

- **Claude Code:** `model` und `effort` als Parameter des Aufrufs, einen Worker mit dem Subagent-Typ
  `qatlas:worker`. Lass einen Parameter weg, den der Block auf `null` setzt. Der Aufruf akzeptiert
  Modell-Aliase wie `haiku`, `sonnet` oder `opus`, keine vollständigen Modell-IDs. Bietet der Aufruf in der
  laufenden Version keinen Effort-Parameter, starte nichts, wofür der Block Effort setzt, und nenne ein Update
  von Claude Code als Voraussetzung. Lehnt der Host einen Start mit Verweis auf `run.hosts.claude-code` ab,
  wiederhole ihn mit einer dort genannten Kombination und umgehe die Ablehnung nicht über einen anderen
  Subagent-Typ.
- **Codex:** Setze Modell und Reasoning-Effort als Parameter des Starts explizit.

Wähle nur eine Stufe, die Host und Modell unterstützen. Ersetzt der Host das Modell oder den gewählten
Effort durch andere Werte, starte nicht mit dieser Rolle oder diesem Profil und weiche nicht auf eine andere
Effort-Stufe aus.

## Einrichten und prüfen

Als Supervisor erledige das vor dem ersten Paket. Als Lead frage bei einem Problem mit dem Block den
Supervisor.

- **Block oder `hosts` fehlt:** Ermittle die Modellwerte, die der Startaufruf des aktuellen Hosts nach „Subagents starten“
  annimmt, und die verfügbaren Effort-Stufen. Zeige `profiles` und `hosts` konkret ausgefüllt nur mit diesem Host,
  einschließlich `lead`, und frage, ob sie angelegt werden sollen. Schreibe keine
  Platzhalter. Lassen sich Werte nicht verifizieren, frage danach.
- **`hosts` vorhanden:** Prüfe Host, die drei Profile, `lead` und alle gewählten
  `worker`-Profile. Akzeptiere als Modellwerte nur, was der Startaufruf des Hosts annimmt. Deute bloße
  Familiennamen nicht selbst als Alias. Steht bei `lead` `effort: null` für ein Modell mit
  Effort-Unterstützung, schlage einen konkreten Effort vor. Prüfe die Einträge gegen die Auswahl, die im Host aktuell verfügbar
  ist, und verifiziere zweifelhafte oder neue Modelle anhand aktueller offizieller Host-Informationen. Ist ein
  Eintrag veraltet oder ein neues Modell plausibel besser für ein Profil, schlage die konkrete Änderung mit
  Begründung vor. Ersetze einen gültigen Eintrag nie stillschweigend durch ein neues Modell. Fehlt der
  Abschnitt des aktuellen Hosts und der Nutzer will einen, schlage seine konkret ausgefüllte Ergänzung vor.

Stoppe bei einem ungültigen Eintrag für `lead` oder einem Profil, das für den verlangten Task nicht nutzbar
ist, vor dem Beanspruchen des Tasks. Andere gültige Profile darfst du weiter nutzen. Behaupte keine Prüfung
der Modellverfügbarkeit, die der Host nicht erlaubt.
