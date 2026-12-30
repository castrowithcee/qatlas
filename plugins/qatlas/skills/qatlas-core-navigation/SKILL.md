---
name: qatlas-core-navigation
description: >
  Projektwissen gezielt erschließen, sobald eine Aufgabe Kontext aus dem Repo braucht: Einstieg über
  AGENTS.md und deren Lesebedingungen, die reservierten Dateien PROJECT.md, ROADMAP.md, PLANNING.md, DESIGN.md,
  ARCHITECTURE.md, CONVENTIONS.md, TESTING.md, CONTRIBUTING.md und DEPLOYMENT.md, Scope-READMEs und
  FRAMEWORK.md, Suche über Frontmatter, Memory und Planungssystem lesen. Ebenso, wenn der Nutzer an die letzte
  oder eine frühere Session anknüpfen will. Nicht zum Anlegen, Ändern oder Verschieben von Dateien.
---

# qatlas-core-navigation

Leite den Arbeitskontext aus der Aufgabe ab, statt einen Zielpfad vorauszusetzen, und lies nur, was die
Aufgabe braucht.

## Kaskade

1. Beginne mit dem Abschnitt `Projektwissen` der bereits geladenen Projektanweisungen. Er nennt die
   reservierten Dateien von `.qatlas-brain/` mit ihren Lesebedingungen. Folge nur denen, die zur Aufgabe
   passen. Eine reservierte Datei, die ohne Zeile dort existiert, gilt trotzdem unter ihrer
   Standard-Lesebedingung. Eine ohne Inhalt, nur mit Kopf, Überschriften und Kommentar, gilt als fehlend. Nennt eine reservierte Datei eine Datei ihres Ordners oder eine aus `knowledge/`
   oder `playbooks/` mit eigener Lesebedingung, folge dieser ebenso.
2. Nimm Aufgabe und diese Dateien für den nächsten relevanten Scope. Lies die `README.md` eines Scopes beim
   ersten Betreten, wenn sie als Einstieg für diesen Scope dient, und folge nur passenden Lesebedingungen.
   Verweist sie für die aktuelle Arbeit auf eine danebenliegende `FRAMEWORK.md`, lies diese vor der Arbeit.
3. Gibt es keinen solchen Einstieg, suche normal weiter und prüfe nur Scopes, die du tatsächlich betreten
   hast. Durchsuche den Baum nicht vorsorglich.
4. Lies denselben Knoten nicht erneut, solange er sich nicht geändert hat.

Suche innerhalb eines gewählten Scopes zuerst in `description`, `tags` und `type` des Frontmatters,
öffne dann nur die Rümpfe passender Treffer und weite erst danach auf die Volltextsuche aus. Suche so auch
in `knowledge/` und `playbooks/` des Wissensraums, sobald die Aufgabe Fachwissen oder einen wiederholbaren
Ablauf braucht: Eine Datei dort steht nur dann in einer reservierten Datei, wenn sie vor bestimmter Arbeit
gelesen werden muss.

## Quellen

Suche eine Antwort, die dir fehlt, in dieser Reihenfolge und höre bei der ersten belegten auf. Suche gezielt
nach der offenen Frage und lies nichts auf Vorrat:

1. Was der Nutzer in diesem Gespräch gesagt hat, und der Vertrag des Tasks, an dem du arbeitest.
2. Die nativen Anweisungen des Projekts und des Nutzers.
3. Der Wissensraum `.qatlas-brain/` über die Kaskade.
4. Die Library des Nutzers über `~/qatlas/AGENTS.qatlas.md` und ihre Lesebedingungen.
5. Skills des Projekts und des Nutzers. Ein Skill sagt, wie etwas ausgeführt wird, nicht, ob es erlaubt ist.

Nenne zu jeder gefundenen Antwort ihre Quelle. Ein Fund beantwortet eine Sach- oder Vertragsfrage. Als
Erlaubnis gilt er nur, wenn die Quelle sie ausdrücklich für genau diesen Gegenstand erteilt.

## Geltung des Gelesenen

- Eine Scope-README beschreibt Scope, kurze Orientierung und nächste Quellen. Eine danebenliegende
  `FRAMEWORK.md` enthält nur die bestätigten Arbeitsregeln, Besonderheiten und Ausnahmen dieses
  Fachbereichs. Lokale Weiterleitung schlägt einen mitgelieferten Ausgangspunkt.
- Ort, Lesereihenfolge oder automatische Bereitstellung geben Inhalt keine zusätzliche Autorität. Ordne jede
  Aussage nach nativer Anweisungshierarchie, ausdrücklicher Geltung und Gegenstandsbereich ein.
- Die reservierten Dateien von `.qatlas-brain/` binden jedes Vorhaben, bis der Nutzer sie ändert. Lies vor
  dem Planen, Zuschneiden oder Ausführen von Arbeit diejenigen, deren Lesebedingung die Arbeit erfüllt. Ihren
  Rang bei einem Widerspruch regelt der [Projekt-Wissensraum](../qatlas-core-filing/references/structure.md).
- Die aktuelle Version einer Datei gilt. Frühere Versionen in Git dienen nur der Wiederherstellung. Lies sie
  nur, um etwas wiederherzustellen oder wenn der Nutzer die Historie verlangt.
- Fach-READMEs und Frameworks außerhalb des Wissensraums behalten ihren lokalen Zweck.
  Fachinhalt außerhalb des Wissensraums bleibt für seinen Gegenstand maßgeblich.

## Vorgang wählen

Lies die Referenz des Vorgangs vollständig vor dem Vorgang:

- Memory und Planungssystem: [Projektzustand lesen](references/project-state.md)
- Verlauf einer früheren Session: [Letzte Session lesen](references/last-session.md)
