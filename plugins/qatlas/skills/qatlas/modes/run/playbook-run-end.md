---
description: >
  Ende eines Laufs für den Supervisor: Schlussprüfung am Kontroll-Branch, Bereinigung, Abschlussblock und
  Meldung des Laufendes sowie die Rücknahme einer roten Schlussprüfung.
---

# Laufende

Abschnitte in Anführungszeichen ohne Dateiangabe stehen hier oder in [Run](run.md).

## Abschließen

Führe `<run> end` aus, sobald jedes Paket mit `done` ohne `rest` geendet hat oder gesichert ist. Lies danach
einmal den Status am letzten Commit, mit dem ein Pull Request dieses Laufs auf `origin/<control-branch>`
gelandet ist. Warte, bis jede Prüfung an ihm beendet ist, höchstens eine Stunde, und wiederhole keine. Das
ist die Schlussprüfung:

- **Rot:** Protokolliere jede rote Prüfung mit `<run> log --type final --text "<Prüfung>: <Befund in einem
  Satz>"`, korrigiere nichts und handle nach „Rote Schlussprüfung“.
- **Kein Status:** Zeigt die Plattform an diesem Commit keine Prüfung, auch keine laufende, meldet das
  Projekt für den Kontroll-Branch keinen eigenen Status. Protokolliere das mit `<run> log --type risiko --text
  "Schlussprüfung: kein Status am Kontroll-Branch, geprüft ist nur jeder Pull Request"`.
- **Ohne Ergebnis:** Endet eine Prüfung nicht innerhalb der Stunde, protokolliere sie mit Commit als `risiko`.

Führe danach die Bereinigungsschritte aus, die Projektanweisungen für das Ende eines Laufs nennen. Leert ein
solcher Schritt etwas, das andere Projekte auf dem Host mitnutzen, etwa einen Build-Cache oder ein gemeinsames
Temp-Verzeichnis, prüfe vorher mit `<tools> slot status`, ob ein Slot belegt ist oder ein Aufruf wartet. Ist
das so, lass den Schritt in diesem Lauf aus, ohne zu warten, und nenne ihn im Abschlussblock unter `Risiken`
mit dem Befehl, den der Nutzer später ausführen kann. Schließe dann mit genau einem Abschlussblock über alle
Pakete: Einträge aus den `notes` von `report`, jede `werkzeug`-Notiz nach „Verbesserungen“, Kennzahlen aus
den Zählungen und dem Block `summed` von `report`, mit `--code-repo <code-repo>` für Code außerhalb der
Steuerwurzel. Halte die Antworten des Nutzers darauf selbst fest, weil die Zuständigkeit der Subagents mit dem
Lauf endet.

Führe unmittelbar vor dem Abschlussblock, wenn sonst nichts mehr aussteht, `<run> close --text "<Ankerzeile
des Abschlussblocks>"` aus, auch nach einem Abbruch. Das meldet das Laufende an ein Modul des Nutzers, falls
er eines eingerichtet hat. Lautet die Ausgabe `hook: failed`, nenne das mit `detail` unter `Risiken`.

## Rote Schlussprüfung

Lass die Änderung hinter einer roten Schlussprüfung noch in diesem Lauf zurücknehmen, statt den roten Stand
dem Nutzer zu überlassen. Starte dafür nach `<run> end` genau einmal einen Subagent wie einen Lead mit diesem
Auftrag und warte auf sein Ende:

> Du nimmst die Ursache der roten Schlussprüfung eines beendeten Laufs zurück. Lies
> `<plugin-root>/skills/qatlas/modes/run/lead.md` und
> `<plugin-root>/skills/qatlas/modes/run/playbook-lead-exceptions.md` vollständig und arbeite nach „Rote
> Schlussprüfung zurücknehmen“ dort. Steuerskript: `<run>`, Lauf-Werkzeuge: `<tools>`, Repo-Wurzel: `<repo-root>`,
> Integrationsbasis: `<basis>`, Temp-Verzeichnis: `<repo-root>/.qatlas/local/run/tmp/final/`.

Er zählt weder gegen die Paketzahl noch gegen das Laufbudget. Nennt er einen gelandeten Revert, nenne die
zurückgenommene Änderung mit ihrem Task im Ergebnis des Abschlussblocks. Starte keinen zweiten, auch wenn er
ohne Ergebnis endet: Lege den Befund dann mit den Commits seit dem letzten grünen Status unter `Entscheiden`
vor.
