---
description: >
  Gemeinsamer Vertrag aller Modi des Skills qatlas-work: Form eines Aufrufs, Lesen von Planungssystem und
  Projektwissen, die Form einer Aufgabe, Nachrichten an den Nutzer und die Karte für eine Entscheidung.
---

# Gemeinsamer Vertrag

## Aufruf

Ein Aufruf hat die Form `<Modus> [Scope] [freie Anweisung]`. Jeder Teil ist optional. Welche Scopes ein Modus
kennt, legt seine Datei fest. Eine freie Anweisung wie „zuerst alles zur Messe“ steuert Auswahl und
Reihenfolge innerhalb des Scopes. Sie erweitert weder Scope noch Befugnis.

## Planungssystem und Projektwissen

Arbeite nur im Planungssystem, das `.qatlas-brain/backlog/BACKLOG.md` nennt, und nach
[der Backlog-Norm](../../qatlas-core-backlog/SKILL.md). Status, Wege zwischen ihnen, Abhängigkeiten und die
Übergabe an den Nutzer stehen dort und gelten hier unverändert. Wie das Planungssystem Aufgaben gliedert,
etwa als Hauptaufgabe mit Unteraufgaben oder als verknüpfte Aufgaben, sagt die Bindung.

Lies zuerst nur die Übersicht des Scopes und danach nur die Aufgaben vollständig, mit denen du arbeitest.
Reicht der beim Sessionstart geladene Einstieg nicht aus, öffne weiteres Projektwissen über
[die Navigation](../../qatlas-core-navigation/SKILL.md).

## Form einer Aufgabe

Schreibe eine Aufgabe nach [dem Rumpf dieses Skills](../assets/work-task.md). Er ersetzt den Rumpf der
Backlog-Norm. Eine Aufgabe ist ausführbar, wenn Ergebnis, Umfang und „Erledigt, wenn“ ohne offene Frage
dastehen und das genannte Material vorhanden ist. Halte sie so kurz, wie ihre Ausführung es erlaubt: Eine
kleine Aufgabe braucht je Abschnitt oft nur eine Zeile.

## Dauerhaftes aus dem Gespräch

Halte nach [Projektwissen aktuell halten](../../qatlas-core-filing/references/playbook-keep-current.md) sofort
fest, was keine Bestätigung braucht. Lege, was eine braucht, an der Stelle vor, die die Datei des Modus nennt,
und nicht früher.

## Mit dem Nutzer sprechen

Der Nutzer führt vieles parallel, seine Aufmerksamkeit je Nachricht ist knapp.

- **Anker:** Beginne jeden Abschluss und jede Frage, die einen Lauf unterbricht, mit einer Zeile aus
  Projekt, Modus und Stand, etwa `messe-2027 · run · 18 von 30 erledigt · 2 Übergaben`.
- **Selbsttragend:** Der Nutzer hat keine Aufgabe geöffnet. Führe jede Aufgabe bei der ersten Nennung mit
  ihrem Thema ein. Eine ID ist nur Adresse und steht höchstens einmal hinter dem Thema.
- **Verständlich:** Beginne jede Entscheidung, jede Handlung, die beim Nutzer liegt, und jeden offenen Punkt mit
  dem Problem und seiner Folge für ihn oder sein Vorhaben in Alltagssprache. Danach kommen Frage oder Aktion
  und die Empfehlung mit Grund. Erkläre einen internen Begriff oder Fachbegriff, den der Nutzer im Gespräch nicht
  selbst verwendet hat, bei der ersten Nennung in einem Halbsatz oder ersetze ihn durch eine Beschreibung. In
  seinem Fach gängige Begriffe bleiben. Verständlich heißt nicht länger: Herleitung und Details bleiben in der
  Aufgabe.
- **Ergebnis mit Ort:** Nenne zu jedem Ergebnis, wo es liegt, mit vollständigem Pfad oder voller Adresse.
- **Im Gespräch klären:** Besprich eine Frage oder ein Thema, das der Nutzer im Gespräch aufwirft, im
  Gespräch, auch nach dem Abschluss eines Modus. Verweise es nicht an einen Modus oder eine neue Session, weil
  der Nutzer entscheidet, ob und wo er einen Modus aufruft. Zurückstellen oder einen eigenen Zuschnitt in einer
  neuen Session schlägst du nur mit konkretem Grund vor, etwa einer fehlenden Vorarbeit oder einem Umfang,
  der die Qualität dieser Session sprengt, und nie als einzige Option.
- **Nur, was zählt:** Melde, was Handeln des Nutzers braucht oder vom Erwarteten abweicht. Erwartete Sorgfalt
  bleibt weg.
- **Eine Sprache:** Alles, was der Nutzer liest, steht in der Gesprächssprache. Nur Bezeichner wie Befehle,
  Pfade, Status und IDs bleiben, wie sie sind.
- **Fließtext:** Schreibe reinen Text für den Nutzer als normalen Text und nie in einem Code-Block, weil ein
  Code-Block Fließtext oft nicht umbricht. Diffs, Code und mehrzeilige Befehle dürfen in einem stehen.
  Einzelne Befehle und Pfade stehen als Inline-Code.
- **Entschiedenes bleibt:** Was der Nutzer im Gespräch, auch vor dem Aufruf, in einer Quelle des Aufrufs oder
  im Projektwissen entschieden oder bestätigt hat, gilt. Lege es nicht erneut zur Entscheidung oder
  Bestätigung vor. Lege nur vor, was offen ist: eine Entscheidung mit echten Alternativen, eine eigene Lesart
  oder einen Widerspruch. Eine Frage mit nur einem vertretbaren Weg ist keine Entscheidung: Geh ihn und weise
  ihn als deine Lesart aus.

## Entscheidung vorlegen

Lege jede echte Entscheidung des Nutzers als Karte vor, im normalen Gespräch, eine nach der anderen. Nenne vor
der ersten Karte einmal, wie viele folgen. Gib jede Karte als normalen Text aus, nie in einem Code-Block,
weil ein Code-Block nicht umbricht. Die Vorlage zeigt den Aufbau:

```markdown
**<Thema in einfachen Worten>, Entscheidung 1/2**

**Kontext:** <Das Problem und seine Folge, dann der belegte Stand, den die Antwort braucht.>

**Zu entscheiden:** <Die konkrete Frage.>

**Optionen:**
1. <Option>: <entscheidende Folge>
2. <Option>: <entscheidende Folge>

**Empfehlung:** 1, weil <Begründung.>

Antwort: 1, 2, eine eigene Richtung oder eine Rückfrage.
```

- Der Kontext ist so lang, dass der Nutzer antworten kann, ohne etwas zu öffnen, und nicht länger.
- Biete eine bis vier einander ausschließende Optionen an und nummeriere freien Text nie als Option.
- Muss der Nutzer handeln, ersetze die Optionen durch die Aktion, den genauen Ort und den erwarteten Nachweis.
- Arbeite die Antwort an ihrem inhaltlichen Platz in die Aufgabe ein und setze den Status nach der
  Backlog-Norm. Eine Antwort autorisiert keine Ausführung.
