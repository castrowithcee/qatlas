---
description: >
  Vertrag für die zentralen Git-Worktrees eines Laufs: Branch-Namen, Pfad, Kollisionen, Anlegen, Namensraum
  und sicheres Aufräumen.
---

# Worktree-Vertrag

Behandle das Register, in dem Git alle Worktrees eines Repos führt, als maßgebliche Quelle. Der Ordner
`worktrees/` im Zustandsordner des Projekts unter `~/.qatlas/projects/` ist nur der gemeinsame Speicherort für
alle Agents desselben Nutzers.

## Anlegen

1. Stelle Git-Root, primären Arbeitsbaum, Branches, Worktrees und den vollständigen Status fest. Committe und
   stashe nichts. Lokale Änderungen bleiben in ihrem Arbeitsbaum und gelangen nicht in den neuen.
2. Folgt das Repo nachweislich einer eigenen Branch-Konvention aus Projektvorgaben oder durchgängig benannten
   Branches, gilt diese. Sonst heißt der Branch eines Bugs `fix/<id>-<slug>` und der jedes anderen Tasks
   `task/<id>-<slug>`. Lies am Merkmal der Zeile „Art“ in der Bindung des Planungssystems ab, ob ein Task ein
   Bug ist. Nennt die Bindung keines oder trägt der Task keine Art, gilt `task/`. `<id>` ist die Task-ID aus
   dem Planungssystem als ASCII-Slug, `<slug>` stammt aus dem Dateinamen oder Titel des Tasks. Arbeit ohne Task
   bekommt einen eindeutigen `work/<purpose>`-Branch. Ein Sub-Branch hängt `--<role>` an den Namen seines
   Branches an, zum Beispiel `task/0042-export--tests`. Existiert bereits ein Branch `task`, `fix` oder `work`,
   ersetzt `-` den Schrägstrich nach diesem Präfix. Was der Agent selbst benennt, nennt nie Qatlas, einen
   Agent, Host oder ein Modell, weil Branch-Namen in der Historie des Repos landen können.
3. Bestimme den Pfad mit `node <plugin-root>/scripts/qatlas-worktree-path.js <branch> --target <repo-root>`.
   `<plugin-root>` ist die im Sessionkontext genannte `QATLAS PLUGIN ROOT`. Bereits unter einem anderen Pfad
   registrierte Worktrees bleiben dort.
4. Prüfe Namens-, Branch- und Pfadkollisionen gegen das Git-Register und das Dateisystem. Überschreibe nichts.
   Gehört eine Kollision nicht eindeutig zur selben Arbeit, bilde einen unterscheidbaren Zweck oder halte an.
   Verwende einen vorhandenen Branch oder Worktree nur wieder, wenn er nachweislich zur selben offenen Arbeit
   gehört.
5. Ein vorhandener lokaler Branch beginnt an seiner eigenen Spitze und wird nie zurückgesetzt. Für einen
   eindeutigen Remote-Branch gleichen Namens darf ein lokaler Tracking-Branch angelegt werden. Für einen neuen
   Branch gilt der Startpunkt, der sich aus dem Auftrag oder dem Taskvertrag ergibt, sonst der aktuelle `HEAD`.
6. Lege den Worktree ausschließlich mit `git worktree add` an, ohne `-B` und `--force`, und prüfe den Eintrag
   danach über `git worktree list --porcelain`.

Ein Worktree enthält nur versionierte Dateien. Ignorierte Dateien, eingebettete Repos und lokaler Zustand wie
`.env` fehlen dort und werden nicht hineinkopiert. Prüfungen, die solche Inhalte brauchen, laufen im primären
Arbeitsbaum, solange dort kein anderer Schreiber arbeitet.

## Namensraum

Der Namensraum eines Tasks umfasst seine Task-Branches, deren Sub-Branches und die daraus abgeleiteten
Worktrees. Wem er gehört, regelt „Zuständigkeit“ im Git-Workflow: Nur wer ihn gerade hält, legt darin
Branches und Worktrees an, integriert und entfernt sie. Ein Name begründet keine Zuständigkeit. Maßgeblich
bleiben der Anspruch und das Git-Register. Worktrees gehören zu einem Arbeitsstück, nie zu einer
Agent-Identität.

## Aufräumen

1. Lies das Register erneut und bestimme das Ziel eindeutig. Entferne nie den primären oder den aktuellen
   Arbeitsbaum.
2. Prüfe im Ziel Status, nicht verfolgte Dateien, Branch, Upstream und nicht integrierte Commits. Das
   Integrationsziel eines Sub-Branches ist sein Task-Branch, das eines Task-Branches der Kontroll-Branch.
   Prüfe mit `git merge-base --is-ancestor <branch> <target>`, ob die Branch-Spitze darin enthalten ist. Nach
   einem Merge-Commit genügt sie. Nach einem Squash- oder Rebase-Merge schlägt sie immer fehl. Dann gilt der
   Nachweis der Landung: Der Pull Request des Branches ist gemergt, sein Merge-Commit liegt auf dem
   Kontroll-Branch, und entweder hat `qatlas-run-tools.js land` oder `proof` ihn mit `tree`, `patch-id` oder
   `merge-tree` belegt, oder `git rev-parse <merge-commit>^{tree}` ist gleich `git rev-parse <branch>^{tree}`
   der zuletzt geprüften, unveränderten Branch-Spitze. Ist der Arbeitsbaum nicht sauber, das Ziel nicht
   eindeutig festgestellt oder keiner der beiden Nachweise erbracht, entferne nichts und zeige den konkreten
   Stand. Beanspruchte Arbeit eines laufenden oder unbekannten Workers bleibt.
3. Entferne einen sauberen, vollständig integrierten Arbeitsbaum mit `git worktree remove <path>` ohne
   `--force`. Entferne danach mit `rmdir` die leer gewordenen Zwischenordner unterhalb von `worktrees/`.
   `worktrees/` und der Zustandsordner selbst bleiben.
4. Lösche den lokalen Branch nach der Zielprüfung nur mit `git branch -d`. Schlägt der Befehl fehl, erzwinge
   das Löschen nicht. Die einzige Ausnahme ist ein Branch mit erbrachtem Nachweis der Landung, den `git branch
   -D` entfernen darf. Lösche einen Remote-Branch nur nach einer Regel des Laufs und nenne verbleibende
   gesammelt im Abschluss.

Verwirf keinen unsauberen oder nicht integrierten Strang, und lösche einen Worktree-Ordner nie von Hand.
