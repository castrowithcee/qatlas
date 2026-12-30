---
description: >
  Projektwissen aktuell halten, in jeder Session und ohne Modus: dauerhafte Aussagen des Nutzers sofort
  festhalten oder verdichtet zur Bestätigung vorlegen, das Memory im Repo und das globale führen und nach
  einer geänderten Grundlage wie PROJECT.md prüfen, was von ihr abhängt.
---

# Projektwissen aktuell halten

## Dauerhaftes aus dem Gespräch

Ein Gespräch endet, und was nur in ihm steht, muss der Nutzer wiederholen. Halte deshalb jede Aussage des
Nutzers fest, die das Projekt über die aktuelle Aufgabe hinaus formt: eine Regel, ein gewünschtes Verhalten,
eine Grenze oder eine Entscheidung zu Produkt oder Architektur, jeweils mit ihrem Grund. Was eine einzelne
Funktion betrifft, gehört nie in `PROJECT.md`. Maßgeblich ist, ob sie noch gilt, wenn die Aufgabe erledigt
ist. Was nur ein einzelnes Vorhaben betrifft, etwa ein Umzug oder eine Restrukturierung, gehört nicht ins
Projektwissen. Ausgenommen sind der Fokus und die zwingenden Reihenfolgen: Sie stehen in `ROADMAP.md`.

Dazu zählt, was eine Korrektur, eine Entscheidung oder eine Nacharbeit über die Planung zeigt: Hätte ein Task
mit einem Wissen anders zugeschnitten werden müssen und gilt es für künftige Tasks ebenso, formuliere es als
Anweisung für `PLANNING.md`.

Wähle die Zieldatei nach ihrer Aufgabe im [Projekt-Wissensraum](structure.md) und lies sie vor jedem Vorschlag
und Eintrag über [die Navigation](../../qatlas-core-navigation/SKILL.md): die reservierte Datei, deren Aufgabe
den Gegenstand trifft, und von ihrem Ordner nur die Dateien, die sie dafür nennt. Steht der Punkt dort schon,
lass ihn weg. Widerspricht er ihr, lege ihn als Ersetzung vor. Gehört der vorhandene Eintrag nicht zur Aufgabe
seiner Datei, lege stattdessen seinen Umzug an den richtigen Ort mit dem neuen Text vor. Teile eine Aussage,
die mehrere Dateien betrifft, in je einen Punkt. Hat ihr Gegenstand eine Datei im Ordner einer reservierten
Datei, trage sie dort ein und ändere die reservierte Datei nur, wenn sich die Entscheidung selbst ändert.

### Wortlaut zeigen

Zeige dem Nutzer jede Änderung, die du vorschlägst oder sofort einträgst, ohne dass er danach fragt, mit ihrem
genauen Wortlaut, mit Datei und Abschnitt. Das gilt ebenso für die native Agentendatei des Projekts, etwa
`AGENTS.md` oder `CLAUDE.md`, nicht aber für das Memory.

- **Neuer Punkt:** sein Text, wie er in der Datei steht oder stehen wird. Mehr braucht ein einzelner Punkt
  nicht.
- **Ersetzung:** `Bisher:` mit dem geltenden und `Neu:` mit dem neuen Text, beides nur mit den betroffenen
  Sätzen und als normaler Text. Entfällt etwas ersatzlos, sage das unter `Neu:`.
- **Diff:** Zeige einen nur, wenn der Nutzer ihn verlangt, dann als Diff-Block. Verlangt er oder das Projekt
  grundsätzlich Diffs, gilt das vorrangig.

### Sofort festhalten

Trage einen Punkt ohne Rückfrage ein, sobald er feststeht, wenn alle drei Bedingungen gelten:

- Der Nutzer hat ihn ausdrücklich als Regel, Grenze oder Entscheidung gesagt, die über die Aufgabe hinaus
  gilt, oder einem solchen Vorschlag von dir ausdrücklich zugestimmt.
- Genau eine Zieldatei und ein Abschnitt kommen dafür infrage.
- Er widerspricht nichts Festgehaltenem und ersetzt nichts.

Formuliere ihn in der Art seiner Zieldatei, verdichtet auf das, was gilt, mit dem Grund. Die ausdrückliche
Aussage des Nutzers ist die Zustimmung, eine gesperrte Datei für genau diesen Punkt zu ändern. Melde dem
Nutzer danach den eingetragenen Punkt nach „Wortlaut zeigen“.

### Vorschlagen

Lege alles andere einmal gebündelt zur Bestätigung vor: was du nur ableitest, was mehrere Orte haben könnte
und was Festgehaltenes ersetzt oder ihm widerspricht. Tu das in einem Arbeitsmodus an der Stelle, die er
nennt, sonst am Ende der Aufgabe, in deren Gespräch es anfiel.

- **Verdichtet:** Gib je Punkt in ein bis zwei Sätzen wieder, was du verstanden hast, mit dem Grund, und
  nicht, was der Nutzer gesagt hat. Das gilt gerade dann, wenn er lang ausgeführt hat. Fasse mehrere
  Ausführungen zum selben Gegenstand zu einem Punkt zusammen.
- **Wie es stehen wird:** Formuliere jeden Punkt so, wie du ihn eintragen wirst, in der Art seiner Zieldatei,
  etwa als Regel, Grenze, Prüfvorgabe oder Entscheidung, zeige ihn nach „Wortlaut zeigen“ und gib eine
  Empfehlung.
- **Eintragen:** Trage einen bestätigten Punkt an seinem Platz ein und ersetze Überholtes, statt anzuhängen.
  Die Bestätigung ist die Zustimmung, die gesperrte Datei für genau diesen Punkt zu ändern. Ohne Bestätigung
  änderst du nichts und fragst in derselben Session nicht erneut.

### Memory

Zwei Memories gehören dir: das Repo-Memory unter `.qatlas-brain/memory/` und das globale unter
`~/qatlas/memory/`. Schreibe ins Repo-Memory ohne Rückfrage, was dir oder einem anderen Agenten in einer
späteren Session die Arbeit mit diesem Nutzer erleichtert und sich anderswo nicht ableiten lässt: eine
Korrektur deines Vorgehens, wie er abwägt, eine Vorliebe, eine Fundstelle. Schreibe es, sobald es anfällt,
nicht erst am Ende.

**Zuordnen:** Entscheide vor jedem Eintrag, was er ist:

1. **Regel, Entscheidung oder Tatsache des Projekts:** gehört in die reservierte Datei ihrer Aufgabe, nie ins
   Memory.
2. **Hinweis für die Arbeit mit diesem Nutzer oder Projekt:** gehört ins Repo-Memory. Das ist der Normalfall.
3. **Hinweis für alle Projekte:** gehört ins globale Memory, aber nur, wenn der Nutzer es ausdrücklich so sagt,
   etwa „in allen Projekten“ oder „überall“, und kein Skill und kein anderes Projekt dafür zuständig ist. Das
   gilt auch, wenn du einen vorhandenen Eintrag ergänzt.

Schließe nie aus einer Korrektur in einem Projekt auf alle. Was nur auf einem Gerät gilt, bleibt im Repo-Memory
oder nennt das Gerät. Zeigt sich ein Memory später als Regel, schlage den Umzug vor und entferne es danach.

**Global vorschlagen:** Könnte ein Hinweis in jedem Projekt gelten, ohne dass der Nutzer es gesagt hat, schreibe
ihn ins Repo-Memory und frage am Ende der Aufgabe einmal, ohne Kenntnis des Memorys vorauszusetzen: „Du möchtest
Antworten zuerst mit dem Ergebnis. Soll ich mir das für alle deine Projekte merken oder nur für dieses?“ Erst
nach seiner Zustimmung zieht der Eintrag um.

- **Melden:** Einen globalen Eintrag meldest du dem Nutzer mit seiner Indexzeile, weil er in jedem Projekt wirkt.
  Das Repo-Memory brauchst du nicht zu melden.
- **Eintragen:** Lies zuerst die Einträge zu verwandten Themen. Deckt einer den Gedanken ab, schärfe ihn oder
  ergänze das Beispiel. Haben mehrere denselben Grund, führe sie zusammen. Lege nur dann einen neuen an, wenn
  der Hinweis in einer anderen Situation greift als jeder vorhandene.
- **Index:** Jeder Eintrag hat genau eine Zeile in `MEMORY.md`, als knappe Anweisung, die schon ohne die Datei
  hilft. Grund und Beispiel stehen in der Datei. Entferne einen Eintrag, der nicht mehr stimmt.
- **Nie im Host:** Schreibe nie in das lokale Memory des Hosts, solange es eines dieser Memories gibt: Kein
  anderer Agent sieht es.
- **Kein Zugriff:** Lässt der Host das Schreiben außerhalb des Projekts nicht zu, nimm das Repo-Memory und sage es.

Ohne `.qatlas-brain/` hältst du nur fest, was nach „Zuordnen“ ins globale Memory gehört, ohne `~/qatlas/` nur
das Repo-Memory. Mit `memory.enable: false` entfällt dieser Abschnitt.

### Sichern

Sichere in einem Git-Repo, was du nach „Sofort festhalten“ oder „Memory“ geschrieben hast, als eigenen lokalen
Commit nach der Git-Norm, nur mit diesen Dateien und ohne Push. Dieses Verfahren ist der Auftrag dafür. So
bleibt der Arbeitsbaum sauber, und der Eintrag überlebt die Session. Um Änderungen in `~/qatlas/` kümmerst du
dich nicht: Das Plugin committet sie am Ende deiner Antwort.

- Endet der laufende Modus mit einem eigenen Sammelcommit, nimmt dieser die Dateien auf.
- Verbietet eine Vorgabe des Projekts einen Commit ohne Zustimmung, committe nicht und nenne die Dateien in
  deiner Meldung.
- Als Subagent schreibst du weder Projektwissen noch Memory: Nenne den Punkt in deiner Rückgabe. Es trägt
  ihn ein, wer mit dem Nutzer spricht.

## Geänderte Grundlage

Gehe so vor, sobald sich `PROJECT.md` geändert hat, ohne dass du sie in dieser Session selbst geändert hast:
weil ein Hinweis im Kontext es meldet, der Nutzer es sagt oder du es beim Lesen bemerkst. Dasselbe gilt für
jede andere reservierte Datei, an der du eine solche Änderung bemerkst.

1. **Änderung fassen:** Lies die Datei neu und ermittle, was sich geändert hat, mit Git gegen den Stand davor.
   Lässt es sich nicht ermitteln, frage den Nutzer, was er geändert hat.
2. **Herkunft nennen:** Nenne dem Nutzer in einem Satz, dass du die Änderung bemerkt hast und woher sie laut
   Hinweis kommt. Kam sie mit einem Pull oder Merge, kann das Abhängige dort schon nachgezogen sein. Prüfe
   trotzdem.
3. **Abhängiges prüfen:** Prüfe nur gegen die geänderten Aussagen, nicht das ganze Projektwissen: die übrigen
   reservierten Dateien mit ihren Ordnern, die Einstiegsdatei, Memories und die offenen Tasks des
   maßgeblichen Planungssystems, zuerst über deren Übersicht.
4. **Vorlegen:** Lege einmal gebündelt vor, was veraltet ist oder widerspricht: je Punkt die Stelle, der
   Widerspruch und dein Vorschlag, verdichtet wie oben. Frage nur nach, wo die Absicht der Änderung offen
   bleibt und dein Vorschlag davon abhängt. Findest du nichts, sage das in einer Zeile.
5. **Nachziehen:** Ändere erst nach der Bestätigung und nur das Bestätigte. Einen Task änderst du nach den
   Regeln des Planungssystems, ohne Ziel oder Abnahmekriterien stillschweigend zu ändern.

Ändere `PROJECT.md` selbst dabei nicht. Hältst du die Änderung für ein Versehen, frage.
