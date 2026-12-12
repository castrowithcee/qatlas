---
description: >
  Git-Workflow eines Laufs: Zuständigkeit des Leads, Worktrees und Kollisionsflächen, Planungssystem, Commits
  und Checkpoints, Integration und Tasks über mehrere Repos.
---

# Git-Workflow im Lauf

## Zuständigkeit

- **Kontroll-Branch:** das Integrationsziel des Projekts, auf dem der Supervisor den Lauf beginnt. Jeder Pull Request des
  Laufs landet auf seinem Stand im Remote, `origin/<control-branch>`. Niemand im Lauf committet lokal auf ihn
  oder pusht direkt auf ihn. Den Pull Request eines Tasks landet sein Lead.
- **Task-Branch:** die Arbeitslinie genau eines Tasks in einem eigenen Worktree nach dem Worktree-Vertrag.
  Die Berechtigung des Laufs deckt ihr Anlegen ab. Er gehört dem Lead des Tasks bis zum Aufräumen.
- Als Lead: Schreibe nur in Branches und Worktrees deiner eigenen Tasks. Ziehe, wechsle und committe im
  primären Arbeitsbaum nichts.
- Sorge dafür, dass ein Arbeitsbaum nie zwei gleichzeitige Schreiber hat und ein Branch nie in zwei Worktrees
  ausgecheckt ist. Auch ein Test-, Build- oder Formatierungslauf, der Dateien, Caches oder Ausgaben erzeugt,
  ist Schreiben.
- Worker legen keine Branches oder Worktrees an, wechseln sie nicht, ändern weder Repo-Konfiguration noch
  Hooks und stagen oder committen nichts.

## Kollisionsflächen

Behandle als Kollisionsfläche, was sich die Worktrees eines Repos teilen: Refs, Objekte, Stash, Hooks und
Repo-Konfiguration, ebenso Ports, Datenbanken, Build-Ausgaben, Caches und ignorierte Dateien. Getrennt sind nur
Arbeitsdateien, Index und `HEAD`. Nutzt du als Lead eine solche Fläche parallel zu anderen, verwende eine
eigene Instanz oder nutze sie nacheinander mit ihnen. Braucht ein Werkzeug echte Repo- oder
Sicherheitsisolation, nenne einen separaten Clone oder eine Sandbox als Voraussetzung. Lassen sich fremde
Änderungen nicht sicher trennen, gib den Task mit dem Befund an `review`.

## Planungssystem

Als Lead: Beanspruche deine Tasks selbst, setze `waiting` oder `draft` selbst, `review` nach „An den Nutzer
übergeben“ in Abnehmen und integrieren, und lege neue Tasks selbst an. Ist ein Task inzwischen fremd
beansprucht oder sein Anspruch unklar, ändere nichts daran und frage den Supervisor. `done` setzt der Lead,
der den letzten Pull Request des Tasks landet.

## Commits und Checkpoints

- Gib einem Task so viele Commits, wie die Commit-Grenze verlangt.
- Als Lead: Committe im Worktree eines Tasks nur, solange dort kein Worker arbeitet, also nach dessen Rückgabe
  oder Stopp. Lass eine größere Umsetzung an zusammenhängenden Meilensteinen zurückgeben und sichere jeden
  geprüften Meilenstein als Commit, bevor die Arbeit weitergeht.
- Als Lead: Sichere vor `review`, `waiting` oder deinem Ende jeden nicht integrierten Stand als markierten
  Checkpoint auf dem Task-Branch und halte Task-Branch, Worktree-Pfad und Stand (integrationsreif oder
  Checkpoint) nach „Planungssystem“ fest, bei einem vorgebauten Task auch den Vorgänger und dessen gemerkte
  Spitze. Ein Checkpoint ist nicht integrationsreif.
- Lege auch einen Checkpoint nach dem Commit-Verfahren der Git-Norm an, einschließlich ihrer Schutzprüfung.
  Wende vor dem ersten Push auf jeden Checkpoint die Bereinigung der Git-Norm an. Stashe nie automatisch.

## Integrieren

- Als Lead: Prüfe vor jeder Landung Commits und geänderte Dateien des Pull Requests gegen
  `origin/<control-branch>`, etwa mit `git log` und `git diff --stat`, ordne jede Änderung dem Task zu und
  lande keine nicht zuordenbare Arbeit. Lies dabei nur Inhalt, der seit der Abnahme neu ist. Lande Pull
  Requests einzeln.
- Behalte Task-Branch und Worktree, bis die Integration bestätigt ist oder der Nutzer sie bewusst aufgibt.
  Entferne nach dem Worktree-Vertrag nur Worktrees und Branches, die dieser Lauf angelegt hat und die sauber
  und vollständig integriert sind.

## Tasks über mehrere Repos

Gib jedem Repo-Anteil eines Tasks einen eigenen Pull Request in seinem Repo. Lande einen abhängigen Anteil
erst, wenn der Anteil gelandet ist, von dem er abhängt. Rebase keine fremden Branches.
