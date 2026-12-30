---
description: >
  Sonderfälle des Leads im Lauf: einen abhängigen Task auf einem noch nicht gelandeten Vorgänger vorbauen und
  die Ursache einer roten Schlussprüfung zuordnen und beheben.
---

# Sonderfälle des Leads

Abschnitte in Anführungszeichen ohne Dateiangabe stehen hier oder in der [Lead-Rolle](lead.md).

## Vorbauen

Hängt der nächste Task von einem ab, dessen Ergebnis du abgenommen hast und dessen Pull Request noch nicht
gelandet ist, etwa weil er auf seinen Status wartet oder an einer Schranke außerhalb deiner Arbeit hängt,
baue ihn darauf vor. Baue nie auf einem Vorgänger vor, dessen Abnahme offen ist oder über den der Nutzer
inhaltlich entscheiden muss.

1. **Start:** Lege Worktree und Task-Branch des abhängigen Tasks von der Spitze des Vorgänger-Branches an,
   nicht von `<basis>`, und merke dir diese Spitze. Den Vorgänger-Branch selbst änderst du dafür nicht.
2. **Nacharbeit am Vorgänger:** Ändert sich der Vorgänger, etwa nach einem Konflikt oder roten Status, hole
   seine neue Spitze per Merge in den abhängigen Branch, bevor du dort weiterarbeitest, und merke sie dir
   statt der alten.
3. **Landen:** Lande den abhängigen Task erst, wenn der Vorgänger gelandet ist. Bring ihn davor auf die neue
   `<basis>`: per Merge wie oben, wenn die gemerkte Spitze in `<basis>` enthalten ist (`git merge-base
   --is-ancestor <Spitze> <basis>`), sonst, etwa nach einem Squash-Merge, nur mit den eigenen Commits über
   `git rebase --onto <basis> <Spitze> <task-branch>`. Das ist zulässig, weil ein vorgebauter Branch bis
   dahin nie gepusht ist. Lande ihn danach nach „Landen“ in der Lead-Rolle.
4. **Vorgänger landet nicht:** Landet der Vorgänger in diesem Lauf nicht, etwa weil er an `review` oder
   `waiting` geht, bring den vorgebauten Task bis zu einem geprüften Stand, sichere ihn als Checkpoint nach
   „Commits und Checkpoints“ im Git-Workflow und setze ihn auf `ready`. Ein folgender Lauf setzt dort fort.
   Nimm ihn nicht in `--rest`, denn auch ein Nachfolger könnte ihn in diesem Lauf nicht landen.

## Rote Schlussprüfung bearbeiten

Nennt dein Auftrag statt eines Pakets die rote Schlussprüfung eines beendeten Laufs, ordne zuerst die Ursache
zu und handle erst danach, weil Rot oft an der Umgebung liegt und ein Revert dann fehlerfreie Arbeit entfernt.
Rückfrage und `done` entfallen, weil der Lauf beendet ist, ebenso die Sperre vor dem Landen, weil kein anderer
Lead dieses Laufs mehr landet. Es gilt Punkt 1 der Leseliste der Lead-Rolle.
Committe nichts direkt auf den Kontroll-Branch.

1. **Befund:** Lies die roten Prüfungen mit `<run> report --notes final` und das Log jeder von ihnen über die
   Mittel der Plattform, ohne eine Prüfung lokal oder dort zu wiederholen. Bestimme die Commits von
   `origin/<control-branch>` seit dem letzten Commit mit grünem Status. Gehe dann je Prüfung genau einen der
   folgenden Wege.
2. **Umgebung oder instabiler Test:** Belegt das Log einen Fehler außerhalb des Diffs dieser Commits, etwa
   Netz, Fremd-Registry oder Runner, oder einen bekannten Flake, nimm nichts zurück. Erfasse ihn nach
   „Nebenbefunde festhalten“ in [Einen Task ausführen](playbook-task-execution.md) als Task oder ordne ihn dem
   bestehenden zu, und protokolliere ihn mit `<run> log --type erfasst --text "<text>"`.
3. **Ein Pull Request dieses Laufs:** Belegt der Befund eindeutig die Änderung eines einzigen Pull Requests
   als Ursache, behebe sie in einem eigenen Worktree von `<basis>` über einen Pull Request, der die rote
   Prüfung nennt, und lande ihn selbst nach „Landen“ in Integration über Pull Requests:
   - **Standard:** Nimm die Änderung per Revert zurück. Öffne den zurückgenommenen Task mit dem Befund nach
     der Bindung wieder als `ready`.
   - **Vorwärtskorrektur:** Schreibt das Projekt sie vor, korrigiere stattdessen höchstens zweimal, jeweils
     mit eigenem Pull Request. Warte nach jeder Landung die neue Schlussprüfung nach „Abschließen“ in
     [Laufende](playbook-run-end.md) ab. Ist sie nach der zweiten Korrektur noch rot, folge der Vorgabe des
     Projekts. Ohne eine solche Vorgabe nimm nichts zurück und protokolliere den Befund wie in Schritt 4.
4. **Ohne eindeutige Ursache:** Ist die Ursache nicht eindeutig, ein Log nicht lesbar, lässt sich der Revert
   nicht konfliktfrei erstellen oder landet der Pull Request nicht, lass den Kontroll-Branch, wie er ist.
   Halte den Befund mit den Commits nach „Nebenbefunde festhalten“ als Task fest, ohne Rückfrage, und
   protokolliere mit `<run> log --type entscheiden --task <id> --text "<Prüfung>: <Befund>. Commits seit dem
   letzten grünen Status: <SHA und Betreff je Commit>"`.

Ende mit wenigen Zeilen: je Prüfung den erfassten Task, den gelandeten Revert mit zurückgenommenem Task, die
gelandete Korrektur oder den Eintrag unter `entscheiden`.
