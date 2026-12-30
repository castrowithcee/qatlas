---
name: qatlas-core-backlog
description: >
  Planungs- und Taskarbeit im maßgeblichen Planungssystem: ein Vorhaben oder einen Vorschlag im Gespräch
  planen, bewerten oder in Tasks schneiden, Aufgaben anlegen, auswählen, beanspruchen, Status setzen,
  übergeben oder abschließen, Issues, Felder, Ideen und Epics des lokalen Qatlas-Backlogs führen sowie das
  Planungssystem eines Projekts anbinden, prüfen oder wechseln. Verwenden, sobald Planungs- oder Taskarbeit
  über das bloße Anzeigen des geladenen Backlogs hinausgeht, auch ohne Modus.
---

# qatlas-core-backlog

Arbeite nur im Planungssystem, das `.qatlas-brain/backlog/BACKLOG.md` nennt, und nach seiner Bindung.
Nutzer- oder Projektvorgaben haben Vorrang.

- Nimm Objekt, Zugang und Statusmerkmal für Planungs-, Orchestrierungs- und Taskarbeit ausschließlich aus der
  Bindung. Der lokale Backlog ist eine Bindung wie jede andere. Pflege ihn neben einem anderen System nicht
  als Spiegel. Lege Ideen am Entwurfsobjekt ab, das die Bindung nennt.
- Die Einheit eines Planungssystems ist ein Issue. Das System behält seine eigenen Namen, Statuswerte, Typen
  und Felder. Ein Issue, dessen Merkmal nach der Bindung für einen Status dieser Norm steht, ist ein Task.
  Ein Issue ohne solches Merkmal, etwa eine Idee oder ein Epic, ist keiner.
- Widersprechen sich native Projektanweisungen und `BACKLOG.md`, ändere nichts und kläre, welche Aussage
  aktualisiert werden muss.

## Status

Jeder Task trägt in jedem Planungssystem genau einen dieser Status. Woran das System ihn zeigt, sagt die
Bindung.

- `draft`: Der Task selbst hat eine offene Frage zu Ergebnis, Scope-in, Scope-out, Ansatz, Abnahmekriterien
  oder einen ungeprüften Ist-Stand, der diese Punkte wesentlich ändern könnte. Dazu zählt ein Inhalt, der von
  der Form eines Ergebnisses abhängt, das erst ein offener Task herstellt und kein Vertrag festlegt. Wartet
  der Task nur auf dieses Ergebnis, ist er `ready` mit Abhängigkeit.
- `ready`: Ausführungsreif nach „Ausführungsreife“.
- `in-progress`: Eine Ausführung hat den Task beansprucht. Das Signal bleibt auch nach einem Abbruch
  stehen. Kläre ohne sichtbaren Bearbeiter zuerst Zuständigkeit und Arbeitsstand und versetze den Task dann
  nach seinem tatsächlichen nächsten Schritt in einen anderen Status.
- `review`: Der nächste Schritt ist eine konkrete Entscheidung, Erprobung oder Handlung des Nutzers.
- `waiting`: Eine externe Voraussetzung, Ressource oder ein externes Ereignis verhindert das Weiterarbeiten.
  Grund und Wiederaufnahmesignal sind konkret benannt. Eine unfertige interne Task-Abhängigkeit allein genügt
  nicht.
- `deferred`: Der Nutzer hat die Arbeit bewusst auf später verschoben. Weder ein Blocker noch eine offene
  Frage ist Voraussetzung. Anders als bei `waiting` blockiert nichts Externes, der Nutzer hat entschieden,
  dass die Arbeit jetzt nicht dran ist.
- `done`: Abnahmekriterien erfüllt, vereinbarte Prüfungen verifiziert, Dokumentationswirkung erledigt und
  keine offene Frage. Verworfen und Duplikat sind Abschlussarten.

Zulässige Wege:

- `draft -> ready | waiting`
- `ready -> in-progress | draft | waiting`
- `in-progress -> ready | draft | review | waiting | done`
- `review -> ready | draft | waiting | done`
- `waiting -> draft | ready`
- `draft | ready | review | waiting -> deferred`
- `deferred -> draft | ready`
- `draft | ready | waiting | deferred -> done`, nur mit der Abschlussart verworfen oder Duplikat und nur auf
  Entscheidung des Nutzers
- `done -> ready`, nur wenn die erledigte Änderung zurückgenommen wurde, etwa nach einer roten Prüfung, mit
  dem Befund im Task

- Setze einen Task unmittelbar vor der ersten schreibenden Ausführung auf `in-progress`. Eine bloße Sichtung
  beansprucht ihn nicht.
- `ready` autorisiert keine Ausführung und sagt nichts über die Reihenfolge. Welcher Task zuerst drankommt,
  bestimmt die Reihenfolge des Planungssystems. Ordne sie nicht stillschweigend um. Ausführbare Arbeit, die
  nur nach hinten rückt, bleibt `ready`.
- Du darfst das Zurückstellen oder Zurückholen eines Tasks vorschlagen. Setze oder entferne `deferred` erst,
  wenn der Nutzer im Gespräch ausdrücklich zugestimmt hat, nie aus eigener Einschätzung und nie im
  autonomen Teil von `run`, weil dort kein Nutzer erreichbar ist. Nennt der Nutzer einen `deferred`-Task im
  Aufruf eines Modus ausdrücklich, gilt das als Zustimmung zum Zurückholen.
- Wähle einen `deferred`-Task nie aus, auch nicht im Scope des ganzen Backlogs, außer der Aufruf nennt ihn
  ausdrücklich. Wo du Status zählst oder aufzählst, nenne die Zahl der `deferred`-Tasks einmal getrennt.
- Technische Schwierigkeit allein macht einen Task weder zu `draft`, `review` noch `waiting`.
- Ein Issue ohne erkennbaren Status hat keinen. Behandle es nicht als `draft`, wähle es nicht zur
  Ausführung aus und setze ihm ohne Auftrag keinen Status. Ein Auftrag, den Backlog oder einen Abschnitt
  davon zuzuschneiden, umfasst es. Nenne die Anzahl, wo sie für Auswahl oder Übersicht zählt.

## Planen und Zuschneiden

Lies vor dem Anlegen oder Schneiden eines Tasks, in jedem Planungssystem und auch ohne Modus, vollständig
[Tasks zuschneiden](references/task-cutting.md).

Kläre, was du im Gespräch mit dem Nutzer planst oder schneidest, in diesem Gespräch bis `ready`. Lege eine
offene Entscheidung dort mit begründeter Empfehlung vor, statt sie im Task zu sammeln und den Nutzer auf
später zu verweisen. `draft` bleibt nur, was das Gespräch nicht beantworten kann.

## Epic

Ein Epic trägt den Umfang eines Bereichs, der noch nicht in Tasks geschnitten ist, und nennt, was zum
Schneiden noch fehlt. Woran das System ein Epic zeigt und wie es schließt, sagt die Bindung.

- Lege ein Epic nur an, wenn nach einem Zuschnitt bestätigter Umfang ungeschnitten bleibt, eines je Bereich.
- Ein Epic ist kein Task: Es trägt keinen Status, hat keine Abnahmekriterien und kein Epic unter sich. Wähle es nie zur
  Ausführung aus und behandle es nicht als `draft`.
- Entferne beim Schneiden den geschnittenen Teil aus dem Epic. Schließe es, sobald kein ungeschnittener Umfang
  mehr darin steht. Seine Zugehörigkeit zeigt ein geschnittener Task über seinen Bereich, eine Verknüpfung
  mit dem Epic braucht er nicht.

## Abhängigkeiten

- Task B hängt nur dann von Task A ab, wenn B ohne ein Ergebnis von A nicht ausgeführt oder nicht abgenommen
  werden kann, etwa weil B ein Modul, eine Schnittstelle, eine Migration oder eine Entscheidung nutzt, die erst
  A herstellt. Nenne dieses Ergebnis in der Abhängigkeit konkret.
- Fachliche Priorität, sinnvolle Reihenfolge, frühe Risikoklärung, gemeinsame Dateien oder der Wunsch,
  Konflikte zu vermeiden, sind nie eine Abhängigkeit. Reihenfolge steht allein in der Reihenfolge des
  Planungssystems.

## Ausführungsreife

`ready` bezeichnet belegte Ausführungsreife. Der Task beschreibt Ziel, Scope-in, Scope-out, Vorgehen und
Abnahmekriterien ohne bekannte Vertragsfrage. Bei Arbeit an einem vorhandenen System beruht er zusätzlich auf einer
Ausführungsgrundlage, die so weit geklärt ist, dass die Ausführung den Scope nicht erst entdecken muss:
belegter Ausgangszustand, bestehende Einstiegspunkte, erwartete Änderungsflächen, konkrete Prüfpfade und die
Dokumentationswirkung. Benötigte Laufzeiten, Werkzeuge, Zugänge und besondere Bearbeitungsrechte sind ohne
Secrets benannt und entweder verfügbar oder im Taskvertrag beschaffbar.

- Erwartete Änderungsflächen sind eine Arbeitskarte, keine starre oder vollständige Dateiliste. Scope-in und
  Scope-out bleiben die Autorität.
- Benenne Ausgangszustand, Einstiegspunkte und Änderungsflächen auf der Ebene von Komponente, Datei oder
  Schnittstelle, ohne Zeilennummern, weil Zeilen bis zur Ausführung veralten. Den genauen Stand gleicht die
  Ausführung beim Start ab.
- Die Dokumentationswirkung lautet `Ändern`, `Prüfen` oder `Keine` mit Begründung. `Ungeklärt` mit der
  fehlenden Information hält den Task in `draft`.
- Braucht der Task etwas außerhalb seines Repos oder Arbeitsbereichs, etwa die Version eines anderen Projekts,
  eine Bibliothek oder einen Dienst, ist geprüft, dass es in der benötigten Form vorliegt und was seine
  Übernahme erzwingt. Kläre im Gespräch, was fehlt oder dazukommt, schneide es als eigenen Task oder halte es
  als Abhängigkeit fest.
- Entsteht eine neue Bedienung oder ändert sie sich wesentlich, steht fest, nach welcher Vorgabe sie sich
  richtet, zuerst nach `.qatlas-brain/DESIGN.md`. Demo, Beispiel oder Nachbarprojekt gelten nur, wenn Nutzer oder
  Projektwissen das sagen.
- Beides gilt für jedes Vorhaben, auch große Epics, Features und Themen aus `goal`.
- Eine fehlende externe Voraussetzung führt zu `waiting`, eine ungeklärte Berechtigung oder Vertragsfrage zu
  `draft`. Reversible technische Details im ausdrücklichen Entscheidungsspielraum verhindern die Reife nicht.
- Beurteile Reife nach dem Inhalt, nie nach Überschrift oder Vorlage.

## Umfang und Verweise

Lies vor dem Schreiben eines Tasks oder dem Ändern seines Stands, in jedem Planungssystem, vollständig
[Inhalt eines Tasks](references/task-content.md). Halte einen Task so lang, wie seine Ausführung es verlangt,
und nicht länger.

- **Wissen gehört nicht ins Planungssystem:** Das Ergebnis einer Analyse oder Recherche, das spätere Arbeit
  braucht, steht als Datei im Wissensraum des Projekts, nie im Eintrag oder in der Historie eines Tasks. Ein
  Task, dessen Ergebnis eine solche Analyse ist, nennt diese Datei als Ergebnis und trägt am Ende nur das
  Ergebnis in wenigen Sätzen und den Verweis.
- **Jeder Task trägt seinen Ausschnitt:** Was die Ausführung aus einer gemeinsamen Quelle braucht, steht im
  Task selbst. Ein Verweis nennt Datei und Abschnitt und sagt, ob er Pflichtlektüre oder Hintergrund ist. Muss
  die Ausführung eine Quelle ganz lesen, um ihren Teil zu finden, ist der Task nicht `ready`.
- **Prüfwert:** Umfassen der Task und die Abschnitte, die er als Pflichtlektüre nennt, zusammen mehr als etwa
  2.000 Wörter, prüfe, ob der Task zu teilen oder der Ausschnitt enger zu fassen ist. Der Wert ist ein Signal
  für Ausreißer, kein Zielwert: Kürze keinen Task, der seine Länge braucht, und fülle keinen auf. Bleibt
  ein Task notwendig darüber, nenne dort die Wortzahl und den Grund.
- **URLs:** Eine URL steht nur im Task, wenn die Ausführung sie öffnen soll. Belege und Quellen bleiben in
  der Datei im Wissensraum.
- **Prüfung gegen externe Quellen:** Verlangt ein Task, etwas gegen eine externe Quelle zu prüfen, nennt er
  den Umfang, etwa welche Seiten oder Objekte, statt ihn offen zu lassen.

## Übergabe an den Nutzer

Bei `review` ist der Task vollständig beschrieben, und nur eine Entscheidung, Erprobung oder Handlung des
Nutzers steht aus. Ist offen, was entstehen soll (Ergebnis, Scope, Vorgehen oder Abnahmekriterien), ist der Task
`draft`. Der Task bleibt dabei eine Einheit. Lege für einen offenen Rest keinen neuen Task an.

Schreibe im selben Schritt, in dem du einen Task auf `review` setzt, die Übergabe in seinen aktuellen
Eintrag, so vollständig, dass der Nutzer ohne Task, Diff und Verlauf antworten kann:

- **Offener Punkt:** die eine Entscheidung, Erprobung oder Handlung. Bei einer Erprobung gehören Ort, Aktion
  und erwartetes Ergebnis je Schritt dazu, bei einer Handlung Ort oder Befehl und der erwartete Nachweis.
- **Belegter Stand:** was erledigt und geprüft ist und ob es integriert ist, sonst Branch, Worktree und Stand
  der nicht integrierten Arbeit.
- **Empfehlung:** bei einer Entscheidung die Optionen mit ihrer Folge und die begründete Empfehlung.
- **Danach:** was auf die Antwort folgt: der Abschluss oder die Arbeit, die ein neuer Lauf fortsetzt.

## Bindung

- Ohne Vorgabe des Nutzers oder des Projekts gilt der lokale Backlog. Seine Bindung ist
  `<plugin-root>/scaffold/.qatlas-brain/backlog/BACKLOG.md`, mit `<plugin-root>` als im Sessionkontext
  genanntem `QATLAS PLUGIN ROOT`. Übernimm sie unverändert, wenn ein Projekt zum lokalen Backlog wechselt.
- Fehlt `.qatlas-brain/`, gilt der lokale Backlog mit dieser Bindung. Lege dafür keine Datei des Wissensraums
  an und nenne dem Nutzer einmal `qatlas-project init`.
- Lege die Bindung an ein anderes System aus [der Bindungsvorlage](assets/external-binding.md) an und prüfe
  eine bestehende gegen deren Zeilen. Bei normaler Taskarbeit liest du nur `BACKLOG.md`.
- Beantworte die Zeilen der Vorlage in dieser Reihenfolge: aus Vorgaben des Nutzers oder des Projekts zum
  Planungssystem, aus einer lesenden Probe des Systems, zuletzt durch eine gebündelte Rückfrage. Unterstelle
  keinen Anbieter aus einem vorhandenen Git-Remote. Lege die fertige Bindung vor und schreibe sie nach
  Zustimmung.
- Schreibe je Zeile eine Antwort, ohne Begründung, Anleitung oder Anbieterwissen, denn `BACKLOG.md` wird in
  jeder Session geladen.
- Nenne als Merkmal, was das System am Issue selbst zeigt: Feld, Label, Typ, offen oder geschlossen. Jeder
  Status muss eindeutig erkennbar sein. Tragen zwei dasselbe Merkmal, nenne das ausdrücklich und welcher von
  beiden beim Lesen gilt.
- Hat das System unter ausführbaren Tasks keine Reihenfolge, schreibe „keine“. Der aktuelle Datensatz muss
  ohne Historie ausführbar bleiben.
- Lege Nachschlagedaten, die nur beim Schreiben nötig sind, etwa Feld- oder Options-IDs, Raten- und
  Batchgrenzen, in eine eigene Datei am Ort der Wahl des Nutzers und verweise aus der betroffenen Zeile mit
  Lesebedingung darauf.
- Wählt der Nutzer GitHub-Issues ohne eigene Vorgabe, lege [die Startvorlage für
  GitHub-Issues](assets/external-binding-github.md) als Ausgangspunkt vor, nicht als Standard.
- Wechsle das System nur auf ausdrücklichen Auftrag des Nutzers und nach [Planungssystem
  wechseln](references/system-switch.md).
- Prüfe `BACKLOG.md` bei Taskarbeit nicht auf Vollständigkeit. Fehlt die Antwort für den anstehenden
  Schritt, rate nicht und nenne den fehlenden Punkt. Die Zeile ergänzt nur, wer mit dem Nutzer spricht, nach
  dessen Zustimmung.

## Lokaler Backlog

Lies vor jeder Arbeit im lokalen Backlog vollständig [Lokaler Backlog](references/local-backlog.md).
