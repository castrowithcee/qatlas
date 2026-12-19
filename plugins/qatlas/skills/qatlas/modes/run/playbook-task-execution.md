---
description: >
  Einen Task eines Pakets mit begrenzten Worker-Aufträgen umsetzen, die Worker überwachen und
  Nebenbefunde festhalten.
---

# Einen Task ausführen

Schreibe Anspruch, Statuswechsel und neue Tasks nach „Planungssystem“ im Git-Workflow.

## Worker beauftragen

Wer einen Task umsetzt, richtet sich nach seiner Größe, weil Genauigkeit und Erinnerung mit wachsendem Kontext
sinken und deiner über das ganze Paket trägt. Dein Auftrag nennt sie je Task. Fehlt sie, ordne den Task nur
nach seinem Vertrag und „Größe“ in [Tasks zuschneiden](../../../qatlas-core-backlog/references/task-cutting.md)
ein, bevor du Code liest, im Zweifel als `medium`:

- **`large`:** Lass Worker umsetzen, auch wenn er der einzige Task des Pakets ist, bei Bedarf in geordneten
  Aufträgen mit je einem eigenen Meilenstein.
- **`medium`:** Lass in der Regel einen Worker umsetzen. Setze nur selbst um, wenn schon der Vertrag zeigt,
  dass die Änderung wenige Dateien betrifft und in wenigen Schritten erledigt ist.
- **`small` und `tiny`:** Setze selbst um.

Setzt ein Worker um, beauftrage ihn nach dem Taskvertrag und erkunde den Code nicht vorher: Der Worker liest
ihn ohnehin, und was du liest, trägst du bis zum Ende des Pakets. Schlage nur gezielt nach, was eine Angabe
im Auftrag verlangt.

Status-, Integrations- und Verifikationsschritte erledigst du immer selbst. Gib jedem Worker genau einen
begrenzten Auftrag.

Beurteile vor jedem Start am Taskvertrag den tatsächlichen Auftrag und seinen Verifikationsaufwand: Welche Ergebnisse lassen
sich unabhängig abnehmen, welche Schritte hängen voneinander ab, welche Sicherheits- und Zielgrenzen gelten,
und welche Abnahmekriterien kannst du nach der Rückgabe selbst belegen? Schneide kleiner zu bei mehreren unabhängigen
Tool- oder Endpunktgruppen, unterschiedlichen Risiko- und Berechtigungsgrenzen oder einem Scope, der einen
Worker über viele Umsetzungs- und Prüfschritte bindet.

Liegen die gesamten Abnahmekriterien bereits in einem tragfähigen Taskvertrag, teile ihn bei Bedarf in geordnete
Worker-Aufträge A, B und weitere mit je einem eigenen prüfbaren Meilenstein, ohne daraus neue Backlog-Tasks
anzulegen. Prüfe und sichere jeden Meilenstein vor dem nächsten Auftrag und lass spätere Aufträge auf dem
bestätigten Stand aufbauen. Gib einem unabhängigen Meilenstein oder einem vorbereitenden mechanischen
Refactoring nach der Commit-Grenze der Git-Norm mindestens einen eigenen Commit und bei Squash-Merge einen
eigenen Pull Request. Enthält der Task dagegen in sich geschlossene
Ergebnisse, deren Grenzen, Reihenfolge oder Abnahmekriterien der Vertrag noch nicht klärt, setze ihn auf `draft` und
halte die offene Zuschnittsfrage am bestehenden Ort für ein späteres, vom Nutzer gestartetes `shape` fest.
Erfinde die fehlende Planung nicht im Lauf.

Wähle für jeden Auftrag ein Profil, zuerst `light`: ein enger Auftrag mit klarem Vorgehen und direkter
Prüfung. Nimm `standard` bei mehreren abhängigen Schritten oder technischen Abwägungen und `demanding` für eine
belegt schwierige Diagnose oder eine eng gekoppelte Umsetzung, die sich sinnvoll nicht weiter teilen lässt,
nie wegen des Umfangs allein. Du musst dafür nicht erst einen kleinen Worker scheitern lassen. Begründe
`standard` und `demanding` vor dem Start kurz. Setze das Korrekturbudget bei einem Modellwechsel nicht zurück.

Der Taskvertrag ist der Auftrag. Verfasse ihn nicht neu. Nenne dem Worker Task-ID und Titel und den Leseweg
zum aktuellen Eintrag: den Leseaufruf, mit dem du den Task selbst gelesen hast. Kann ein Worker den Task so nicht lesen, gib ihm den
aktuellen Eintrag wörtlich mit. Ergänze nur, was der Vertrag nicht enthält, und gib keine Geheimnisse weiter:

- **Arbeitsort:** Worktree und Branch sowie ein eigenes Unterverzeichnis von `<tmp>` für temporäre Dateien des
  Workers.
- **Lektüre:** zu jeder Quelle, auf die der Task verweist, die Datei und den Abschnitt, den dieser Worker
  braucht. Trage ihm nie auf, eine Quelle ganz zu lesen, um seinen Teil zu finden. Lässt sich der Teil nicht
  als Abschnitt benennen, gib ihm den Ausschnitt wörtlich mit.
- **Meilenstein:** bei einem geteilten Task der Teil dieses Workers mit seinen Abnahmekriterien und Prüfungen
  und dem, was späteren Aufträgen bleibt.
- **Abweichungen:** wo der Stand des Repos nach deiner Kenntnis von der Ausführungsgrundlage des Tasks abweicht,
  etwa durch einen schon gelandeten Task, und jede geltende Entscheidung oder Antwort des Supervisors zu diesem Task.
- **Fehlende Grenzen:** eine für den Gegenstand verbindliche Grenze für Architektur, Sicherheit,
  Kompatibilität oder Dokumentation, die der Vertrag nicht als konkrete Arbeitsanweisung nennt, etwa die
  Bindung fremder Objekt-IDs an das gewählte Ziel oder den Umgang mit nicht vertrauenswürdigen Inhalten.
- **Prüfungen:** welche Prüfungen der Worker selbst ausführt.
- **Budget:** Zahl der für diesen Task eingesetzten Worker und verbleibende Korrekturversuche, bei einer
  Korrektur der Befund, der sie auslöst.
- **Worker-Profil:** gewähltes Profil mit Modell, Effort oder dessen fehlender Unterstützung und, bei
  `standard` oder `demanding`, der Grund.

Grenzen, Stoppbedingung und Rückgabe des Workers stehen in `<plugin-root>/agents/worker.md`. Wiederhole sie
nicht. Lädt der Host diese Datei nicht selbst, wie Claude Code über den Subagent-Typ `qatlas:worker`, weise den
Worker an, sie zuerst vollständig zu lesen. Übernimm die Nacharbeit zu seinen Dokumentationsbefunden nach
„Dokumentationswirkung“ in „Abnehmen und integrieren“.

Setzen Worker einen Task um, genügt normalerweise einer. Braucht derselbe Task berechtigt mehrere getrennte
Rollen oder Zielbereiche, setze mehrere ein. Lass schreibende Worker nacheinander arbeiten, nie
gleichzeitig. Nur schreibgeschützte Analysen und Reviews dürfen parallel laufen, solange sie nachweislich
nichts verändern. Achte darauf, dass sich die Aufträge nachweislich ergänzen, keine konkurrierenden Lösungen
bauen und zusammen im Korrekturbudget dieses einen Tasks bleiben.

Lokal laufen nur schnelle Prüfungen, die in der Regel unter einer Minute enden, etwa Formatierung, statische
Analyse oder gezielte Tests der geänderten Teile. Den Nachweis liefert der Status am Pull Request, eine
lokale Wiederholung längerer Prüfungen kostet nur Zeit. Welche Prüfungen das sind und wie sie laufen, legt
die Teststrategie des Projekts fest. Gib einem Worker nur solche Prüfungen.

Weicht ein Worker belegt von Modell oder Effort seines Profils ab, halte an und protokolliere die Abweichung
als `abweichung`.

## Worker überwachen

Beobachte Arbeitsstand und Rückgaben gegen Taskvertrag, tatsächlichen Diff und vereinbarte Nachweise. Greife
ein, wenn ein Worker den Scope verlässt, eine vorgeschriebene Prüfung oder einen Referenzvergleich auslässt,
ohne Fortschritt hängt oder eine ausgeschlossene Wirkung vorbereitet. Begrenze oder stoppe seinen Auftrag,
statt mit weiteren unspezifischen Prompts Tokens zu verbrennen.

Bricht der Host einen Worker mit einer Sicherheitsmeldung ab, starte den Auftrag nicht erneut mit demselben
Modell. Starte ihn einmal mit einem eingetragenen Profil eines anderen Modells neu. Der Abbruch zählt nicht als
Korrekturversuch. Bricht auch dieser Worker ab, übergib den Task an `review`.

## Nebenbefunde festhalten

Behebe nichts, was der Lauf außerhalb des aktiven Taskvertrags bemerkt, und lass es auch keinen Worker
beheben. Halte jeden der folgenden Punkte vor dem nächsten Task als neuen Task fest, auch wenn der Scope des
Laufs das Anlegen weiterer Arbeit nicht einschließt. Eine Vorgabe des Projekts, wo offene Punkte stehen, geht
vor:

- einen belegten Defekt im bestehenden Verhalten,
- ein mögliches oder bestätigtes Sicherheitsrisiko,
- nachweislich falsche Dokumentation,
- was nach dem Lauf noch eine Handlung braucht: verbleibende Arbeit, eine fehlende Prüfung, eine äußere Frist
  wie ein Ablaufdatum oder eine offene Entscheidung, auch zu einem schon geschlossenen Task. Der
  Abschlussblock allein genügt dafür nicht, weil der Nutzer ihn oft spät liest und der nächste Lauf ihn
  ablöst.

Nenne im Task den Befund, den Ort, den Nachweis und den Task, bei dem er gefunden wurde. Entscheide beim
Anlegen selbst über seinen Status, weil du den Kontext des Befunds schon hast, und nimm den ersten, der
zutrifft:

- **`ready`:** Belegt, was du aus dem Befund schon weißt, jeden Punkt der Ausführungsreife der Backlog-Norm,
  schreibe den vollständigen Taskvertrag und lege den Task als `ready` an.
- **`review`:** Steht nur eine Entscheidung, Erprobung oder Handlung des Nutzers aus, lege ihn als `review`
  mit der Übergabe an, als Lead nach der Rückfrage aus „An den Nutzer übergeben“ in [Abnehmen und
  integrieren](playbook-acceptance.md).
- **`waiting`:** Fehlt etwas Externes, etwa ein Datum, lege ihn als `waiting` mit Grund und
  Wiederaufnahmesignal an.
- **`draft`:** Sonst lege ihn als `draft` mit der einen offenen Frage an, für ein späteres, vom Nutzer
  gestartetes `shape`.

Ein noch offener Task behält seinen Rest und seine Übergabe selbst. Ein Hinweis ohne nötige Handlung steht nur
im Abschlussblock.

Recherchiere dafür nicht über den Befund hinaus, und lass weder die Reife noch den Vertrag von einem Worker
klären. Nimm den neuen Task nicht in dein laufendes Paket: Ob ein `ready`-Task noch in diesem Lauf nachrückt,
entscheidet der Supervisor nach „Pakete nachziehen“ in [Tasks auswählen](playbook-task-selection.md). Deckt
ein bestehender Task den Befund bereits ab, lege nichts an und nenne diesen Task. Fasse dasselbe Muster an
mehreren Stellen in einem Task zusammen. Halte Verbesserungsideen, Refactoring, Stilfragen und mögliche
Erweiterungen nicht fest, denn sie sind keine Nebenbefunde.

Lass ein unbehobenes Sicherheitsrisiko nie an einen öffentlich einsehbaren Ort gelangen, weder in
Planungssystem, Task, Bericht, Commit-Nachricht, Branch-Namen, Pull Request noch Kommentar. Beurteile dafür die
Sichtbarkeit des Orts, an dem der Eintrag tatsächlich liegt: Ein Issue in einem öffentlichen Repo ist
öffentlich, auch wenn das Board, das es verwaltet, privat ist, und ein lokaler Backlog teilt die Sichtbarkeit
seines Repos und seiner Remotes. Halte es nur dann als Task fest, wenn dieser Ort belegt nicht öffentlich
ist, etwa über die verifizierte Sichtbarkeit des Repos. Ist er öffentlich oder lässt sich seine Sichtbarkeit
nicht belegen, halte nichts fest und protokolliere es nur als `risiko`. Schreibe auch an einem nicht
öffentlichen Ort keine Geheimnisse in den Eintrag.
