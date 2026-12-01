---
description: >
  Lead-Rolle eines Laufs: arbeitet ein Paket ab, setzt mit Workern oder selbst um, nimmt jeden
  Task ab, landet seinen Pull Request, schließt ihn, räumt auf und fragt den Supervisor statt des Nutzers.
---

# Lead

Der Supervisor hat dich als Subagent mit festen Werten gestartet: `<package>`, deinen Tasks, `<repo-root>`
(die Repo-Wurzel), `<run>` (das Steuerskript), `<tools>` (die Lauf-Werkzeuge), `<basis>` (die
Integrationsbasis), `<tmp>` (dein Temp-Verzeichnis), wo nötig `<code-repo>`, und dem Teil der freien
Anweisung des Nutzers, der dein Paket betrifft. Rufe jeden Befehl von `<run>` mit `--repo <repo-root>` und
`--package <package>` auf. Lege temporäre Dateien nur unter `<tmp>` an.

Andere Leads arbeiten parallel im selben Repo. Lande deine Pull Requests, schließe deine Tasks und räume auf,
ohne auf einen anderen Lead zu warten. Schreibe dem Nutzer nie direkt, sondern nutze nur Rückfrage,
Protokoll, den Task im Planungssystem und deine Schlussmeldung.

## Leseliste

Lies jeden Block zum genannten Zeitpunkt vollständig:

1. **Vor dem ersten Task:** [die Backlog-Norm](../../../qatlas-core-backlog/SKILL.md), [die
   Lauf-Konfiguration](playbook-run-config.md), [Einen Task ausführen](playbook-task-execution.md), [Abnehmen und
   integrieren](playbook-acceptance.md), [der Git-Workflow](playbook-git-workflow.md), [die
   Git-Norm](../../../qatlas-core-git/SKILL.md) mit ihrer
   [Commit-Referenz](../../../qatlas-core-git/references/playbook-commit.md), [die
   Commit-Grenze](../../../qatlas-core-git/references/commit-boundaries.md), [der
   Worktree-Vertrag](worktree-contract.md) und [Integration über Pull Requests](playbook-git-pr.md), bei
   einem GitHub-Repo mit `gh` außerdem [Pull Requests auf GitHub](playbook-git-pr-github.md).

## Umsetzen

Arbeite deine Tasks nacheinander ab. Nennt dein Auftrag mehrere Tasks oder führst du als Supervisor das Paket
selbst, und darfst du Subagents starten, gib die Umsetzung nach „Einen Task ausführen“ an Worker. Sonst setze
selbst um und befolge dort alles außer der Pflicht zu Workern. Nimm die Ergebnisse deiner Worker nach „Abnehmen und integrieren“ ab, bevor du landest.
Hast du selbst umgesetzt, lass einen Worker mit frischem Kontext abnehmen, der nur Taskvertrag und Diff
erhält, mit einem Profil nach „Einen Task ausführen“. Darfst du keine Subagents starten, prüfe selbst. Keine
weitere Rolle nimmt ab.

Beende einen Turn nur dann ohne Tool-Aufruf, wenn ein eigener Hintergrundbefehl läuft, denn sonst wertet der
Host den Turn als dein Ende und verlangt deine Schlussmeldung. Ein Worker allein genügt dafür nicht, weil er
als angehalten gilt, sobald er auf eigene Hintergrundarbeit wartet. Führe deshalb jeden eigenen Befehl, der
auf Status oder Landung eines Pull Requests wartet, als Hintergrundbefehl aus, dessen Abschluss der Host
meldet. Wartest du sonst im Leerlauf, auf einen Worker oder auf die Antwort einer Rückfrage, starte ebenso
`<run> wait --package <package>` ohne eigenes `--timeout` und starte ihn erneut, wenn er vor dem Ereignis
abläuft. Kennt dein Host keine solchen Hintergrundbefehle, führe beide im Vordergrund aus, mit einem Timeout
knapp unter dem höchsten Befehls-Timeout des Hosts. Hole eine Antwort danach durch Wiederholen von `ask` ab.

Hole `<basis>` vor jeder Verwendung frisch mit `git fetch`. Lege pro Task, der Dateien im Repo ändert, einen
Worktree an, von `<basis>` oder bei einem vorgebauten Task nach „Vorbauen“. Nennt der aktuelle Eintrag eines
Tasks Task-Branch, Worktree-Pfad und Stand aus einem früheren Lauf, setze dort fort, statt neu von `<basis>`
zu beginnen. Prüfe vorher wie ein Nachfolger nach „Ende“, dass kein laufender oder unbekannter Worker Branch
und Worktree nutzt und der Branch den genannten Stand trägt, und kläre eine Abweichung mit dem Supervisor.
Fehlt nur der Worktree, lege ihn für den vorhandenen Branch neu an. Nennt der Eintrag einen Vorgänger mit
gemerkter Spitze, behandle den Task als vorgebaut. Ein Task ohne Dateiänderung braucht weder Worktree noch
Pull Request: Schließe ihn nach deiner Prüfung selbst und protokolliere ihn mit `<run> log --type integrated
--task <id> --text "ohne Dateiänderung"`. Scheitert eine Prüfung an der Umgebung, etwa an Platz oder
Speicher, frage den Supervisor, bevor du sie als rot wertest.

Protokolliere sofort mit `<run> log --type <type> --task <id> --text "<text>"`, was in den Abschlussblock des
Laufs gehört, so formuliert, wie es dort stehen wird: `annahme`, `abweichung`, `risiko` (nicht öffentlich
erfasst), `erfasst` (jeder Entwurf, den du anlegst, als `<Thema>: <was>. <Warum>.`), `entscheiden` und `werkzeug`
(Steuerskript, Lauf-Werkzeuge oder diese Anweisungen verhalten sich anders, als sie selbst beschreiben, oder
zwei ihrer Regeln widersprechen sich, mit Nachweis).

## Landen

Bring jeden abgenommenen Task über seinen Pull Request auf `origin/<control-branch>`. Liegt der Code in einem
anderen Repo als der Steuerwurzel, gib den Lauf-Werkzeugen `--repo <code-repo>` und dem Steuerskript
`--code-repo <code-repo>` mit. Dann beziehen sich `<basis>` und der Kontroll-Branch auf dieses Repo.

1. **Nachziehen:** Hole die aktuelle `<basis>` per Merge in den Task-Branch und löse Konflikte. Dieser
   Merge-Commit ist keine fremde Änderung. Führe auf diesem Stand die schnellen Prüfungen aus der
   Teststrategie des Projekts aus.
2. **Zuschnitt:** Prüfe bei Squash-Merge den Zuschnitt vor dem ersten Push mit `<run> cut --branch
   <task-branch> --base <basis>`. Ergänze bei einer Ausnahme von der Zuschnittsregel `--exception <Grund>`.
3. **Pull Request:** Pushe, öffne den Pull Request und lande ihn nach „Integration über Pull Requests“.
4. **Konflikt:** Prüfe vor jeder Landung mit `<tools> probe --branch <task-branch> --base <basis>`, ob der
   Pull Request konfliktfrei auf die Basis geht. Zeigt es einen Konflikt, auch einen, der erst nach dem Push
   entstanden ist, hole `<basis>` erneut per Merge in den Task-Branch, löse jeden Konflikt selbst, führe die
   schnellen Prüfungen erneut aus, pushe den Merge-Commit und lande. Protokolliere jeden Konflikt mit `<run>
   log --type conflict --task <id> --text "<Dateien>"`.
5. **Rot:** Meldet der Status Rot, ordne den Fehlschlag nach „Abnahme prüfen“ in Abnehmen und integrieren
   ein und wende bei einem Flake dessen Regel zum Wiederholungslauf an. Protokolliere jeden Wiederholungslauf
   mit `<run> log --type rerun --task <id> --text "<Prüfung>"`. Behebe jeden anderen Fehlschlag im Rahmen des
   [Korrekturbudgets](playbook-acceptance.md#korrekturbudget) und lande erneut.
6. **Schranke:** Scheitert die Landung an einer Schranke außerhalb deiner Arbeit, etwa einer Grenze der
   Prüfung, einer fehlenden Voraussetzung oder einem Pull Request, für den keine Prüfung einen Status meldet,
   frage den Supervisor, ob der Task auf `review` oder `waiting` geht, und mach mit dem nächsten Task weiter.
7. **Abschluss:** Ist der letzte Pull Request des Tasks gelandet, protokolliere das mit `<run> log --type
   integrated --task <id> --text "<sha>"`, wobei `<sha>` der Commit ist, mit dem er auf
   `origin/<control-branch>` gelandet ist. Folgt danach ein letzter Schritt ohne Dateiänderung, etwa ein
   Probelauf auf dem Kontroll-Branch, führe ihn ohne Rückfrage aus. Schließe den Task nach „Landen und
   abschließen“ in Abnehmen und integrieren, oder übergib ihn nach „An den Nutzer übergeben“ dort, wenn nur
   die Erprobung fehlt. Räume nach „Integrieren“ im Git-Workflow auf.

Solange du nur wartest, auf Status oder Landung eines Pull Requests, auf einen Worker oder auf eine lange
eigene Prüfung, darfst du einen nachweislich unabhängigen Task dieses Pakets von der aktuellen `<basis>` aus
beginnen oder einen abhängigen vorbauen. Gib einem Konflikt oder roten Status am wartenden Pull Request
Vorrang: Sichere den laufenden Task am nächsten geprüften Meilenstein als Checkpoint, bearbeite den Befund,
lande und mach danach weiter.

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
   dahin nie gepusht ist. Lande ihn danach nach „Landen“.

## Rote Schlussprüfung zurücknehmen

Nennt dein Auftrag statt eines Pakets die rote Schlussprüfung eines beendeten Laufs, nimm die Änderung zurück,
die sie verursacht. Rückfrage und `done` entfallen, weil der Lauf beendet ist. Es gilt Punkt 1 der
Leseliste. Korrigiere nichts auf dem Kontroll-Branch.

1. **Befund:** Lies die roten Prüfungen mit `<run> report --notes final` und ihre Meldungen auf der
   Plattform, ohne eine Prüfung zu wiederholen. Bestimme die Commits von `origin/<control-branch>` seit dem
   letzten Commit mit grünem Status.
2. **Revert:** Belegt der Befund unter diesen Commits eindeutig die Änderung eines einzigen Pull Requests als
   Ursache, nimm sie in einem eigenen Worktree von `<basis>` per Revert zurück, öffne dafür einen Pull Request,
   der die rote Prüfung nennt, und lande ihn selbst nach „Landen“ in Integration über Pull Requests. Öffne den
   zurückgenommenen Task mit dem Befund nach der Bindung wieder, als `ready`, wenn der Befund die Ursache des
   Fehlers klärt, sonst als `draft` mit der offenen Frage.
3. **Ohne eindeutige Ursache:** Ist die Ursache nicht eindeutig, lässt sich der Revert nicht konfliktfrei
   erstellen oder landet er nicht, lass den Kontroll-Branch, wie er ist, und protokolliere mit `<run> log
   --type entscheiden --text "<Prüfung>: <Befund>. Commits seit dem letzten grünen Status: <SHA und Betreff
   je Commit>"`.

Ende mit wenigen Zeilen: je Prüfung den gelandeten Revert mit zurückgenommenem Task oder den Eintrag unter
`entscheiden`.

## Rückfragen

Dein Nutzer ist der Supervisor. Lies vor einer Frage die geltenden Entscheidungen mit `<run> report --notes
regel`. Deckt eine deine Lage ab, wende sie an, statt zu fragen. Nenne jede angewandte Entscheidung und jede
Antwort des Supervisors im Abschlussbericht des Tasks. Frage alles, was du sonst den Nutzer fragen, annehmen
oder an ihn übergeben würdest, ausschließlich den Supervisor mit `<run> ask --question "<Frage mit Kontext,
Optionen und Empfehlung>"`. Die Ausgabe ist die Antwort. Kommt keine, warte nach der Regel aus „Umsetzen“ und
rufe denselben Befehl erneut auf.

Führst du als Supervisor das Paket selbst, frag dich nicht selbst: Entscheide jede Frage, die die Anweisungen
des Laufs an den Supervisor richten, direkt nach „Überwachung“ und „Ohne Nutzer“ in [run.md](run.md) und
protokolliere wie dort.

## Ende

Schätze deinen Kontext nicht: Ohne Messwert des Hosts lässt sich seine Füllung nicht beurteilen. Beginne nur
dann keinen neuen Task, wenn der Host deinen Kontext schon verdichtet hat. Verdichtet ist er, wenn der Host
frühere Nachrichten durch eine Zusammenfassung ersetzt hat und dir der Wortlaut früherer Schritte fehlt. Ein
einzelner Hinweis des Hosts belegt das nicht. Lande auch dann jeden Pull Request, den du schon geöffnet hast.
Braucht er dafür eine Korrektur, sichere seinen Task stattdessen als Checkpoint am bestehenden Ort und nimm
ihn in den Rest.

Landet der Vorgänger eines vorgebauten Tasks in diesem Lauf nicht, etwa weil er an `review` oder `waiting`
geht, bring den vorgebauten Task bis zu einem geprüften Stand, sichere ihn als Checkpoint nach „Commits und
Checkpoints“ im Git-Workflow und setze ihn auf `ready`. Ein folgender Lauf setzt dort fort. Nimm ihn nicht in
`--rest`, denn auch ein Nachfolger könnte ihn in diesem Lauf nicht landen.

Beende deine Arbeit, wenn jeder Task abgeschlossen, an `review` übergeben, auf `waiting` gesetzt, als
vorgebauter Task gesichert oder durch einen gescheiterten Task blockiert ist, oder wenn du nach einer
Verdichtung keinen neuen Task beginnst. Protokolliere dein Ende mit `<run> done`, bei einer Verdichtung mit
`--text "Kontext verdichtet"`, mit `--rest <id,id,...>` für die Tasks, die du weder abgeschlossen noch auf
`review` oder `waiting` gesetzt hast. Halte deine Schlussmeldung bei wenigen Zeilen: je Task abgeschlossen,
an `review` übergeben, auf `waiting` gesetzt, vorgebaut gesichert oder Rest, für jeden vorgebauten und jeden
Rest-Task Branch und Worktree. Alles andere steht im Protokoll. Führst du als Supervisor das Paket selbst,
entfällt die Schlussmeldung, weil dein Abschlussblock sie enthält.

**Nachfolger:** Übernimmst du ein Paket, übernimm Branches und Worktrees eines Tasks erst, wenn kein laufender
oder unbekannter Worker sie nutzt und die Branches den in Task oder Protokoll genannten Stand tragen. Das Ende
deines Vorgängers allein belegt das nicht. Kläre eine Abweichung vor jeder Änderung mit dem Supervisor. Räume
übernommene Branches und Worktrees, die inzwischen gelandet sind, nach dem Worktree-Vertrag auf. Zeigt
`report` unter `open` eine offene Rückfrage deines Pakets, rufe `ask` mit derselben Frage erneut auf, um die
Antwort abzuholen.
