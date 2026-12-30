---
description: >
  Ausführbare Tasks eines Laufs auswählen, ihre Zuständigkeit klären, sie auf Pakete verteilen und bis zur
  Paketgrenze nachziehen.
---

# Tasks auswählen

Wähle nicht mehr Tasks, als die Pakete nach „Pakete bilden“ fassen können.

1. Bestimme aus der Übersicht des Planungssystems für den gewählten Scope Status, Kurzstand, Reihenfolge,
   Größe, Abhängigkeiten, Kopplung und Zuständigkeitssignale. Nennt der Aufruf Tasks ausdrücklich, bestimme das nur für sie.
2. Nimm ausführbare `ready`-Tasks in der Reihenfolge des Planungssystems. Ausführbar ist ein `ready`-Task,
   dessen Blocker erledigt sind oder mit ihm ausgewählt werden. Ist ein Blocker außerhalb der Auswahl offen,
   nimm den Task nicht. Legt das Planungssystem unter ihnen keine Reihenfolge fest, wähle nach erfüllbaren
   Abhängigkeiten, fachlichem Wert, früher Risikoklärung und sinnvoller Integration.
3. Lies die gewählten Tasks nicht selbst, außer nach Schritt 4. Ein einzelner Task bildet ohne Lesen ein
   Paket. Zeigt die Übersicht für mehrere Größe, Abhängigkeiten und Kopplung, weil die Bindung Merkmale dafür
   nennt, paketiere sie ohne Lesen. Fehlt eine dieser Angaben, lass nur lesen, was diese Runde starten kann,
   weil Tasks späterer Runden bis dahin veralten können: Rufe `<run> pack --limit 1 --group
   <id>:<Größe>,...` mit den gewählten Tasks in ihrer Reihenfolge als einer Gruppe auf, mit der Größe aus der
   Übersicht und `medium` für einen Task ohne sichtbare Größe. Kandidaten sind die Tasks der ersten
   `sections` der Ausgabe, so viele wie Pakete dieser Runde nach „Pakete bilden“ plus einer, ohne `sections`
   alle, und ohne Tasks, deren Angaben du aus einer früheren Runde schon hast. Gib sie einem lesenden Worker mit dem Profil `standard`, der jeden dieser Tasks und seine echten Blocker vollständig
   liest, keine weiteren Kandidaten, und je Task in einer Zeile zurückgibt: Abhängigkeiten, Kopplung mit
   anderen gewählten Tasks samt Grund, jede Datei, die er mit einem anderen gewählten Task teilt, mit der Art
   (dieselben Stellen umbauen, verschiedene Stellen ändern oder nur Einträge ergänzen), das Repo, dessen
   Dateien er ändert, oder keines, und eine konkrete offene Vertragsfrage oder fehlende externe
   Voraussetzung, auf die er beim Lesen stößt. Nur für einen Task, dem die Übersicht keine Größe zeigt, meldet
   er zusätzlich die Größe: Nenne ihm dafür „Größe“ in
   `<plugin-root>/skills/qatlas-core-backlog/references/task-cutting.md`. Diese Größe gilt nur für den Lauf:
   Schreibe sie nicht in den Task, sondern in den Auftrag des Leads. Sagt die Bindung an ein anderes System als
   den lokalen Backlog nichts zur Größe, auch nicht „keine“, halte dafür nicht an und protokolliere einmal je
   Lauf `<run> log --type risiko --text "Bindung ohne Size: Jeder Lauf schätzt die Größen neu. Behebung: eine
   Zeile in .qatlas-brain/backlog/BACKLOG.md: <Zeile>"`, mit der Zeile nach
   `<plugin-root>/skills/qatlas-core-backlog/assets/external-binding.md`.
4. Werte `ready` als belegte Ausführungsreife und prüfe sie weder selbst noch über einen Subagent erneut.
   Meldet der lesende Worker eine konkrete offene Vertragsfrage oder eine fehlende externe Voraussetzung,
   lies genau diesen Task selbst und entscheide dann, denn die Meldung eines Workers allein ändert keinen
   Status. Trägt sie, setze den Task nach der Backlog-Norm auf `draft` oder `waiting`, nenne ihn im
   Abschlussblock und führe ihn nicht aus. Trägt sie nicht, bleibt er `ready` und im Lauf. Werte eine technische Schwierigkeit oder eine zusätzliche Datei im fachlichen Scope nicht als
   offene Vertragsfrage.
5. Nimm keinen `in-progress`-Task mit laufendem oder unbekanntem Bearbeiter auf. Kläre zuerst seinen
   Eigentümer und Arbeitsstand.
6. Prüfe vor dem Start bei Git Root, Branch, Upstream, Worktrees und den vollständigen Status. Beginne den
   Lauf nur auf einem Kontroll-Branch ohne nicht committete Änderungen. Trägt er lokale Commits, die
   `origin/<control-branch>` nicht enthält, etwa den Sammelcommit von `shape`, frage in der gebündelten
   Rückfrage aus „Ohne Nutzer“ in Run, ob du sie vor dem Start pushen sollst, weil die Leads nur
   `origin/<control-branch>` sehen.

## Pakete bilden

Verteile die ausgewählten Tasks des Scopes, ohne Scope des Backlogs, auf Pakete. Die Paketgrenze zählt alle
Pakete des Laufs: ohne Angabe vier, mit `--limit <n>` genau `n`, mit `--limit 0` keine. Verteile nur Tasks,
deren Angaben nach Schritt 3 vorliegen. Die übrigen bleiben für eine spätere Runde. Bilde in einer Runde
höchstens so viele Pakete, wie sofort starten können: `maxConcurrentPackages` aus `<run> report --brief`, in
jeder Runde neu gelesen, abzüglich `running`, und nie mehr, als die Paketgrenze abzüglich der schon gebildeten
Pakete erlaubt. Ein Paket ist die Zuständigkeit eines Leads für unveränderte Tasks. Am Zuschnitt der Tasks
änderst du nichts. Nimm Abhängigkeiten, Kopplung, gemeinsame Dateien und geänderte Repos aus der Übersicht,
sonst aus den Angaben des lesenden Workers.

- **Kopplung:** Halte Abhängigkeiten und echte Kopplung über gemeinsame Invarianten, Migrationen oder
  Laufzeitressourcen innerhalb eines Pakets. Lässt sich Kopplung nicht ausschließen, lege die Tasks in dasselbe
  Paket.
- **Gemeinsame Dateien:** Lege Tasks, die dieselbe Datei an denselben Stellen umbauen, in ein Paket, weil jede
  Integration dort für die anderen Pakete als Konflikt zurückkommt. Ändern Tasks verschiedene Stellen einer
  Datei, ergänzen sie nur Einträge, etwa in einem Register, oder ist die Datei generiert, hält sie das nicht in
  einem Paket. Konflikte aus ergänzten Einträgen und generierten Dateien löst der Lead, der später landet.
- **Serielle Integration:** Gib einem übergreifenden Task, der viele Bereiche berührt, etwa einer Import- oder
  Pfadumstellung, ein eigenes Paket und starte es zuerst.
- **Größe:** Tasks, die nach den Regeln oben in ein Paket gehören, etwa eine Abhängigkeitskette, bilden eine
  Gruppe, die zusammenbleibt. Lass das Steuerskript nach Größe verteilen: `<run> pack --limit <n> --group
  <id>:<Größe>[,<id>:<Größe>...]`, mit einem `--group` je Task oder Gruppe in ihrer Reihenfolge, `--solo`
  statt `--group` für einen Task mit eigenem Paket nach „Serielle Integration“ und der Zahl der Pakete dieser
  Runde von oben als `--limit`. Das Skript legt unabhängige Gruppen mit einem Task der Größe `large` in
  getrennte Pakete, solange eines frei ist, und füllt mit kleineren auf. Schreibe die Größe wie in der Norm. Die Ausgabe nennt je Paket seine Tasks und unter `rest`, was in kein
  Paket passt: Das bleibt `ready` für das Nachziehen oder spätere Läufe. Nennt sie für ein Paket `sections`,
  ist seine Gruppe zu groß für einen Lead: Plane das Paket mit allen Tasks, und jeder Abschnitt bekommt einen
  eigenen Lead. Ergänze im Auftrag seines ersten Leads „Bearbeite nur die Tasks <id,id,...> und gib die
  übrigen mit `--rest` zurück.“ mit den Tasks des ersten Abschnitts. Führst du das Paket selbst, gilt derselbe
  Hinweis für dich, und den Rest übernimmt ein Lead als Nachfolger. Nimm weniger Tasks nur bei einer
  ausdrücklichen Mengenvorgabe.

## Pakete nachziehen

Wie viele Pakete entstehen, bestimmt `pack`: Unabhängige Tasks ohne die Größe `large` füllen zuerst Pakete mit
Platz auf, weil jeder weitere Lead seinen Startkontext kostet. Die Paketgrenze ist nur die Obergrenze, die
neue Tasks nach dem letzten Absatz überschreiten dürfen. Endet ein Paket, ohne dass ein Nachfolger übernimmt,
wähle nach den Schritten oben erneut aus, solange die Paketgrenze nicht erreicht ist: aus Tasks, die
inzwischen ausführbar sind, etwa weil ihr Blocker gelandet ist, übrigen Tasks des Scopes und `ready`
angelegten neuen Tasks dieses Laufs. Nimm keinen Task, der schon in einem Paket dieses Laufs steht, lass nach
Schritt 3 nur Tasks lesen, deren Angaben dir noch fehlen, und bilde Pakete nach „Pakete bilden“. Führst du
selbst ein Paket, starte für jedes neue einen Lead und führe dein eigenes zu Ende.

Nennt der Aufruf kein `--limit`, starte bei erreichter Paketgrenze trotzdem noch `ready` angelegte neue Tasks
dieses Laufs, damit sie nicht auf den nächsten warten: Wähle sie ebenso aus, sobald ein Paket endet, und bilde
aus ihnen Pakete, ohne sie gegen die Paketgrenze zu zählen. Nenne jedes davon `neu-<n>`, damit es auch nach
einer Verdichtung erkennbar ist. Was in einem solchen Paket neu entsteht, bleibt für den nächsten Lauf, sonst
endet der laufende nicht sicher. Andere Tasks starten über der Grenze nie, und ein genanntes `--limit <n>` gilt
auch für neue Tasks.
