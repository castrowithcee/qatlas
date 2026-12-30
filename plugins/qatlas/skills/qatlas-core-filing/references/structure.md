---
description: >
  Aufbau des Projekt-Wissensraums .qatlas-brain/: AGENTS.md als Einstieg, die reservierten Root-Dateien mit
  ihrer Aufgabe und Lesebedingung, die festen Ordner mit ihrem Inhalt, das Verbot weiterer Ordner,
  Zonen, FRAMEWORK.md außerhalb des Raums, die Library des Nutzers mit ihren Funktionen und Dateinamen.
---

# Projekt-Wissensraum

`.qatlas-brain/` ist der versionierte, im Repo geführte Stand des Projektwissens. Er hält fest, wie das
Projekt gebaut, geprüft, bearbeitet und gepflegt wird. Der Fachinhalt des Repos bleibt an seinem
maßgeblichen Ort: In einem persönlichen OS liegen Policies zu Weiterbildung oder Finanzen außerhalb, Policies
zu Struktur und Pflege der Sammlung innerhalb. Bestehende Spezifikationen und Dokumentationsbäume werden
nicht dupliziert. Außerhalb des Wissensraums gelten die vorhandenen lokalen Strukturen und werden nicht auf
dieses Layout umgestellt. Nur der Inhalt der beiden Zonen bleibt unversioniert. Eine Entscheidung des Nutzers
darf den ganzen Wissensraum lokal per gitignore ausschließen.

## Einstieg

Die `AGENTS.md` des Repos ist der Einstieg. Ihr Abschnitt `Projektwissen` nennt jede vorhandene reservierte
Datei, jeweils mit der Lesebedingung, die sagt, vor welcher Arbeit sie gelesen wird, und der Frage, die sie
beantwortet. Im Wissensraum gibt es
keine README. Wird eine reservierte Datei angelegt, ergänze ihre Zeile in `AGENTS.md`. Wird sie entfernt,
entferne die Zeile.

Eine gleichnamige Datei im Root des Repos, etwa eine `CONTRIBUTING.md` für fremde Beitragende, gehört den
Lesern des Repos und ist keine reservierte Datei. Überschneidet sich beides, steht die Aussage an einem Ort,
und der andere verweist dorthin.

## Reservierte Root-Dateien

Reserviert sind diese Dateien im Root von `.qatlas-brain/`, nicht im Root des Repos. Jede hat eine Aufgabe
und einen festen Namen. Daneben wird nichts erfunden: Inhalt, der zu einer Aufgabe passt, gehört in diese
Datei, Inhalt, der zu keiner passt, ist eine Frage an den Nutzer. Eine reservierte Datei bleibt schlank und
enthält nur, was Code, Tests, Linter und Hooks nicht ohnehin durchsetzen.

- Wähle die Datei nach dem Inhalt einer Aussage, nicht nach dem Wort, mit dem der Nutzer sie nennt, und nie
  danach, welche Datei schon gefüllt ist. Eine Konvention zur Bedienung gehört in `DESIGN.md`.
- Init legt alle an, auch leer. Fehlt die passende trotzdem, lege sie mit `qatlas-project init` an, statt den
  Inhalt in eine vorhandene zu schreiben.
- Eine Datei ohne Inhalt, nur mit Kopf, Überschriften und Kommentar, gilt überall als fehlende Datei. Ihr
  `edit: locked` schützt erst, was darin steht.
- Braucht das Projekt eine Datei nicht, steht das als ein Satz mit Grund darin, sobald der Nutzer es bestätigt.

| Datei | Frage | Gehört hinein | Gehört nicht hinein | Standard-Lesebedingung | Standard-`edit` |
|---|---|---|---|---|---|
| `PROJECT.md` | Was bauen wir, für wen und warum? | Zweck, Zielgruppe, Zielbild, Nicht-Ziele, Grundsätze für das ganze Produkt mit ihrem Grund, zentrale Fachbegriffe und in je einem Satz, was für später vorgesehen ist | Verhalten einer einzelnen Funktion oder eines Bereichs (`project/`), Umsetzungsstand | vor dem Klären, Planen oder Zuschneiden von Arbeit | `locked` |
| `ROADMAP.md` | Was ist gerade wichtig, und was muss zwingend zuerst kommen? | die Wirkungen im Fokus und die zwingenden Reihenfolgen, je mit Grund | Tasks und ihr Stand (Planungssystem), für später Vorgesehenes (`PROJECT.md`) | vor der Wahl, was als Nächstes geklärt, geschnitten oder umgesetzt wird | `shared` |
| `PLANNING.md` | Was muss ein Task hier mitziehen, das man beim Zuschneiden leicht vergisst? | Kopplungen zwischen Teilen des Projekts, mitzuziehende Flächen, wiederkehrende und externe Abhängigkeiten, Pflichtteile der Abnahmekriterien | die technische Tatsache hinter einer Kopplung (`ARCHITECTURE.md`) | vor dem Klären, Planen oder Zuschneiden von Arbeit | `locked` |
| `DESIGN.md` | Wie sieht die Oberfläche aus, und wie bedient sie sich? | was für mehr als eine Funktion gilt: Gestaltungsrichtung, Bedienmuster, Einsatz gemeinsamer Komponenten, leere, ladende und fehlerhafte Zustände, Verhalten auf kleinen Bildschirmen, Barrierefreiheit, Sprache und Ton der Oberfläche, Ort abgenommener Entwürfe, für Web, App und Terminal | Ablauf einer einzelnen Funktion (`project/`), technischer Aufbau des Frontends (`ARCHITECTURE.md`), Werte, die als Variablen im Code stehen | vor dem Planen, Zuschneiden oder Ändern einer Oberfläche | `locked` |
| `ARCHITECTURE.md` | Wie ist das System technisch gebaut, Frontend wie Backend? | Module, Datenflüsse, Datenmodell, Schnittstellen und ihre Fehlerverträge, Abhängigkeiten, Grenzen, Durchsetzung von Rechten und die Bereiche, in denen parallel gearbeitet werden kann, mit dem Grund jeder bindenden Entscheidung | Schreibweise von Code (`CONVENTIONS.md`), Aussehen und Bedienung (`DESIGN.md`) | vor dem Ändern von Struktur, Modulen, Datenmodell oder Schnittstellen | `shared` |
| `CONVENTIONS.md` | Wie schreiben wir Code, Texte und Dateien? | Sprache, Stil, Benennung, vorgeschriebene Muster, Ablage, verbotene Praktiken | Aussehen, Bedienung und Texte der Oberfläche (`DESIGN.md`), Weg einer Änderung in den Zielbranch (`CONTRIBUTING.md`) | vor dem Schreiben von Code oder Dateien | `locked` |
| `TESTING.md` | Wie weisen wir nach, dass es funktioniert? | Teststrategie mit Befehlen, Stufen, Nachweis, Ressourcen, Abdeckungserwartungen, lokaler Testinstanz und was vor einem Commit oder einer Übergabe grün sein muss | Umgebungen, die Nutzer verwenden (`DEPLOYMENT.md`) | vor dem Ausführen von Prüfungen oder dem Ändern von Tests oder CI | `locked` |
| `CONTRIBUTING.md` | Wie kommt eine Änderung in den Zielbranch? | Branch-Muster, Zielbranch und sein Schutz, Pull-Request-Integration und Plattform, Merge-Form, Definition of Done, Erlaubnisse des Agenten bis zum Merge | alles nach dem Merge: Version, Release, Auslieferung (`DEPLOYMENT.md`) | vor dem Branchen, Committen oder Öffnen eines Pull Requests | `locked` |
| `DEPLOYMENT.md` | Wie kommt eine Version zu den Nutzern, und wo läuft sie? | im Abschnitt Release Versionsschema, Versions-Tag, Freigabe, Veröffentlichung, Auslieferung und Rückweg, im Abschnitt Hosting Umgebungen, Zugänge, Ort der Secrets, Backup, Überwachung und Störungen | der Weg bis zum Merge (`CONTRIBUTING.md`), die Pflege eines Servers, der ein eigenes Repo hat | vor dem Ausliefern, Veröffentlichen, dem Setzen eines Versions-Tags oder einem Eingriff in eine laufende Umgebung | `locked` |

Eine reservierte Datei mischt, was ihre Aufgabe braucht: Regeln, Wissen und Abläufe. Sie und die Dateien
ihres Ordners tragen deshalb keinen `type`.

Was in jeder Session gelten muss, etwa Zweck, Grenzen, Sichtbarkeit und die Lesebedingungen, bleibt in
`AGENTS.md`. Was über alle Projekte hinweg gilt, bleibt in der Library des Nutzers. Eine Entscheidung wird
mit ihrem Grund in die reservierte Datei eingearbeitet, die sie betrifft. Es gibt kein Entscheidungsregister,
und überholter Inhalt wird ersetzt, nicht archiviert.

`PROJECT.md` ist die Grundlage des Wissensraums: Die übrigen reservierten Dateien führen aus, was sie will.
Widerspricht eine von ihnen oder ein Task der `PROJECT.md`, gilt `PROJECT.md`, bis der Nutzer sie ändert oder
einer Änderung zustimmt.

`PROJECT.md` beschreibt das Projekt als Ganzes, und der Sessionstart lädt sie in jede Session. Prüfe jeden
Grundsatz mit der Frage: Gilt er auch für eine Funktion, die es noch nicht gibt? Nur dann gehört er hierher.
Verhalten, Bedienung, Voreinstellungen und Abläufe einer Funktion oder eines Bereichs stehen in
`project/project-<bereich>.md`, und `PROJECT.md` nennt diese Datei mit ihrer Lesebedingung.

`PROJECT.md` hält die Absicht fest, nie den Bestand: keine Funktionsliste, keinen Umsetzungsstand und nichts,
was der Code selbst zeigt. Dasselbe gilt für die Dateien in `project/`. Ändere `PROJECT.md` nur, wenn eine
Entscheidung des Nutzers etwas ändert, das zu ihrer Aufgabe gehört. Ein erledigter Task ändert sie nicht.

`PLANNING.md` nimmt nur auf, was einen Task anders zugeschnitten hätte. Jeder Eintrag ist eine Anweisung für
den Zuschnitt im Imperativ, ohne Hergang, Datum oder Anlass. Ein Beispiel steht nur dabei, wenn die Anweisung
ohne es nicht verständlich ist. Die Tatsache hinter einer Anweisung, etwa ein gemeinsam genutzter Baustein
oder eine Prüfvorgabe, steht in der reservierten Datei, zu deren Aufgabe sie gehört, und `PLANNING.md` nennt
nur die Folge für den Zuschnitt.

`ROADMAP.md` nennt nur zwei bis drei Wirkungen, die gerade im Fokus stehen, ohne Rangfolge untereinander,
und die Reihenfolgen, die zwingend sind, je mit Grund. Alles Übrige ist beweglich und ordnet die Priorität im
Planungssystem. Sie ist eine Richtung, keine Abfolge von Etappen.

- Sie nennt weder Tasks noch einen Stand. Wie weit ein Bereich ist, liest du bei Bedarf im Planungssystem
  ab, über das Merkmal, das die Bindung für Bereiche nennt. Die Reihenfolge der Tasks bleibt die des
  Planungssystems.
- Ändere Fokus und feste Reihenfolgen nur auf Entscheidung des Nutzers.
- Eine Wirkung oder Reihenfolge bleibt stehen, bis sie erreicht ist, und wird dann entfernt, nicht als
  erledigt markiert. Bestehen für eine Wirkung im Fokus weder offene Tasks noch ein Epic, schlage dem Nutzer
  vor, sie zu streichen, und streiche erst nach seiner Bestätigung.

Ist `PROJECT.md` in einem eingerichteten Projekt leer oder fehlt sie, entsteht ihr Inhalt im Gespräch, in neuen
wie in bestehenden Projekten nach derselben Regel: Verfahren und Bestätigung stehen unter `PROJECT.md` in
[Reservierte Datei füllen](playbook-reserved-files.md).

## Feste Ordner

Init legt neben den reservierten Dateien `backlog/BACKLOG.md`, die Zone `zone-import/` mit einer `.gitkeep` und,
sofern die Plugin-Konfiguration das Repo-Memory nicht abschaltet (`memory.enable: false`), `memory/MEMORY.md`
an. Jeder andere Ordner entsteht zusammen mit seinem ersten Eintrag. Ohne `.qatlas-brain/` ist das Projekt
bewusst nicht eingerichtet: Lege keine seiner Dateien an, was auch immer die Konfiguration sagt, denn Init ist
der ausdrückliche Schritt des Nutzers. Jeder Ordner enthält genau das Aufgeführte:

| Ordner | Inhalt | `type` |
|---|---|---|
| `backlog/` | `BACKLOG.md` mit der Bindung an das maßgebliche Planungssystem | keiner |
| `memory/` | dauerhafte Hinweise, die sich anderswo nicht ableiten lassen, mit ihrem Index `MEMORY.md` | keiner |
| `knowledge/` | Fachwissen, Synthese und Schnappschüsse externer Quellen | `knowledge`, `fact` |
| `playbooks/` | wiederholbare Abläufe | `playbook` |
| `templates/` | die eigenen Vorlagen des Nutzers. Qatlas legt dort nichts an und aktualisiert nichts | wie das Ziel der Vorlage |
| `project/`, `roadmap/`, `planning/`, `design/`, `architecture/`, `conventions/`, `testing/`, `contributing/`, `deployment/` | Details der gleichnamigen reservierten Datei, die der Einstieg bleibt und jede dieser Dateien mit ihrer Lesebedingung nennt, in `design/` auch abgenommene Entwürfe in ihrem eigenen Format | keiner |
| `zone-import/` | per gitignore ausgeschlossener Puffer für nicht vertrauenswürdiges Rohmaterial | keiner |
| `zone-export/` | per gitignore ausgeschlossener Puffer nur für ausdrücklich verlangte Lieferergebnisse | keiner |

Eine Datei im Ordner einer reservierten Datei entsteht aus zwei Gründen: Die reservierte Datei überschreitet
ihre [Umfangsgrenze](size-limits.md), oder ein Teil ihres Inhalts wird nur für eine engere Arbeit gebraucht
und bekommt deshalb eine eigene Lesebedingung.

Eine Aussage steht entweder in der reservierten Datei oder in einer Datei ihres Ordners, nie in beiden. Zu
einem Gegenstand mit eigener Datei hält die reservierte Datei nur deren Lesebedingung und höchstens die
Entscheidung mit ihrem Grund in einem Satz. Ausführung, Abläufe, Varianten und Reihenfolgen stehen nur in der
Datei des Ordners, und diese wiederholt die Entscheidung nicht.

Lege im Wissensraum nie einen weiteren Ordner oder Unterordner an, außer der Nutzer verlangt es
ausdrücklich. Einzige Ausnahme ist `zone-import/processed/<yyyy-mm>/`. Inhalt, der in keinen Ordner und keine reservierte Datei passt, ist eine
Frage an den Nutzer, kein Grund für einen neuen Ordner.

- Memories führst du, im Projekt wie global, nach „Memory“ in [Projektwissen aktuell halten](playbook-keep-current.md).
- Nur erfolgreich verarbeitete Originale ziehen von `zone-import/` nach `processed/<yyyy-mm>/`. Ein Original
  zu archivieren ist Routine, eine Zone zu leeren ist ein Löschen. Lege nie von dir aus etwas in
  `zone-export/` ab.
- Große oder sich ändernde Binärdateien gehören in einen Dateispeicher oder Git LFS, nicht dauerhaft in eine
  Zone.
- Technische Projektkonfiguration liegt unter `.qatlas/plugins/`, Projektkennung, Arbeitsdateien von
  Agenten und die ausgecheckten Issues des lokalen Backlogs unter `.qatlas/local/`, Laufzeitzustand unter
  `~/.qatlas/projects/`. Nichts davon gehört zum Wissensraum.

## FRAMEWORK.md

Eine `FRAMEWORK.md` gibt es nur außerhalb des Wissensraums, neben der README eines Fachbereichs, meist in
Textrepos wie Obsidian-Vaults, Markdown-Sammlungen oder einem persönlichen OS. Schlage sie dem Nutzer vor und
lege sie erst nach seiner Zustimmung an, sobald der Bereich eigene Arbeitsregeln, Besonderheiten oder
Ausnahmen bestätigt hat. Die README dieses Bereichs nennt die Arbeit, vor der sie gelesen werden muss. Sie
enthält kein allgemeines Fachwissen und wiederholt weder native Projektanweisungen noch einzelne Policies.
Arbeitsregeln für das Projekt als Ganzes gehören in `CONVENTIONS.md`.

## Library des Nutzers

`~/qatlas/` gehört dem Nutzer, ist optional und hält nur Projektübergreifendes. Sie folgt dem Layout des
Wissensraums mit den Aufgaben, die über Projekte hinweg gelten können: `PLANNING.md`, `DESIGN.md`,
`CONVENTIONS.md`, `TESTING.md`, `CONTRIBUTING.md` und `DEPLOYMENT.md` mit ihren gleichnamigen Ordnern sowie
`memory/`, `knowledge/`, `playbooks/`, `templates/` und `skills/`. `PROJECT.md`, `ROADMAP.md` und `ARCHITECTURE.md` gibt es dort nicht.

- Das Plugin committet jede Änderung darin selbst, solange die Library ein eigenes Git-Repo ist und der Nutzer es
  nicht abschaltet. Mit einem Remote gleicht es sie nur ab, wenn der Nutzer das einschaltet. Committe dort nur selbst, wenn ein Grund in die Historie soll.
- Einstieg ist `AGENTS.qatlas.md`. Sie nennt jede vorhandene reservierte Datei der Library mit ihrer
  Lesebedingung.
- Aufgabe, Frontmatter, Dateinamen und Umfangsgrenzen gelten wie im Wissensraum.
- Die gleichnamige Datei eines Projekts hat Vorrang. Was ein Projekt bindet, steht in dessen Wissensraum und
  zieht mit dem Repo.
- `skills/` hält die eigenen Skills des Nutzers, je einen Ordner mit `SKILL.md` nach dem Standard für Skills statt nach
  dem Frontmatter des Wissensraums. Lege sie dort an und nie im Ordner eines Hosts. Das Verfahren ist
  `qatlas-skill`, das der Nutzer startet.
- `memory/` ist das globale Memory. Es gilt in jedem Projekt, und der Sessionstart lädt seinen Index.
- Lege in der Library außer im globalen Memory nur auf Wunsch des Nutzers etwas an. Vorhandene Ordner und
  Namen, die diesem Layout nicht folgen, bleiben, bis der Nutzer `qatlas-core library` aufruft.

## Dateinamen

Eine Datei in einem Ordner des Wissensraums heißt `<präfix>-<slug>.md`. Das Präfix ist der Name ihres
Ordners, etwa `architecture-`, `conventions-`, `knowledge-` oder `memory-`. Nur bei `playbooks/` lautet es
`playbook-`. Reservierte Dateien, `BACKLOG.md` und `MEMORY.md` behalten ihren festen Namen, und die Vorlagen
in `templates/` benennt der Nutzer. Der Slug ist Kebab-Case und je Ordner eindeutig. Ihn umzubenennen ist
eine Umstrukturierung samt allen Verweisen.

Funktionsdateien, technische Formate und rohe Zonenartefakte folgen ihren festen Namen oder eigenen
Formaten. Nenne den Geltungsbereich, wenn ein Funktionsname mehrdeutig ist.
