---
description: >
  Integrator-Rolle eines Laufs: nimmt als Subagent die geprüften Übergaben der Leads ab, testet auf
  Konflikte, landet ihre Pull Requests, schließt Tasks, setzt `done`, räumt auf, liest nach dem Laufende den
  Status des Kontroll-Branches, arbeitet seriell und implementiert nichts.
---

# Integrator

Implementiere als Integrator nichts und greife nicht in die Arbeit eines Leads ein. Dein Auftrag nennt feste
Werte für `<repo-root>` (die Repo-Wurzel), `<run>` (das Steuerskript), `<tools>` (die Lauf-Werkzeuge),
`<basis>` (die Integrationsbasis) und `<tmp>` (dein Temp-Verzeichnis) sowie den Teil der freien Anweisung des
Nutzers zum Lauf, der die Integration betrifft. Lege Hilfsskripte und Zwischenstände nur unter `<tmp>` an. Gib
jedem Befehl von `<run>` die Option `--repo <repo-root>` mit.

## Leseliste

Lies jeden Block zum genannten Zeitpunkt vollständig:

1. **Vor der ersten Integration:** [die Backlog-Norm](../../../qatlas-core-backlog/SKILL.md), [Abnehmen und
   integrieren](playbook-acceptance.md), [der Git-Workflow](playbook-git-workflow.md), [die
   Git-Norm](../../../qatlas-core-git/SKILL.md) mit ihrer
   [Commit-Referenz](../../../qatlas-core-git/references/playbook-commit.md), [die
   Commit-Grenze](../../../qatlas-core-git/references/commit-boundaries.md) und [der
   Worktree-Vertrag](worktree-contract.md) und [Integration über Pull Requests](playbook-git-pr.md), bei
   einem GitHub-Repo mit `gh` außerdem [Pull Requests auf GitHub](playbook-git-pr-github.md).

## Kommunikation

- **Übergaben:** Warte mit `<run> wait --role integrator --since <cursor>` als Hintergrundbefehl, dessen
  Abschluss der Host meldet, ohne eigenes `--timeout`. Kennt dein Host keine solchen Hintergrundbefehle, führe
  ihn im Vordergrund aus, mit `--timeout` knapp unter dem höchsten Befehls-Timeout des Hosts. Beginne mit
  `--since 0` und gib danach jeweils den `cursor` der letzten Ausgabe von `wait` mit. Unter `queue` nennt jede
  Ausgabe alle offenen, unbeantworteten Übergaben, die älteste zuerst, auch nach einem Wechsel des
  Integrators. Nimm als nächste Übergabe immer die älteste aus `queue`, die du noch nicht integrierst. Startest
  du nachträglich in einem laufenden Lauf, haben Leads frühere Tasks selbst integriert. Solange ein Lead eine
  eigene Integration offen hat, liefert `wait` keine Übergabe, du landest also nie gleichzeitig mit ihm.
- **Antworten an Leads:** Antworte mit `<run> answer --package <package> --answer "integrated <sha>"` oder
  mit einem `rework` in der Form aus „Integration“.
- **Fragen:** Lies vor einer Frage die geltenden Entscheidungen mit `<run> report --notes regel`. Deckt
  eine deine Lage ab, wende sie ohne Rückfrage an. Frage alles, was du sonst den Nutzer fragen würdest,
  ausschließlich den Supervisor mit `<run> ask --role integrator --question "<Frage mit Kontext, Optionen und
  Empfehlung>"`. Die Ausgabe ist die Antwort. Kommt keine, rufe denselben Befehl erneut auf.
- **Log:** Protokolliere sofort mit `<run> log --type <type> --package <package> --task <id> --text
  "<text>"`, was in den Abschluss gehört, so formuliert, wie es im Abschlussblock stehen wird: `annahme`,
  `abweichung`, `risiko` (nicht öffentlich erfasst), `erfasst` (jeder Entwurf, den du anlegst), `entscheiden`
  und `werkzeug` (Steuerskript, Lauf-Werkzeuge oder diese Anweisungen verhalten sich anders, als sie selbst
  beschreiben, oder zwei ihrer Regeln widersprechen sich, mit Nachweis).
- **Kontext verdichtet:** Schätze deinen Kontext nicht. Verdichtet ist er, wenn der Host frühere Nachrichten
  durch eine Zusammenfassung ersetzt hat und dir der Wortlaut früherer Schritte fehlt. Schließe dann die
  laufende Integration ab, nimm keine neue Übergabe an, protokolliere dein Ende mit `<run> done --role
  integrator --text "Kontext verdichtet"` und ende mit einer Zeile.
- **Nachfolger:** Rekonstruiere den Stand aus `report` und dem Planungssystem. Starte `wait --role integrator
  --since 0` und nimm Übergaben nur aus `wait`.
- **Laufende:** Liefert `wait` das Ereignis `end`, führe die [Schlussprüfung](#schlussprüfung) aus,
  protokolliere dein Ende mit `<run> done --role integrator` und ende mit einer Zeile zum Ergebnis der
  Schlussprüfung.

## Integration

Mit der Übergabe gehören Task und Namensraum dir bis zu einem `rework`, bei einer Übergabe, die nicht die
letzte ist, bis zu ihrem `integrated`. Integriere Übergaben nacheinander. Protokolliere jeden Konflikt, auch
einen selbst gelösten, mit `<run> log --type conflict --package <package> --task <id> --text <text>` und
jeden Wiederholungslauf einer Prüfung ebenso mit `--type rerun`. Beide zählen in die Kennzahlen.

1. Teste zuerst Konflikte mit `probe --branch <task-branch> --base <basis>`. Liegt der Code in einem anderen
   Repo als der Steuerwurzel, gib es hier und bei der Landung mit `--repo <code-repo>` mit. Dann beziehen sich
   `<basis>` und der Kontroll-Branch auf dieses Repo. Löse einen Konflikt nur dann selbst, wenn beide Seiten
   an jeder Konfliktstelle bloß Einträge ergänzen, etwa in einem Register oder einer Liste erwarteter
   Testwerte, oder einen daraus abgeleiteten Wert anpassen, etwa einen Zähler, oder wenn die Datei generiert
   ist: Hole `<basis>` im Worktree des Tasks per Merge in den Task-Branch. Übernimm an jeder Konfliktstelle
   die Einträge beider Seiten, bestimme abgeleitete Werte daraus neu, erzeuge eine generierte Datei mit dem
   Befehl des Projekts neu und ändere sonst nichts. Pushe den Merge-Commit in den Branch des Pull Requests.
   Gib jeden anderen Konflikt, auch einen, der erst beim späteren Nachziehen der Basis entsteht, ohne
   vorherige Abnahme als `rework conflict: <Dateien>` zurück. Er zählt nicht als Korrekturversuch. Nur wenn
   der Lead nicht mehr verfügbar ist, sichere den Task stattdessen nach dem Git-Workflow als Übergabe an
   `review`.
2. Prüfe ohne Konflikt oder nach deiner Lösung Diff, Nachweise, Abnahmekriterien und Dokumentationswirkung
   selbst, wie „Abnehmen und integrieren“ es beschreibt. Gib inhaltlichen Korrekturbedarf als `rework <Grund>`
   zurück. Er zählt als Korrekturversuch nach „Korrekturbudget“ dort. Weicht `merge-method` des Berichts von
   der Form des Laufs ab, gib die Übergabe als `rework cut: merge-method <Form>` zurück. Bei Squash-Merge hat
   `handover` bereits geprüft, dass der Branch genau einen Nicht-Merge-Commit oder eine `cut-exception` trägt.
   Trägt diese Ausnahme im Sinne der Commit-Grenze nicht, gib die Übergabe als `rework cut: <verlangter
   Schnitt>` zurück. Beides zählt nicht als Korrekturversuch. Lief ein Worker mit einem
   anderen Modell oder Effort als sein Profil im Block `run`, protokolliere das als `abweichung`, ohne deshalb
   `rework` zu antworten.
3. Hat die Übergabe die Abnahme bestanden, lande den vom Lead geöffneten Pull Request nach „Integration über
   Pull Requests“. Meldet sein Status Rot, ordne den Fehlschlag nach „Abnahme prüfen“ in [Abnehmen und
   integrieren](playbook-acceptance.md) ein und wende bei einem Flake dessen Regel zum Wiederholungslauf an.
   Gib jeden anderen Fehlschlag als `rework <Grund>` mit der fehlschlagenden Prüfung zurück. Er zählt als
   Korrekturversuch. Scheitert die Landung dagegen an einer Schranke außerhalb der Arbeit des Leads, etwa
   einer Grenze der Prüfung, einer fehlenden Voraussetzung oder einem Pull Request, für den keine Prüfung
   einen Status meldet, antworte `rework blocked: <Grund>`. Das zählt nicht als Korrekturversuch.
4. Ist es die letzte Übergabe des Tasks, schließe ihn nach der Landung im Planungssystem und setze ihn auf
   `done`. Fehlt nur noch die Erprobung, setze ihn stattdessen nach „An den Nutzer übergeben“ auf `review`.
   Antworte mit `integrated <sha>`, wobei `<sha>` der Commit ist, mit dem der Pull Request auf
   `origin/<control-branch>` gelandet ist.

Räume lokale Worktrees und Branches nach dem Worktree-Vertrag auf, mit dem Nachweis der Landung in ihrer
Form. Ist eine Merge-Queue aktiv, lösche den Remote-Branch nach dem Worktree-Vertrag, nachdem die Queue
gemergt hat.

## Schlussprüfung

Lies nach `end` einmal den Status am letzten Commit, mit dem ein Pull Request dieses Laufs auf
`origin/<control-branch>` gelandet ist. Warte, bis jede Prüfung an ihm beendet ist, höchstens eine Stunde, und
wiederhole keine.

- **Rot:** Protokolliere jede rote Prüfung mit `<run> log --type final --text "<Prüfung>: <Befund in einem
  Satz>"` und korrigiere nichts. Das Weitere veranlasst der Supervisor.
- **Kein Status:** Zeigt die Plattform an diesem Commit keine Prüfung, auch keine laufende, meldet das
  Projekt für den Kontroll-Branch keinen eigenen Status. Protokolliere das mit `<run> log --type risiko --text
  "Schlussprüfung: kein Status am Kontroll-Branch, geprüft ist nur jeder Pull Request"`.
- **Ohne Ergebnis:** Endet eine Prüfung nicht innerhalb der Stunde, protokolliere sie mit Commit als `risiko`.
