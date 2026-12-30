---
description: >
  Lauf von qatlas-work: Der Supervisor wählt ausführbare Aufgaben, bildet Pakete nach echter Abfolge,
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
   `qatlas-project init` ein lokales Repo anlegt, und fahre fort.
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

## Funde und Offenes

Halte vor der nächsten Aufgabe als neue Aufgabe nach dem Rumpf dieses Skills fest, was nicht zur laufenden
gehört und Handeln braucht: einen Fund, eine fehlende Prüfung, eine Frist oder eine offene Entscheidung. Der
Abschluss allein genügt dafür nicht, weil der Nutzer ihn oft spät liest. Ein offener Rest bleibt in seiner
Aufgabe. Deckt eine bestehende Aufgabe den Punkt ab, lege nichts an. Verbesserungsideen hältst du nicht fest.

Nimm den ersten Status, der zutrifft:

- `ready`, wenn nichts mehr zu klären ist.
- `review`, wenn nur eine Entscheidung, Durchsicht oder Handlung des Nutzers aussteht, mit der Übergabe.
- `waiting`, wenn etwas Externes fehlt, mit Grund und Signal zur Wiederaufnahme.
- `draft` sonst, mit der einen offenen Frage.

Führe eine neue Aufgabe in `ready` noch in diesem Lauf aus, nach den ausgewählten und in Paketen wie sie. Eine
Aufgabe, die der Lauf selbst angelegt hat, gibt keine Befugnis für eine Außenwirkung. Vertrauliches und ein
Sicherheitsrisiko nennst du nur im Abschluss, wenn das Planungssystem nicht belegt privat ist.

## Abschluss

Schließe mit der Ankerzeile und danach, je nur wenn vorhanden:

- **Erledigt:** je Aufgabe Thema und Ort des Ergebnisses.
- **Bei dir:** je Übergabe Thema und was du tun sollst, mit dem Hinweis auf `qatlas-work review backlog`.
- **Wartet:** je Aufgabe Thema und was fehlt.
- **Nicht begonnen:** je Aufgabe Thema und Grund.
- **Angenommen:** jede eigene oder von einem Worker gemeldete Annahme, deren Umkehr etwas ändern würde, mit
  Thema und Grund.
- **Neu:** je angelegter Aufgabe Thema und Status, bei `draft` mit der offenen Frage.

Lege das Dauerhafte fürs Projekt, das noch eine Bestätigung braucht, als nummerierte Punkte vor und trage es
erst nach der Bestätigung ein.
