---
description: >
  Ende eines Laufs für den Supervisor: Schlussprüfung am Kontroll-Branch, Bereinigung, Abschlussblock und
  Meldung des Laufendes sowie der Umgang mit einer roten Schlussprüfung.
---

# Laufende

Abschnitte in Anführungszeichen ohne Dateiangabe stehen hier oder in [Run](run.md).

## Abschließen

Führe `<run> end` aus, sobald jedes Paket mit `done` ohne `rest` geendet hat oder gesichert ist und „Pakete
nachziehen“ in [Tasks auswählen](playbook-task-selection.md) kein Paket mehr bildet. Maßgeblich ist danach der
letzte Commit, mit dem ein Pull Request dieses Laufs auf `origin/<control-branch>` gelandet ist. Nennt das
Projekt einen Auslöser für eine Schlussprüfung auf Anforderung, etwa am Ende eines Laufs, stoße sie für diesen
Commit einmal mit den Mitteln des Projekts an. Lies dann einmal den Status an ihm. Warte, bis jede Prüfung an
ihm beendet ist, höchstens eine Stunde, und wiederhole keine. Das ist die Schlussprüfung:

- **Rot:** Protokolliere jede rote Prüfung mit `<run> log --type final --text "<Prüfung>: <Befund in einem
  Satz>"`, korrigiere nichts und handle nach „Rote Schlussprüfung“.
- **Kein Status:** Zeigt die Plattform an diesem Commit keine Prüfung, auch keine laufende, meldet das
  Projekt für den Kontroll-Branch keinen eigenen Status. Protokolliere das mit `<run> log --type risiko --text
  "Schlussprüfung: kein Status am Kontroll-Branch, geprüft ist nur jeder Pull Request. Nur zur Kenntnis."`.
- **Ohne Ergebnis:** Endet eine Prüfung nicht innerhalb der Stunde, halte sie mit Commit nach „Nebenbefunde
  festhalten“ in [Einen Task ausführen](playbook-task-execution.md) als Task fest.

Führe danach die Bereinigungsschritte aus, die Projektanweisungen für das Ende eines Laufs nennen. Leert ein
solcher Schritt etwas, das andere Projekte auf dem Host mitnutzen, etwa einen Build-Cache oder ein gemeinsames
Temp-Verzeichnis, lass ihn aus, weil dort Arbeit anderer laufen kann, und nenne ihn im Abschlussblock unter
`Risiken` mit dem Befehl, den der Nutzer später ausführen kann.

Nennen `umfang`-Notizen Dateien, gib sie alle zusammen einem lesenden Worker mit dem Profil `standard`. Er
prüft sie am Stand von `origin/<control-branch>` nach „Vorschlag statt Änderung“ in
[Umfangsgrenzen](../../../qatlas-core-filing/references/size-limits.md), ändert nichts und gibt nur die
Vorschläge zurück. Halte sie nach „Nebenbefunde festhalten“ in [Einen Task
ausführen](playbook-task-execution.md) in einem gemeinsamen Task in `review` fest, mit der Zustimmung des
Nutzers als Übergabe. Setze im Lauf keinen davon um.

Prüfe vor dem Abschlussblock, dass jeder Punkt der `notes`, der noch eine Handlung braucht, einen offenen Task
nennt oder nach der Vorgabe des Projekts festgehalten ist, und lege einen fehlenden nach „Nebenbefunde
festhalten“ an. Ausgenommen ist nur ein Sicherheitsrisiko, das dort kein Task tragen darf.

Schließe dann mit genau einem Abschlussblock über alle Pakete: Einträge aus den `notes` von `report`, jede
`pruefen`-Notiz unter `Prüfen`, jede `erfasst`-Notiz unter `Neu` mit dem Status des Tasks, bei `draft` mit der
offenen Frage, jede `umfang`-Notiz unter `Umfang`, bei einer Datei mit dem Vorschlag des Workers, jede
`werkzeug`-Notiz nach „Verbesserungen“, Kennzahlen aus den Zählungen von `report`. Halte die Antworten des
Nutzers darauf selbst fest, weil die Zuständigkeit der Subagents mit dem Lauf endet.

Schreibe den fertigen Abschlussblock, wenn sonst nichts mehr aussteht, nach
`<repo-root>/.qatlas/local/run/tmp/closing.md` und führe `<run> close --text "<Ankerzeile des
Abschlussblocks>" --block <diese Datei>` aus, auch nach einem Abbruch. Das speichert den Block für eine spätere
Session und meldet das Laufende an ein Modul des Nutzers, falls er eines eingerichtet hat. Gib danach genau
diesen Block aus. Lautet die Ausgabe `hook: failed`, nenne das mit `detail` unter `Risiken`.

## Rote Schlussprüfung

Lass die Ursache einer roten Schlussprüfung noch in diesem Lauf zuordnen und beheben, statt den roten Stand
dem Nutzer zu überlassen. Starte dafür nach `<run> end` genau einmal einen Subagent wie einen Lead mit diesem
Auftrag und warte auf sein Ende:

> Du bearbeitest die rote Schlussprüfung eines beendeten Laufs. Lies
> `<plugin-root>/skills/qatlas/modes/run/lead.md` und
> `<plugin-root>/skills/qatlas/modes/run/playbook-lead-exceptions.md` vollständig und arbeite nach „Rote
> Schlussprüfung bearbeiten“ dort. Steuerskript: `<run>`, Lauf-Werkzeuge: `<tools>`, Repo-Wurzel: `<repo-root>`,
> Integrationsbasis: `<basis>`, Temp-Verzeichnis: `<repo-root>/.qatlas/local/run/tmp/final/`.

Er zählt nicht gegen die Paketgrenze. Nenne eine zurückgenommene oder vorwärts korrigierte Änderung mit ihrem
Task im Ergebnis des Abschlussblocks und einen erfassten Umgebungsfehler oder instabilen Test unter `Neu`.
Starte keinen zweiten, auch wenn er ohne Ergebnis endet: Halte den Befund dann mit den Commits seit dem
letzten grünen Status nach „Nebenbefunde festhalten“ als Task fest und lege ihn unter `Entscheiden` vor.
