---
description: >
  Sonderfälle des Leads im Lauf: einen abhängigen Task auf einem noch nicht gelandeten Vorgänger vorbauen und
  die Ursache einer roten Schlussprüfung per Revert zurücknehmen.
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

## Rote Schlussprüfung zurücknehmen

Nennt dein Auftrag statt eines Pakets die rote Schlussprüfung eines beendeten Laufs, nimm die Änderung zurück,
die sie verursacht. Rückfrage und `done` entfallen, weil der Lauf beendet ist. Es gilt Punkt 1 der
Leseliste der Lead-Rolle. Korrigiere nichts auf dem Kontroll-Branch.

1. **Befund:** Lies die roten Prüfungen mit `<run> report --notes final` und ihre Meldungen auf der
   Plattform, ohne eine Prüfung zu wiederholen. Bestimme die Commits von `origin/<control-branch>` seit dem
   letzten Commit mit grünem Status.
2. **Revert:** Belegt der Befund unter diesen Commits eindeutig die Änderung eines einzigen Pull Requests als
   Ursache, nimm sie in einem eigenen Worktree von `<basis>` per Revert zurück, öffne dafür einen Pull Request,
   der die rote Prüfung nennt, und lande ihn selbst nach „Landen“ in Integration über Pull Requests. Öffne den
   zurückgenommenen Task mit dem Befund nach der Bindung wieder als `ready`.
3. **Ohne eindeutige Ursache:** Ist die Ursache nicht eindeutig, lässt sich der Revert nicht konfliktfrei
   erstellen oder landet er nicht, lass den Kontroll-Branch, wie er ist, und protokolliere mit `<run> log
   --type entscheiden --text "<Prüfung>: <Befund>. Commits seit dem letzten grünen Status: <SHA und Betreff
   je Commit>"`.

Ende mit wenigen Zeilen: je Prüfung den gelandeten Revert mit zurückgenommenem Task oder den Eintrag unter
`entscheiden`.
