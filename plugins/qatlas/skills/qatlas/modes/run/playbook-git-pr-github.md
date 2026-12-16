---
description: >
  GitHub-Helfer für die Integration über Pull Requests, wenn das Ziel-Repo auf GitHub liegt und gh verfügbar
  ist: Zugang, Landen mit land, Auto-Merge, Branch-Aktualisierung und Merge Queue.
---

# Pull Requests auf GitHub

Führe die Plattformschritte der [Integration über Pull Requests](playbook-git-pr.md) auf GitHub mit `gh`
und dem Skript `qatlas-run-github.js` aus, hier `<github>`. Es liegt im selben Ordner wie das Skript aus
`<tools>` und wird ebenso mit `node` aufgerufen.

- **Zugang:** Prüfe mit `gh auth status`, dass das Login im Ziel-Repo pushen, Pull Requests öffnen und mergen
  darf. Supervisor und Leads nutzen dasselbe Login. Öffne den Pull Request mit `gh pr create`.
- **Landen:** `<github> land --pr <n> --report <file>`, mit `--repo <code-repo>` für Code außerhalb der
  Steuerwurzel. `<file>` liegt unter `<tmp>` und beginnt mit YAML-Frontmatter (`---` in der ersten
  Zeile) mit den Feldern `branch`, `pr-title` (eine nicht leere Zeile), `pr-body` (nicht leer, meist ein
  `|`-Blockskalar) und `merge-method` (die Form aus der `regel` des Laufs). `land` prüft den Head gegen die
  Spitze des lokalen Branches, wartet auf den Status, mergt in dieser Form, belegt sie und löscht den
  Remote-Branch. Meldet keine Prüfung einen Status, endet `land` mit `timeout` und mergt nicht. Nutze sein
  `proof`-Ergebnis als Nachweis für das Aufräumen lokaler Worktrees und Branches.
- **Auto-Merge:** `land` setzt keinen. Erlaubt das Projekt ihn, nutze nicht `land`, sondern `gh pr merge <n>
  --auto --<merge|squash|rebase> --match-head-commit <head>`, und belege die Landung nach dem Merge nach
  „Landen“ in der Integration über Pull Requests.
- **Zulässige Formen:** `gh api repos/<owner>/<repo>` liefert sie mit `allow_merge_commit`,
  `allow_squash_merge` und `allow_rebase_merge`.
- **Aktueller Stand:** Verlangt der Branch-Schutz ihn, ziehe mit `gh pr update-branch <n>` nach. Dann
  akzeptiert `land` den Remote-Head.
- **Merge Queue:** Ist sie aktiv, nutze nicht `land`: Reihe den Pull Request ein und lösche den Remote-Branch
  nach dem Merge durch die Queue mit `git push origin --delete <branch>`.
