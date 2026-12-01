---
description: >
  Integration jedes Tasks eines Laufs über einen Pull Request: Rollen von Lead und Integrator,
  Plattformschritte, Status am Commit, Landen, Auto-Merge, Merge Queue, Zuschnitt je Merge-Form und
  abhängige Arbeit.
---

# Integration über Pull Requests

Ein Pull Request steht für die Review-Anfrage der Code-Plattform des Projekts, zum Beispiel einen Merge
Request auf GitLab. Jeder Task landet über einen Pull Request auf `origin/<control-branch>`. Als Lead: Pushe
deinen Task-Branch, öffne den Pull Request und übergib ihn. Als Integrator: Öffne keinen Pull Request, sondern
lande den des Leads.

## Plattformschritte

Entnimm den Projektvorgaben die Plattform und die Mittel für Push, Öffnen eines Pull Requests, Lesen des
Status, Merge und Löschen des Remote-Branches. Für ein GitHub-Repo mit verfügbarem `gh` genügen die
GitHub-Helfer auch ohne eine solche Angabe. Stelle vor der ersten Landung im Ziel-Repo fest, ob eine Merge
Queue aktiv ist und ob der Branch-Schutz vor dem Merge einen aktuellen Stand verlangt. Fehlt dir ein Mittel
oder seine Berechtigung, frage den Supervisor. Halte, gleich mit welchen Mitteln, diesen Vertrag ein:

- **Status:** Nachweis eines Pull Requests ist allein der Status, den eine Prüfung des Projekts an seinem Head
  meldet. Ein lokaler Testlauf ersetzt ihn nicht. Warte als Integrator, bis jede Prüfung am Head beendet ist,
  und prüfe nicht selbst erneut. Ein Pull Request, für den keine Prüfung einen Status meldet, landet nicht.
- **Landen:** Bestätige, dass der Head des Pull Requests der übergebene Stand, dessen konfliktfreier Nachzug
  auf die Basis oder dessen Nachzug mit einem Konflikt ist, den du als Integrator nach deiner Rolle selbst
  gelöst hast, warte auf seinen grünen Status und führe genau diesen Head in der Merge-Form zusammen, die der
  Lauf als `regel` festhält. Erlaubt eine Projektvorgabe ausdrücklich Auto-Merge, lande bevorzugt darüber,
  ebenfalls für genau diesen Head und in dieser Form. Ist im Ziel-Repo eine Merge Queue aktiv, lande über sie.
  Belege die Landung danach ohne eigenen Helfer der Plattform je Form: einen Merge-Commit mit `git merge-base
  --is-ancestor <head> origin/<control-branch>`, einen Squash-Merge mit `<tools> proof --merge <sha> --head
  <sha> --base <control-branch>`, einen Rebase-Merge ebenso mit dem letzten umgesetzten Commit als `--merge`
  und `--parent <Basis-Spitze vor dem Merge>`. Lösche erst dann den Remote-Branch. Hat die Plattform ihn beim
  Merge schon gelöscht, ist das kein Fehler.
- **Aktueller Stand:** Verlangt der Branch-Schutz ihn ohne Merge Queue, ziehe die Basis konfliktfrei nach und
  warte erneut auf den Status.

## Ablauf

- **Zuschnitt:** Bei Merge-Commit und Rebase-Merge gib dem Task einen Pull Request mit seinem
  Commit-Zuschnitt nach der Git-Norm. Nur bei Squash-Merge teile einen Task in so viele Pull Requests, wie
  die Commit-Grenze der Git-Norm ([Commit-Grenzen](../../../qatlas-core-git/references/commit-boundaries.md))
  für ein zusammengeführtes Review verlangt. Bündle dann nie unabhängige Meilensteine in einem Pull Request. Gib jedem Pull Request
  einen eigenen Task-Branch desselben Tasks mit eigenem Slug. Sorge dafür, dass ein vorbereitender Pull
  Request, zum Beispiel ein mechanisches Refactoring, vor der darauf aufbauenden Änderung integriert wird.
  Als Lead: Prüfe vor dem ersten Push den gesamten Diff des Pull Requests gegen die Commit-Grenze und teile
  ihn vorher.
- **Status:** Schreibe gepushte Historie nie um und rebase nie einen gepushten Branch. Als Lead: Übergib
  jeden Pull Request eines Tasks einzeln nach den schnellen Prüfungen, ohne auf seinen Status zu warten. Zieh
  nicht erneut nach, wenn nach dem Push ein Konflikt mit der Basis entsteht. Meldet der Integrator einen roten
  Status, behebe ihn mit Folge-Commits, die nicht gegen den Zuschnitt zählen, und übergib erneut.
- **Abhängige Arbeit:** Pushe einen vorgebauten Task erst, wenn du ihn nach der
  [Lead-Rolle](lead.md#übergeben) auf das integrierte `origin/<control-branch>` umgesetzt hast. Öffne nie
  einen Pull Request auf einem nicht integrierten Vorgänger-Branch.
