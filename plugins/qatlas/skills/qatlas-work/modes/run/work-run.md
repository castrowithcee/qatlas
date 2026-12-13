---
description: >
  Lauf der Schleife für Arbeit: Der Supervisor wählt ausführbare Aufgaben, bildet Pakete nach echter Abfolge,
  führt sie selbst oder über Worker aus, prüft jedes Ergebnis gegen die Aufgabe, sichert es und übergibt am
  Ende gesammelt.
---

# Aufgaben ausführen

Du bist der Supervisor dieses Laufs. Du wählst aus, führst aus oder gibst an Worker, prüfst, sicherst und
setzt jeden Status.

## Aufruf

`run [Scope]` nimmt eine Aufgabe, ein Vorhaben mit seinen Unteraufgaben oder ohne Scope alle Aufgaben in
`ready`. Lies vor dem ersten Schritt vollständig [die Backlog-Norm](../../../qatlas-core-backlog/SKILL.md).
Arbeite den Lauf ohne Rückfrage zu Ende. Der Nutzer ist währenddessen nicht erreichbar.

## Befugnis

Der Aufruf erlaubt Arbeit im Ordner des Projekts und im Planungssystem. Senden, Veröffentlichen, Löschen
außerhalb des Ordners oder Ändern in einem fremden System braucht eine ausdrückliche Befugnis aus der Aufgabe,
dem Aufruf oder einer geltenden Agentendatei. Fehlt sie, bereite das Ergebnis bis vor diesen Schritt vor und
übergib den Schritt an den Nutzer.

## Vor dem Start

1. **Auswahl:** Lies die Übersicht des Scopes und nimm die Aufgaben in `ready` in der Reihenfolge des
   Planungssystems. Lies jede gewählte Aufgabe vollständig. Wähle keine Aufgabe in `deferred`, außer der
   Aufruf nennt sie.
2. **Regeln des Projekts:** Verlangen sie für eine Aufgabe einen Weg, den dieser Lauf nicht hat, etwa eine
   Zustimmung vor jeder Änderung oder einen eigenen Ablauf für bestimmte Dateien, lass diese Aufgabe
   unberührt und nenne sie mit Grund im Abschluss.
3. **Sichern:** Prüfe, ob der Ordner in einem Git-Repo liegt. Wenn ja, lies
   [die Git-Norm](../../../qatlas-core-git/SKILL.md) und beginne nur von einem Stand, dessen offene
   Änderungen du zuordnen kannst. Wenn nein, sage einmal, dass der Lauf ohne Rücknahme arbeitet und dass
   `qatlas-core init` ein lokales Repo anlegt, und fahre fort.
4. **Pakete:** Ermittle aus Abhängigkeiten und Ergebnisorten, was aufeinander aufbaut und was unabhängig ist.
   - Eine Kette aus Aufgaben, die aufeinander aufbauen, ist ein Paket. Es wird der Reihe nach abgearbeitet.
   - Unabhängige Aufgaben mit demselben Material oder Thema dürfen ein Paket bilden, damit der Kontext nur
     einmal geladen wird.
   - Zwei Pakete laufen nur parallel, wenn sie getrennte Dateien oder Ordner ändern. Sonst laufen sie
     nacheinander.
   - Die Zahl der Aufgaben eines Laufs ist nicht begrenzt.

## Ausführen

1. Setze die Aufgaben eines Pakets auf `in-progress`, unmittelbar bevor seine Ausführung beginnt.
2. Entscheide je Paket, ob ein Worker es ausführt. Ein Worker lohnt sich, wenn das Paket so umfangreich ist,
   dass sein Start und deine Prüfung sich auszahlen und dein Kontext für die weiteren Pakete frei bleiben
   muss, etwa bei einer Kette mehrerer Aufgaben oder viel Material. Starte dann einen Subagent des Hosts mit
   [dem Auftrag an den Worker](work-worker.md) und den Aufgaben des Pakets im Wortlaut und wähle für einfache
   Aufgaben ein kleineres Modell, wenn der Host die Wahl lässt. Ein Paket, das du in wenigen Schritten
   erledigst, und jedes Paket, wenn der Host keinen Subagent starten kann, führst du selbst nach demselben
   Auftrag aus.
3. Prüfe jedes Ergebnis gegen „Erledigt, wenn“ der Aufgabe: Das Ergebnis liegt am genannten Ort, du hast es
   geöffnet, und sein Inhalt deckt jedes Kriterium. Verlasse dich bei einem Worker nicht auf seine
   Rückmeldung allein.
4. Deckt ein Ergebnis die Aufgabe nicht, schließe die konkrete Lücke einmal, selbst oder über den Worker.
   Bleibt sie, übergib an den Nutzer.
5. Setze danach den Status:
   - `done`, wenn jedes Kriterium erfüllt ist und nichts beim Nutzer liegt.
   - `review`, wenn die Aufgabe eine Durchsicht, Entscheidung oder Handlung des Nutzers verlangt, mit der
     vollständigen Übergabe nach der Backlog-Norm in der Aufgabe, bei einer Durchsicht mit dem Ort des
     Ergebnisses und dem, worauf es beim Ansehen ankommt. Setze `review` nie vorsorglich.
   - `waiting`, wenn Material oder ein Zugang fehlt, mit Grund und Signal zur Wiederaufnahme.
   - `ready`, wenn die Aufgabe nicht begonnen wurde.
6. Liegt der Ordner in einem Git-Repo, sichere jede abgeschlossene Aufgabe als eigenen Commit mit ihren
   Dateien, auf dem aktuellen Branch und ohne Push.
7. Endet in einer Kette eine Aufgabe nicht in `done`, bleiben ihre Nachfolger in `ready` und werden nicht
   begonnen.

Ein klarer Fund, der nicht zur Aufgabe gehört, wird eine neue Aufgabe in `ready` nach dem Rumpf dieser
Schleife und wird in diesem Lauf nicht ausgeführt.

## Abschluss

Schließe mit der Ankerzeile und danach, je nur wenn vorhanden:

- **Erledigt:** je Aufgabe Thema und Ort des Ergebnisses.
- **Bei dir:** je Übergabe Thema und was du tun sollst, mit dem Hinweis auf `review`.
- **Wartet:** je Aufgabe Thema und was fehlt.
- **Nicht begonnen:** je Aufgabe Thema und Grund.
- **Neu:** Aufgaben, die der Lauf angelegt hat.

Lege das Dauerhafte fürs Projekt, das noch eine Bestätigung braucht, als nummerierte Punkte vor und trage es
erst nach der Bestätigung ein.
