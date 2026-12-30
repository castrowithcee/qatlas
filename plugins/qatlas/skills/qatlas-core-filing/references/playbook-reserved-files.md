---
description: >
  Eine reservierte Datei des Wissensraums erstmals füllen: Antworten aus dem Vorhandenen belegen, nur das
  Offene in einfachen Worten fragen, dazu die Kernfragen für PROJECT.md, ROADMAP.md, PLANNING.md, DESIGN.md,
  ARCHITECTURE.md, CONVENTIONS.md, TESTING.md, CONTRIBUTING.md und DEPLOYMENT.md.
---

# Reservierte Datei füllen

Aufgabe, Lesebedingung und Bearbeitungsrecht jeder reservierten Datei stehen im [Projekt-Wissensraum](structure.md).

Stammt der erste Eintrag aus einer einzelnen Aussage des Nutzers, trage genau diese ein und frage nichts weiter.
Füllst du die Datei, weil eine Arbeit ihre Antworten braucht, gehe so vor:

1. **Belegen:** Beantworte jede Kernfrage der Datei zuerst selbst aus dem, was das Repo zeigt: Manifeste,
   Skripte, CI- und Linter-Konfiguration, Git-Historie, Branches und Remotes, vorhandene Anweisungen und
   Dokumentation. Eine belegte Antwort ist keine Frage an den Nutzer.
2. **Fragen:** Frage nur, was offen bleibt und das Verhalten eines Agenten ändert. Stelle diese Fragen in
   einer Nachricht: nummeriert, in einfachen Worten ohne Fachjargon und jede mit deinem Vorschlag, sodass eine
   kurze Zeile wie `1 ja, 2 wie vorgeschlagen` als Antwort genügt. Nenne dabei in einem Satz, was du schon
   belegt hast, damit der Nutzer es korrigieren kann. Eine Berechtigung fragst du immer, weil sie sich nicht
   ableiten lässt.
3. **Eintragen:** Trage nur Beantwortetes ein, je Antwort eine knappe Aussage. Lass eine unbeantwortete Frage
   weg, statt eine Annahme als Regel oder einen leeren Abschnitt einzutragen.

Die Kernfragen sind das Mindeste, kein Formular: Trifft eine Frage auf das Projekt nicht zu, etwa die nach
einer Plattform bei einem Repo ohne Remote, entfällt sie ohne Eintrag.

## PROJECT.md

Der Code ist für diese Datei kein Beleg: Er zeigt, was gebaut ist, nicht, was gewollt ist. Belege eine Antwort
nur aus Aussagen des Nutzers, aus seinen eigenen Texten, etwa einem Briefing oder der README, und aus dem
Inhalt des Wissensraums wie Policies, Architekturentscheidungen, Wissen und Memories. Frage alles Übrige.
Code und Umsetzungsstand sind nur Grundlage für einen Vorschlag.

In einem bestehenden Projekt schlage den Inhalt aus Wissensraum und Projektstand vor. Lege den Entwurf einmal
gebündelt vor, kennzeichne Abgeleitetes als Vorschlag und frage in derselben Nachricht, was offen bleibt.
Leite Zielbild und Nicht-Ziele nie unbestätigt aus dem Bestand ab.

Schreibe die Datei erst, nachdem der Nutzer ihren Inhalt ausdrücklich bestätigt hat, und trage nur Bestätigtes
ein. Lehnt er das Anlegen ab, arbeite ohne sie weiter.

1. Wozu gibt es das Projekt, und für wen?
2. Was soll es sein, wenn es fertig ist, und was davon ist erst für später vorgesehen?
3. Was soll es ausdrücklich nicht sein oder nicht können?
4. Welche Grundsätze gelten für das ganze Produkt, auch für Funktionen, die es noch nicht gibt, und aus welchem
   Grund?
5. Welche Fachbegriffe braucht man, um das Projekt zu verstehen, und was bedeuten sie hier?

Nennt eine Antwort das Verhalten einer einzelnen Funktion oder eines Bereichs, trage sie in
`project/project-<bereich>.md` ein.

## ROADMAP.md

Diese Datei entsteht meist aus einer Entscheidung des Nutzers über den Fokus. Der Bestand ist kein Beleg:
Offene Tasks und Epics zeigen, was angelegt ist, nicht, was im Fokus stehen soll. Belege eine Antwort nur aus
Aussagen des Nutzers und aus `PROJECT.md`, und frage alles Übrige.

1. Welche Wirkungen stehen gerade im Fokus, und warum?
2. Welche Reihenfolgen sind zwingend, und warum? Alles Übrige ist beweglich.

## PLANNING.md

Diese Datei entsteht meist aus einer einzelnen Anweisung. Belege eine Antwort aus Aussagen des Nutzers und
aus dem, was die übrigen reservierten Dateien über Kopplungen und Abhängigkeiten festhalten.

1. Welche Teile des Projekts hängen so zusammen, dass ein Fehler oder eine Änderung an einem auch die anderen
   betrifft, etwa mehrere Oberflächen derselben Funktion?
2. Was muss ein Task hier immer mittragen, das sich aus seinem Gegenstand allein nicht ergibt?
3. Welche externen Abhängigkeiten, Zustimmungen oder Fristen bestimmen Zuschnitt oder Reihenfolge?

## DESIGN.md

Ein Projekt ohne Oberfläche hält nur diesen Satz fest. Eine Oberfläche ist auch eine im Terminal.

1. Welchen Eindruck soll die Oberfläche machen, und gibt es ein Vorbild oder einen abgenommenen Entwurf? Wo liegt er?
2. Auf welchen Geräten und mit welchen Eingaben muss sie bedienbar sein, und welches ist das wichtigste?
3. Welche Muster gelten überall, etwa für Navigation, Anlegen, Speichern, Löschen und Tasten? Belegt meist durch
   die vorhandenen Komponenten.
4. Wie zeigt sie leere, ladende und fehlerhafte Zustände?
5. In welcher Sprache und in welchem Ton spricht sie den Nutzer an?
6. Welche Anforderungen an Barrierefreiheit gelten?

## ARCHITECTURE.md

1. Aus welchen Teilen besteht das System, und wofür ist jeder zuständig? Belegt meist durch den Code.
2. Welcher Teil darf welchen kennen oder aufrufen, und wie fließen die Daten?
3. Wie sind die Daten aufgebaut, und wie ändert sich ihre Form, ohne Bestehendes zu verlieren?
4. Welche Schnittstellen sind nach außen oder zwischen Teilen zugesagt, wie melden sie Fehler, und was darf an ihnen
   brechen?
5. Welche Grenzen gelten unbedingt, etwa zwischen öffentlich und privat oder an einer Sicherheitsgrenze?
6. Wo werden Rechte geprüft und durchgesetzt?
7. Welche Entscheidungen sind bindend, und aus welchem Grund? Frage nach dem Grund, wenn ihn nichts belegt.
8. In welchen Bereichen können mehrere Agents oder Menschen parallel arbeiten, ohne dieselben Stellen zu
   ändern, und über welche Schnittstellen berühren sie sich? In einem Projekt ohne Code sind das Themen oder
   Ordner.

## CONVENTIONS.md

1. In welcher Sprache stehen Texte, Code-Kommentare und Commit-Nachrichten? Belegt meist durch die
   vorhandenen Dateien und die Historie.
2. Welche Regeln zu Stil, Benennung und Ablage gelten, die kein Werkzeug durchsetzt?
3. Welche Muster sind vorgeschrieben, und welche Praktiken sind verboten?

## TESTING.md

1. Welche Prüfungen gibt es, mit welchem Befehl, und welche sind schnell, welche teuer? Belegt meist durch
   Manifeste, Skripte und CI-Konfiguration.
2. Was muss vor einem Commit grün sein, was vor einer Übergabe, und was prüft nur die CI? Erwartet das Projekt
   eine bestimmte Abdeckung?
3. Braucht eine Prüfung etwas, das sich nicht teilen lässt, etwa einen Port, eine Datenbank oder ein Gerät?
   Ab welchem freien Platz auf dem Rechner wird bereinigt, und womit?
4. Was geschieht bei einem roten, einem instabilen und einem defekten Test: Wer repariert, was wird
   abgebrochen, und was wird als Entwurf im Planungssystem erfasst?

## CONTRIBUTING.md

1. Auf welchem Branch landet fertige Arbeit, und ist er geschützt? Belegt meist durch den Standard-Branch und
   die Schutzregeln der Plattform.
2. Landet eine Änderung direkt oder über eine Review-Anfrage wie einen Pull Request? Auf welcher Plattform,
   und mit welchem Mittel wird sie geöffnet, geprüft und gemergt? Belegt meist durch Remote, CI-Konfiguration,
   frühere Review-Anfragen und die verfügbaren Werkzeuge.
3. In welcher Form wird gemergt, und was muss davor grün oder erledigt sein? Belegt meist durch die Historie
   und die Schutzregeln.
4. Wie heißen Branches, und welcher Form folgen Commit-Nachrichten? Belegt meist durch die Historie.
5. Was darf ein Agent ohne Rückfrage: committen, pushen, eine Review-Anfrage öffnen, mergen? Immer eine Frage
   an den Nutzer.

## DEPLOYMENT.md

Die Fragen 1 bis 5 gehören in den Abschnitt `Release`, 6 bis 9 in den Abschnitt `Hosting`. Läuft das Projekt nur
auf den Rechnern seiner Nutzer, sagt `Hosting` genau das in einem Satz. Wird ein Server in einem eigenen Repo
gepflegt, nennt `Hosting` nur dessen Adresse.

1. Wie wird ausgeliefert oder veröffentlicht, mit welchem Befehl oder welcher Pipeline, und was muss davor
   erfüllt sein?
2. Zählt das Projekt Versionen, und wenn ja, nach welchem Schema? Durchläuft eine Version Stufen, bevor sie
   fertig ist? Belegt meist durch Manifeste, vorhandene Tags und die Historie.
3. Setzt das Projekt Versions-Tags, und mit welchem Befehl oder Workflow? Stellt dieser selbst fest, dass die
   Prüfungen für genau diesen Commit grün sind, und verweigert er den Tag sonst? Belegt meist durch Skripte und
   CI-Konfiguration.
4. Wie wird eine Auslieferung zurückgenommen?
5. Wer darf einen Versions-Tag setzen, und was darf ein Agent ohne Rückfrage: veröffentlichen, ausliefern, einen
   Versions-Tag setzen? Immer eine Frage an den Nutzer.
6. In welchen Umgebungen läuft das System, und wo? Belegt meist durch Konfiguration, Skripte und CI.
7. Was wird gesichert, wie wird es wiederhergestellt, und woran bemerkt man eine Störung?
8. Wo liegen Zugänge und Secrets, und wie kommt ein Agent an das, was er braucht, ohne sie ins Repo zu
   schreiben?
9. Darf ein Agent ohne Rückfrage in eine laufende Umgebung eingreifen? Immer eine Frage an den Nutzer.
