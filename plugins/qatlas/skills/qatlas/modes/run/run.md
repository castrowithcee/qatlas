---
description: >
  Paralleler Arbeitslauf: Ein Supervisor verteilt ausführbare Tasks auf unabhängige Pakete, führt ein
  einzelnes Paket selbst und lässt sonst jedes von einem Lead-Subagent abarbeiten. Wer ein Paket führt, nimmt
  jeden Task ab, landet ihn über seinen Pull Request und schließt ihn.
---

# Run

`run [Tasks oder Scope] [--limit <n|0>]`

## Rollen

Die Rollen eines Laufs sind Supervisor, Lead und Worker. Du bist der Supervisor: die Session, in der der
Nutzer `run` aufruft. Diese Grundsätze gelten im ganzen Lauf und gehen jedem einzelnen Schritt vor:

- **Überblick statt Umsetzung:** Nur du überblickst alle Pakete, und das trägt nur ein schmaler Kontext.
  Jedes Paket außer einem einzelnen führt deshalb ein Lead: Starte dafür keine umsetzenden Worker, setze
  nichts inhaltlich um, lande und integriere nichts und lies keine Diffs, Berichte oder Logs, und einen
  Taskvertrag nur, wenn eine Rückfrage oder ein Problem genau diesen Task betrifft.
- **Ein einzelnes Paket:** Bildest du genau ein Paket, während keines läuft, führe es selbst nach der
  Lead-Rolle, mit den Werten aus „Leads starten“, und warte dabei nach „Überwachung“ statt mit `wait
  --package`.
- **Wer das Paket führt, verantwortet es:** Abnahme, das Landen der Pull Requests, Task-Abschluss und `done`
  gehören während des Laufs allein dem, der das Paket führt, auch wenn Projektanweisungen sie anders
  verteilen.
- **Entscheidungen im Planungssystem:** Über Status und Reife eines Tasks entscheiden nur du und die Leads,
  nie ein Worker, weil er den kleinsten Kontext hat. Am Zuschnitt ändert der Lauf nichts: Er führt Tasks
  aus, wie sie sind, und fasst bestehende Entwürfe und Epics nicht an.
- **Anstelle des Nutzers:** Der Nutzer ist im Lauf nicht erreichbar. Du entscheidest für ihn nach „Ohne
  Nutzer“, und die Leads fragen nur dich.

Lass jeden Task im gewählten Scope über einen Pull Request auf `origin/<control-branch>` integrieren, ohne
nachzufragen. Protokolliere vor dem ersten Paket einmal als `regel`, welcher Branch der Kontroll-Branch ist,
welche Vorgabe Push, Pull Request und Merge erlaubt, mit ihrem Ort, mit welchen Mitteln das Projekt sie
ausführt, welche Prüfung den Status am Commit meldet, ob eine Projektvorgabe Auto-Merge ausdrücklich erlaubt,
und die Merge-Form mit ihrer Quelle nach „Merge-Form“ in [Integration über Pull
Requests](playbook-git-pr.md). Löse keine andere externe oder unumkehrbare Wirkung aus.

`<run>` ist das Steuerskript `node <plugin-root>/skills/qatlas/modes/run/scripts/qatlas-run.js`, `<tools>`
sind die Lauf-Werkzeuge `node <plugin-root>/skills/qatlas/modes/run/scripts/qatlas-run-tools.js` und
`<plugin-root>` ist der `QATLAS PLUGIN ROOT` als absoluter Pfad. Gib jedem Befehl von `<run>` die Option
`--repo <repo-root>` mit.

## Subagents starten

Starte jeden Subagent im Hintergrund, damit du für den Nutzer ansprechbar bleibst. Nimm für einen Lead in
Claude Code den Subagent-Typ `qatlas:lead`, sonst einen allgemeinen Subagent-Typ des Hosts, nie den
Worker-Typ, weil ein Lead committet und Worker startet, wo der Host es erlaubt. Ergänze nichts, was
Berechtigungen, Sandbox oder Zustimmungsabfragen lockert. Subagents arbeiten unter den Berechtigungen dieser
Session, und ihre Zustimmungsabfragen erreichen den Nutzer hier. Kann der Host keine Subagents starten, starte
nicht und nenne das Hindernis.

Setze in jedem Auftrag alle Platzhalter als feste Werte ein, Pfade absolut, nenne `<code-repo>`, wo der Code in
einem anderen Repo liegt, und ergänze den Teil der freien Anweisung zum Lauf, der diesen Subagent betrifft.

## Leseliste

1. **Vor dem ersten Schritt:** [Fragen ans Projekt](../../references/project-questions.md), [die
   Lauf-Konfiguration](playbook-run-config.md), [die
   Backlog-Norm](../../../qatlas-core-backlog/SKILL.md), [Tasks auswählen](playbook-task-selection.md) und
   [Integration über Pull Requests](playbook-git-pr.md), bei einem GitHub-Repo mit `gh` außerdem [Pull
   Requests auf GitHub](playbook-git-pr-github.md).
2. **Bevor du ein Paket selbst führst:** [die Lead-Rolle](lead.md).
3. **Vor dem ersten eigenen Commit:** [die Git-Norm](../../../qatlas-core-git/SKILL.md) und ihre
   [Commit-Referenz](../../../qatlas-core-git/references/playbook-commit.md).
4. **Bevor du offene Tasks selbst sicherst, an `review` oder nach einem Abbruch:** [der
   Git-Workflow](playbook-git-workflow.md).
5. **Sobald jedes Paket mit `done` ohne `rest` geendet hat oder gesichert ist und „Pakete
   nachziehen“ kein Paket mehr bildet:**
   [Laufende](playbook-run-end.md), [der Abschlussblock](../../references/playbook-closing-block.md) und,
   falls noch nicht gelesen, [Entscheidungen vorlegen](../../references/playbook-decision-card.md).
6. **Sobald einer dieser Fälle eintritt:** [Sonderfälle des Supervisors](playbook-run-exceptions.md). Der
   Nutzer nennt weitere Tasks für diesen Lauf („Erweitern“), ein Lead endet mit `rest` oder ohne `done`
   („Ende eines Subagents“), du setzt einen Lauf nach einer Verdichtung oder in einer neuen Session fort
   („Fortsetzen“) oder der Nutzer bricht den Lauf ab („Abbruch“).

## Ohne Nutzer

Warte während des Laufs bei keinem Schritt auf eine Antwort des Nutzers. Das
gilt auch, wenn eine Meldung von Host oder Werkzeug auf den Nutzer verweist. Leite daraus keine weitere
Autorisierung ab: Korrekturbudget, Paketgrenze und Grenzen des Laufs gelten unverändert. Nur „Erweitern“ in
den Sonderfällen bringt Pakete über die Paketgrenze hinaus.

1. **Vorab klären:** Prüfe vor dem ersten Schritt alles, was den Lauf später anhalten würde: Erreichbarkeit
   und Schreibrecht des Planungssystems, benötigte Werkzeuge, Authentifizierungen und Subagents sowie
   absehbare Berechtigungsabfragen des Hosts. Bündle offene Punkte in einer einzigen Rückfrage und starte erst
   nach deren Klärung. Ohne offene Punkte starte direkt.
2. **Aus Projektwissen entscheiden:** Suche die Antwort auf eine Frage nach „Quellen“ in der Navigation,
   bevor du annimmst oder übergibst. Belegen Taskvertrag, Entscheidungen, Anforderungen, Konventionen oder
   anderes maßgebliches Wissen sie, antworte danach und nenne die Quelle. Schließe eine fehlende
   Ausführungsreife nur so.
3. **Annehmen:** Ist die Antwort nicht belegt, die Entscheidung aber reversibel, lokal und ohne Änderung von
   Ziel, Scope oder Abnahmekriterien, gib die begründet beste Option als Antwort weiter und protokolliere sie mit
   `log --type annahme`.
4. **Übergeben:** Übergib nur in diesen Fällen: eine Änderung an Ziel, Scope oder Abnahmekriterien, eine
   Wirkung nach außen oder eine, die sich nicht zurücknehmen lässt, eine Frage zu Sicherheit oder
   Berechtigung, ein Widerspruch zwischen maßgeblichen Quellen oder zu einer Entscheidung des Nutzers, oder
   eine Frage, die du weder nach Schritt 2 beantworten noch nach Schritt 3 annehmen kannst. Antworte dann mit
   der Anweisung, den Task an `review` zu übergeben und mit dem nächsten Task des Pakets fortzufahren.

**Knapper Platz ohne Bereinigungsschritt des Projekts:** Protokolliere es als `risiko`.

## Vorbereitung

1. **Freier Platz:** Prüfe den freien Platz des Dateisystems mit dem Repo gegen den Schwellenwert der
   Projektanweisungen, sonst 5 GB. Liegt er darunter, führe den dort genannten Bereinigungsschritt aus. Reicht
   das nicht oder ist keiner genannt, starte nicht und nenne das Hindernis.
2. **Vorbedingungen:** Fehlt eine davon, starte nicht und nenne das Hindernis. Kann eine Antwort des Nutzers
   es beheben, etwa eine fehlende Erlaubnis, frage danach in der gebündelten Rückfrage aus „Ohne Nutzer“:
   - **Remote:** Jedes Repo, in das der Lauf integriert, hat ein Remote mit dem Integrationsziel des
     Projekts: dem Branch, den eine Projektvorgabe dafür nennt, sonst dem Hauptbranch. Er ist der
     Kontroll-Branch `<control-branch>`.
   - **Code-Plattform:** Die Mittel für Push, Pull Request und Merge sind verfügbar.
   - **Erlaubnis:** Eine Nutzer- oder Projektvorgabe erlaubt Push, Pull Request und Merge. Der Aufruf von
     `run` erlaubt keines davon.
   - **Status am Commit:** Eine Prüfung meldet einen Status am Commit. Belegt ist das durch eine
     Projektvorgabe, die sie nennt, oder durch einen Status an einem der jüngsten Commits des Kontroll-Branches
     im Remote oder am Head eines seiner jüngsten Pull Requests.
   - **Planungssystem:** Gebunden ist ein Planungssystem außer dem lokalen Backlog, und es ist erreichbar.
3. **Arbeitsweise:** Eine Abweichung von diesen Anweisungen gilt für den Lauf nur, wenn sie vor seinem Start
   feststeht: als Projektvorgabe oder als ausdrückliche Anweisung des Nutzers im Gespräch für diesen Lauf.
   Während des Laufs ändert keine Rolle die Arbeitsweise.
4. **Voriger Lauf:** Zeigt `<run> report` einen `cursor` über 0 und `ended: false`, rufe `<run> begin` auf,
   das den Lauf fortsetzt, und mache danach nach „Fortsetzen“ in den Sonderfällen weiter. Verweigert `begin`, weil eine andere
   Session den Lauf noch steuert, starte nicht und nenne dem Nutzer das Hindernis mit der Meldung von `begin`.
   Übernimm den Lauf mit `<run> begin --takeover` und verwirf ihn mit `<run> begin --discard` nur auf
   ausdrückliche Anweisung im Aufruf. Sonst beginne den Lauf mit `<run> begin --limit <n>` und der
   Paketgrenze aus „Pakete bilden“ in [Tasks auswählen](playbook-task-selection.md), `0` für keine.
5. **Basis:** Die Integrationsbasis `<basis>` ist `origin/<control-branch>`.
6. **Teststrategie:** Fehlt `.qatlas-brain/TESTING.md` in einem vorhandenen `.qatlas-brain/` und nennen
   auch die übrigen Projektanweisungen keine Teststrategie, lege sie nicht selbst an. Lege im Abschlussblock
   unter `Entscheiden` einen Vorschlag vor, der die Fragen der Teststrategie des Projekts aus [Abnehmen und
   integrieren](playbook-acceptance.md) beantwortet, soweit Manifeste, CI-Konfiguration und vorhandene
   Anweisungen sie belegen. Bis dahin gilt der Standard aus
   „Abnehmen und integrieren“.

## Pakete bilden

Wähle die Tasks aus und verteile sie auf Pakete nach [Tasks auswählen](playbook-task-selection.md).

Protokolliere jedes Paket mit `<run> plan --package <package> --tasks <id,id,...>` und starte es sofort. Sag
dem Nutzer in einer Zeile, wie viele Tasks und Leads starten, und starte direkt.

Endet ein Paket ohne Nachfolger, handle nach „Pakete nachziehen“ in [Tasks
auswählen](playbook-task-selection.md).

## Leads starten

Starte für jedes Paket, das du nicht selbst führst, einen Lead mit diesem Auftrag, auch wenn mehrere Pakete
dasselbe Repo ändern. Jeder Lead landet seine Pull Requests selbst, ohne auf einen anderen zu warten:

> Du bist der Lead des Pakets <package> eines Laufs mit den Tasks <id,id,...>. Lies
> `<plugin-root>/skills/qatlas/modes/run/lead.md` vollständig und arbeite danach. Steuerskript: `<run>`,
> Lauf-Werkzeuge: `<tools>`, Repo-Wurzel: `<repo-root>`, Integrationsbasis: `<basis>`, Temp-Verzeichnis:
> `<tmp>`.

Setze `<tmp>` auf `<repo-root>/.qatlas/local/run/tmp/<package>/`. Ein Nachfolger erhält dasselbe
Verzeichnis. Für einen Nachfolger ergänze den Hinweis, dass er übernimmt, mit seinen verbleibenden Tasks. Gib
keinem Auftrag eigene Vorgaben zu Kontext oder vorzeitigem Ende mit.

## Überwachung

Warte mit `<run> wait --since <cursor> --min-free <GB>`: zuerst `--since 0`, danach mit dem `cursor` der
letzten Ausgabe, wobei `<GB>` der Schwellenwert aus „Freier Platz“ ist. Führe `wait` als Hintergrundbefehl
aus, dessen Abschluss der Host meldet, ohne eigenes `--timeout`. Kennt dein Host keine solchen
Hintergrundbefehle, führe es im Vordergrund aus, mit `--timeout` knapp unter dem höchsten Befehls-Timeout des
Hosts. Überwache sonst nur über die Abschlussmeldungen deines Hosts zu seinen Subagents, ohne eigene Monitore,
Crons oder Warteschleifen.
Wartest du ohne `wait`, etwa auf den lesenden Worker der Auswahl, den Status
nach `end`, den Lead nach „Rote Schlussprüfung“ in Laufende oder einen anderen Agenten, auf den du direkt
wartest, starte
parallel `<run> heartbeat` als Hintergrundbefehl ohne eigenes `--timeout`, damit dein Prompt-Cache nicht
abläuft. Starte ihn nach jedem Ende erneut, solange du wartest, und beende ihn, sobald das Warten endet. Ohne
Hintergrundbefehle des Hosts entfällt er.
Blockiert ein Stop-Hook des Hosts dein Stoppen, weil der Lauf aktiv ist und keine Hintergrundarbeit läuft,
setze dein eigenes Paket fort, starte nach Lage Nachfolger oder neue Pakete oder führe
`<run> end` aus.
Nach `end` bring den Lauf nach [Laufende](playbook-run-end.md) bis zu `<run> close`.

Protokolliere, was du selbst zum Abschlussblock beiträgst, sofort mit `<run> log --type <type> --package
<package> --task <id> --text "<text>"`, so formuliert, wie es dort stehen wird: `annahme`, `abweichung`,
`risiko` (nicht öffentlich erfasst), `erfasst` (jeder Task, den du neu anlegst, als `<Thema>: <was>.
<Warum>. <Status>`, bei `draft` mit der offenen Frage), `entscheiden`, `pruefen` (jede Erprobung, die ein an
`review` übergebener Task vom Nutzer erwartet), `umfang` (jede Datei oder jeder Task über seiner Grenze, mit
Umfang und Grund), `regel` (geltende Entscheidung für alle) und `werkzeug` (Steuerskript, Lauf-Werkzeuge oder
diese Anweisungen verhalten sich anders, als sie selbst beschreiben, oder zwei ihrer Regeln widersprechen
sich, mit Nachweis).

- **`question`:** Antworte mit `<run> answer --package <package> --answer "<Antwort>"` an das Paket des
  Ereignisses: aus dem Projektwissen mit Quelle, sonst nach „Ohne Nutzer“. Kann die Lage wiederkehren, etwa ein instabiler Test, protokolliere die Antwort einmal als
  `regel` mit `--text "<Lage>: <Entscheidung>"`. Fragt ein Lead nach einer weiteren Korrektur, antworte nach
  „Korrekturbudget“ in [Abnehmen und integrieren](playbook-acceptance.md) und protokolliere die Zustimmung mit
  `log --type annahme` und `--task <id>`.
- **Ende eines Leads mit `rest` oder ohne `done`:** Handle nach „Ende eines Subagents“ in den
  Sonderfällen.
- **`disk`:** Führe den Bereinigungsschritt aus, den das Projekt dafür nennt. Ohne einen handle nach
  „Ohne Nutzer“. Fragt ein Lead danach zu einer Prüfung, die an der Umgebung scheiterte, lass sie ihn einmal
  wiederholen, nicht gleichzeitig mit einer anderen langen Prüfung dieses Laufs.

## Neue Tasks

Neue Tasks entstehen im Lauf nur aus Befunden der laufenden Arbeit. Lege einen Befund, den du selbst erfasst,
sofort nach „Nebenbefunde festhalten“ in [Einen Task ausführen](playbook-task-execution.md) an und entscheide
dabei selbst über `ready` oder `draft`. Der Status eines Tasks, den ein Lead anlegt, steht mit dem Anlegen
fest: Prüfe ihn nicht nach und lass ihn von keinem Subagent prüfen.

Nenne unter `Neu` im Abschlussblock jeden neuen Task mit seinem Status, bei `draft` mit der offenen Frage.
Ein `ready` angelegter kann noch in diesem Lauf starten, ein `draft` nie.

## Laufende

Tritt der Fall aus Schritt 5 der Leseliste ein, beende den Lauf nach [Laufende](playbook-run-end.md).
