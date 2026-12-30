---
description: >
  Arbeiten mit Qatlas von Init über die zweckgebundenen Modi goal, shape, run und review bis zur Pflege,
  wie sie in einer oder mehreren Sessions ineinandergreifen, und qatlas-work für Arbeit ohne Code-Plattform.
---

# Arbeitsablauf

1. **Einrichten:** `qatlas-project init` legt Git-Repo, Projektzustand, Projektanweisungen und die Nutzer-Library
   an, ohne etwas Vorhandenes zu ersetzen. `qatlas-project doctor` prüft den Zustand jederzeit.
   `qatlas-project audit` prüft den Inhalt des Wissensraums. Qatlas erinnert dich ohne Einstellung alle 30 Tage
   daran, und du kannst es verschieben, abschalten oder mit `audit.mode` auf `auto` von selbst laufen lassen.
2. **Ziel klären:** `qatlas goal <Idee>` klärt im Gespräch eine Idee, ein Vorhaben oder ein neues Feature,
   auch zum Start eines Projekts. Ergebnis ist ein Ziel mit beantworteten Fragen oder die Entscheidung, die
   Idee zu verwerfen. Das Ziel bleibt im Gespräch. Eine Datei entsteht nur auf deinen Wunsch.
   Mit `--check` bewerten vorab mehrere unabhängige Subagents die Idee, bevor ein Ziel geklärt wird.
3. **Shape:** `qatlas shape` hält bestätigtes Wissen aus dem geklärten Gesprächskontext fest und schneidet
   kleine, ausführungsreife Tasks zu. Ist ein Thema noch unreif, klärt es dieses selbst im Gespräch. Was an
   einem Task offen ist, bespricht es einzeln an diesem Task und legt ihn danach an. Auf einen besprochenen
   Task kommt es nur zurück, wenn eine spätere Entscheidung ihn verändert.
   `qatlas shape <Datei>` tut das für eine Datei. Es schneidet zuerst ausführungsreif, was als Nächstes dran
   ist, darin über alle berührten Bereiche zugleich, damit parallel gearbeitet werden kann, und darüber hinaus,
   solange es den Gegenstand gut genug versteht. Bereiche sind fachliche Teile des Produkts, die sich unabhängig
   voneinander entwickeln lassen, keine Phasen: Ein Task wartet nur auf ein Ergebnis, das er braucht. Nur den
   Rest hält es je Bereich als Epic im Planungssystem fest. Ist ein Issue nur eine Idee oder widerspricht es
   dem Projektwissen, fragt es zuerst, ob es überhaupt umgesetzt wird. `qatlas shape <Task>` und
   `qatlas shape backlog` sind Backlog Refinement: Entwürfe und Issues ohne Status reifen, offene Epics werden
   weiter geschnitten.
4. **Run:** `qatlas run` verteilt die ausführbaren Tasks unverändert auf unabhängige Pakete, bis zu vier im
   ganzen Lauf, mit `--limit <n>` bis zu `n`, mit `--limit 0` ohne Grenze. Wie viele Pakete gleichzeitig
   arbeiten, begrenzt deine Qatlas-Konfiguration, je Projekt und auf Wunsch für alle Läufe des Rechners
   zusammen, die sich die Obergrenze dann teilen. Du stellst das mit `qatlas-core-config` ein. Ein einzelnes
   Paket führt die Session, in der du `run` aufrufst, selbst. Mehrere lässt sie parallel von je einem eigenen
   Lead als Subagent abarbeiten und setzt selbst nichts um. Wer ein Paket führt, lässt große und in der
   Regel auch mittlere Tasks von Workern umsetzen und nimmt deren Ergebnisse ab. Kleine setzt er selbst um und
   lässt sie von einem frischen Worker abnehmen. Trägt ein Task keine Größe, schätzt der Lauf sie
   und nennt im Abschluss, wenn deine `BACKLOG.md` kein Merkmal dafür festlegt. Jeder Task landet über einen Pull Request auf dem
   Integrationsziel des Projekts im Remote, ohne eigene Vorgabe dem Hauptbranch, nachgewiesen allein durch den Status, den eine Prüfung des Projekts am
   Commit meldet. Wer ein Paket führt, landet seine Pull Requests selbst und schließt seine Tasks, auch wenn
   mehrere Pakete dasselbe Repo ändern. Nach dem letzten Merge stößt der Lauf eine Schlussprüfung an, wenn
   dein Projekt eine auf Anforderung nennt, und liest einmal den Status dieses Branches. Ist er rot, liest der
   Lauf zuerst das Log: Einen Fehler der Umgebung oder einen instabilen Test erfasst er als Task, eine
   Änderung aus dem Lauf nimmt er per Revert zurück oder korrigiert sie vorwärts, wenn dein Projekt das
   vorgibt, und eine unklare Ursache legt er dir vor. Endet ein Paket, bildet der Lauf aus inzwischen
   ausführbaren und übrigen Tasks weitere, solange die Grenze es erlaubt. Was danach übrig ist, bleibt für den
   nächsten Lauf. Neue ausführbare Tasks aus eigenen Funden startet er ohne `--limit` auch über der Grenze, aber
   nicht die, die dabei wiederum entstehen. Nennst du während des Laufs ausdrücklich weitere Tasks, nimmt er
   sie wie einen neuen Aufruf auf. Stößt er bei der Arbeit auf einen Defekt, ein Sicherheitsrisiko oder falsche Dokumentation außerhalb
   des Tasks oder bleibt nach dem Lauf etwas zu tun, zu prüfen oder zu entscheiden, legt er dafür einen neuen
   Task an: ausführbar, wenn nichts mehr zu klären ist, sonst als Entwurf, zur Entscheidung durch dich oder
   wartend auf etwas Externes. Nur ein ausführbarer kann noch im selben Lauf nachrücken. Bestehende Entwürfe
   und Epics fasst der Lauf nicht an. Der Lauf arbeitet immer ohne erreichbaren Nutzer: Er entscheidet, nimmt
   an oder übergibt an `review`, nachdem integriert ist, was geprüft ist, und setzt einen unfertigen vorigen
   Lauf ohne Rückfrage fort. Brichst du einen Lauf ab, sichert er jeden begonnenen Task so, dass der nächste
   Lauf ihn fortsetzt. Er startet nur mit einem Remote, einer Code-Plattform, einer Nutzer- oder
   Projektvorgabe, die Push, Pull Request und Merge erlaubt, einer Prüfung mit Status am Commit und einem
   Planungssystem außer dem lokalen Backlog. Veröffentlichung, Deployment oder unumkehrbare Schritte löst er
   nie aus.

Die Modi sind zweckgebundene Aufrufe, keine feste Abfolge. Du rufst jeden selbst auf, wenn sein Zweck
ansteht, oft mehrere nacheinander in derselben Session, etwa `shape` direkt nach `goal` oder `run` nach
`shape`. Ob ein Modus in einer neuen Session startet, entscheidest du. Keiner startet von selbst einen anderen.
`goal` ist optional, und ein Thema kannst du jederzeit im Gespräch besprechen, auch ohne Modus.

`qatlas review` ist der Einstieg in eine neue Session, etwa nach `/clear` oder am nächsten Tag: Es knüpft an die
letzte Session des Projekts an, ohne sie zu laden. Endete darin ein Lauf, zeigt es, was von ihm nach heutigem Stand
noch offen ist, sonst, worum es ging, was entschieden ist und was offen blieb. Danach empfiehlt es den nächsten
Schritt, und du arbeitest direkt weiter. Grundlage ist der Verlauf, den dein Agent-Host auf diesem Gerät speichert:
In Codex ist es also die letzte Session von Codex, in Claude Code die von Claude Code.

`qatlas review backlog` geht die Tasks durch, die auf `review` stehen, und `qatlas review <Task>` genau einen:
Es legt einzeln vor, was nur du entscheiden, erproben oder tun kannst, bei einer Erprobung Schritt für Schritt
mit Ort und erwartetem Ergebnis, hält die Antwort fest und setzt den Status. Keine der Formen setzt etwas um oder
integriert etwas.

## Arbeit ohne Code-Plattform

`qatlas-work` bietet dieselben vier Modi mit eigenem Ablauf. Du wählst mit dem
Aufruf, welche zu deiner Arbeit passt, etwa für Texte, Konzepte, Vorlagen oder Büroarbeit. Qatlas prüft keine
Projektart.

- `qatlas-work goal` fragt nach Ergebnis, Empfänger, Material, Vorgaben und Frist.
- `qatlas-work shape` schneidet in Aufgaben, so gegliedert, wie dein Planungssystem es vorsieht. Viele kleine
  Aufgaben sind normal.
- `qatlas-work run` arbeitet ohne Pull Request und ohne Prüfung am Commit. Aufgaben, die aufeinander aufbauen,
  laufen der Reihe nach, Unabhängiges läuft parallel. In einem Git-Repo sichert der Lauf jede Aufgabe als
  eigenen Commit und pusht nichts. Ohne Git arbeitet er ohne Rücknahme.
- `qatlas-work review` knüpft an die letzte Session an. `qatlas-work review backlog` legt aus den
  Aufgaben auf `review` einzeln vor, was nur du entscheiden, ansehen oder tun kannst.

Der lokale Backlog trägt `qatlas-work`. Der Lauf von `qatlas` braucht ein anderes Planungssystem.

## Ohne Modus

Auch ohne Modus arbeitet der Agent mit Qatlas: Er findet Wissen über die Navigation, legt Dokumente
nach den Regeln ab, arbeitet im maßgeblichen Planungssystem und prüft Git vor Eingriffen.

## Pflege

Der Nutzer legt Rohmaterial in `.qatlas-brain/zone-import/` ab und kündigt es an.
