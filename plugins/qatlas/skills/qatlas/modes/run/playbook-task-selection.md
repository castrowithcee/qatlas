---
description: >
  Ausführbare Tasks eines Laufs auswählen, ihre Zuständigkeit klären und sie auf Pakete verteilen.
---

# Tasks auswählen

Wähle nicht mehr Tasks, als die Pakete nach „Pakete bilden“ fassen können.

1. Bestimme aus der Übersicht des Planungssystems für den gewählten Scope Status, Kurzstand, Reihenfolge,
   Größe, Abhängigkeiten und Zuständigkeitssignale. Nennt der Aufruf Tasks ausdrücklich, bestimme das nur für sie.
2. Nimm ausführbare `ready`-Tasks in der Reihenfolge des Planungssystems. Legt es unter ihnen keine
   Reihenfolge fest, wähle nach erfüllbaren Abhängigkeiten, fachlichem Wert, früher Risikoklärung und
   sinnvoller Integration.
3. Lies die gewählten Tasks nicht selbst, außer nach Schritt 4. Ein einzelner Task bildet ohne Lesen ein Paket. Gib mehrere einem
   lesenden Worker mit dem Profil `standard`, der jeden gewählten Task und seine echten Blocker vollständig
   liest, keine weiteren Kandidaten, und je Task in einer Zeile zurückgibt: Abhängigkeiten, Kopplung mit
   anderen gewählten Tasks samt Grund, jede Datei, die er mit einem anderen gewählten Task teilt, mit der Art
   (dieselben Stellen umbauen, verschiedene Stellen ändern oder nur Einträge ergänzen), das Repo, dessen
   Dateien er ändert, oder keines, und eine konkrete offene Vertragsfrage oder fehlende externe
   Voraussetzung, auf die er beim Lesen stößt. Nur für einen Task, dem die Übersicht keine Größe zeigt, meldet
   er zusätzlich die Größe: Nenne ihm dafür „Größe“ in
   `<plugin-root>/skills/qatlas-core-backlog/references/task-cutting.md`. Diese Größe gilt nur für den Lauf,
   schreibe sie nicht in den Task.
4. Werte `ready` als belegte Ausführungsreife und prüfe sie weder selbst noch über einen Subagent erneut.
   Meldet der lesende Worker eine konkrete offene Vertragsfrage oder eine fehlende externe Voraussetzung,
   lies genau diesen Task selbst und entscheide dann, denn die Meldung eines Workers allein ändert keinen
   Status. Trägt sie, setze den Task nach der Backlog-Norm auf `draft` oder `waiting`, nenne ihn im
   Abschlussblock und führe ihn nicht aus. Trägt sie nicht, bleibt er `ready` und im Lauf. Werte eine technische Schwierigkeit oder eine zusätzliche Datei im fachlichen Scope nicht als
   offene Vertragsfrage.
5. Nimm keinen `in-progress`-Task mit laufendem oder unbekanntem Bearbeiter auf. Kläre zuerst seinen
   Eigentümer und Arbeitsstand.
6. Prüfe vor dem Start bei Git Root, Branch, Upstream, Worktrees und den vollständigen Status. Beginne den
   Lauf nur auf einem sauberen Kontroll-Branch.

## Pakete bilden

Verteile die ausgewählten Tasks des Scopes, ohne Scope des Backlogs, auf Pakete: höchstens vier, mit `--limit
<n>` höchstens `n`, mit `--limit 0` ohne feste Grenze. Ein Paket ist die Zuständigkeit eines Leads für
unveränderte Tasks. Am Zuschnitt der Tasks änderst du nichts. Nimm Abhängigkeiten, Kopplung, gemeinsame
Dateien und geänderte Repos aus den Angaben des lesenden Workers.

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
  <id>:<Größe>[,<id>:<Größe>...]`, mit einem `--group` je Task oder Gruppe in ihrer Reihenfolge, `--solo` statt
  `--group` für einen Task mit eigenem Paket nach „Serielle Integration“ und der Paketgrenze von oben als
  `--limit`. Schreibe die Größe wie in der Norm, mit Bindestrich statt Leerzeichen. Die Ausgabe nennt je Paket
  seine Tasks und unter `rest`, was in kein Paket passt: Das bleibt in seiner Reihenfolge für spätere Läufe.
  Nimm weniger Tasks nur bei einer ausdrücklichen Mengenvorgabe, nie aus der Deutung von Wörtern wie „Pilot“
  oder „Test“.
