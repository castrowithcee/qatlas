---
description: >
  Arbeitsablauf mit Qatlas von Init über Goal, Shape und Run bis zur Pflege, mit Review als eigenem
  Einstieg, und die zweite Schleife für Arbeit ohne Code-Plattform.
---

# Arbeitsablauf

1. **Einrichten:** `qatlas-core init` legt Git-Repo, Projektzustand, Projektanweisungen und die Nutzer-Library
   an, ohne etwas Vorhandenes zu ersetzen. `qatlas-core doctor` prüft den Zustand jederzeit.
2. **Ziel klären:** `qatlas goal <Idee>` macht aus einer Idee im Gespräch ein Ziel mit beantworteten Fragen,
   aus dem `shape` Tasks schneidet. Das Ziel bleibt im Gespräch. Eine Datei entsteht nur mit deiner Zustimmung.
   Mit `--check` bewerten vorab mehrere unabhängige Subagents die Idee, bevor ein Ziel geklärt wird.
3. **Shape:** `qatlas shape` hält bestätigtes Wissen aus dem geklärten Gesprächskontext fest und schneidet
   kleine, ausführungsreife Tasks zu. Vor dem Anlegen legt es dir einmal vor, was dazugehört und was nicht.
   `qatlas shape <Datei>` tut das für eine Datei. Trägt ein Vorhaben
   mehrere Bereiche, schneidet es über mehrere zugleich, damit parallel gearbeitet werden kann, und hält den
   noch nicht geschnittenen Umfang je Bereich als Epic im Planungssystem fest. `qatlas shape <Task>` schärft
   einen bestehenden Task, `qatlas shape backlog` lässt Entwürfe reifen und schneidet offene Epics weiter.
4. **Run:** `qatlas run` verteilt die ausführbaren Tasks unverändert auf unabhängige Pakete, bis zu vier im
   ganzen Lauf, mit `--limit <n>` bis zu `n`, mit `--limit 0` ohne Grenze. Was im Lauf ausführbar wird, zieht
   er bis zu dieser Grenze nach. Wie viele Pakete gleichzeitig arbeiten, begrenzt `run.parallel` in deiner
   Qatlas-Konfiguration, ohne Angabe sechs. Ein einzelnes Paket führt die Session, in der du `run` aufrufst, selbst.
   Mehrere lässt sie parallel von je einem eigenen Lead als Subagent abarbeiten und setzt selbst nichts um.
   Wer ein Paket führt, verteilt Aufträge an Worker und nimmt deren Ergebnisse ab. Nur ein Lead mit einem
   einzelnen Task setzt selbst um und lässt einen frischen Worker abnehmen. Jeder Task landet über einen Pull
   Request auf dem Integrationsziel des Projekts im Remote, ohne eigene Vorgabe dem Hauptbranch, nachgewiesen allein durch den Status, den eine Prüfung des Projekts
   am Commit meldet. Wer ein Paket führt, landet seine Pull Requests selbst und schließt seine Tasks, auch
   wenn mehrere Pakete dasselbe Repo ändern. Nach dem letzten Merge liest der Lauf einmal den Status dieses
   Branches und nimmt eine Änderung, die ihn rot macht, per Revert zurück. Der Lauf arbeitet die Tasks
   ab, die zu Beginn in seine Pakete passen: Fällt einer aus, rückt keiner nach, und der Rest bleibt für den
   nächsten Lauf. Nennst du während des Laufs
   ausdrücklich weitere Tasks, nimmt er sie wie einen neuen Aufruf auf. Stößt er bei der Arbeit auf einen
   Defekt, ein Sicherheitsrisiko oder falsche Dokumentation außerhalb des Tasks, legt er dafür einen neuen
   Task an: ausführbar, wenn nichts mehr zu klären ist, sonst als Entwurf. Ein solcher Task startet erst im
   nächsten Lauf. Bestehende Entwürfe und Epics fasst der Lauf nicht an. Der Lauf arbeitet immer ohne erreichbaren Nutzer: Er
   entscheidet, nimmt an oder übergibt an `review`, nachdem integriert ist, was geprüft ist, und setzt einen
   unfertigen vorigen Lauf ohne Rückfrage fort. Brichst du einen Lauf ab, sichert er jeden begonnenen Task
   so, dass der nächste Lauf ihn fortsetzt. Er startet nur mit einem Remote, einer Code-Plattform, einer
   Nutzer- oder Projektvorgabe, die Push, Pull Request und Merge erlaubt, einer Prüfung mit Status am Commit
   und einem Planungssystem außer dem lokalen Backlog. Veröffentlichung, Deployment oder unumkehrbare
   Schritte löst er nie aus.

Jeder Schritt braucht einen eigenen Aufruf. Keiner startet von selbst den nächsten. `goal` ist optional, und
der direkte Einstieg mit `shape` ist gültig.

`qatlas review` ist ein eigener Einstieg neben diesem Ablauf: Es legt einzeln vor, was nur der Nutzer
entscheiden, erproben oder tun kann, bei einer Erprobung Schritt für Schritt mit Ort und erwartetem Ergebnis,
hält die Antwort fest und setzt den Status. Es setzt nichts um und integriert nichts.

## Arbeit ohne Code-Plattform

`qatlas-work` ist die zweite Schleife, mit denselben vier Schritten und eigenem Ablauf. Du wählst mit dem
Aufruf, welche zu deiner Arbeit passt, etwa für Texte, Konzepte, Vorlagen oder Büroarbeit. Qatlas prüft keine
Projektart.

- `qatlas-work goal` fragt nach Ergebnis, Empfänger, Material, Vorgaben und Frist.
- `qatlas-work shape` schneidet in Aufgaben, so gegliedert, wie dein Planungssystem es vorsieht. Viele kleine
  Aufgaben sind normal.
- `qatlas-work run` arbeitet ohne Pull Request und ohne Prüfung am Commit. Aufgaben, die aufeinander aufbauen,
  führt ein Worker der Reihe nach aus, Unabhängiges läuft parallel. In einem Git-Repo sichert der Lauf jede
  Aufgabe als eigenen Commit und pusht nichts. Ohne Git arbeitet er ohne Rücknahme.
- `qatlas-work review` legt einzeln vor, was nur du entscheiden, ansehen oder tun kannst.

Der lokale Backlog trägt `qatlas-work`. Der Lauf von `qatlas` braucht ein anderes Planungssystem.

## Ohne die Schleife

Auch ohne eine der Schleifen arbeitet der Agent mit Qatlas: Er findet Wissen über die Navigation, legt Dokumente
nach den Regeln ab, arbeitet im maßgeblichen Planungssystem und prüft Git vor Eingriffen.

## Pflege

Der Nutzer legt Rohmaterial in `.qatlas-brain/zone-import/` ab und kündigt es an.
