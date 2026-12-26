---
description: >
  Einstieg in einer neuen Session: knüpft an die letzte Session des Projekts an, ohne sie zu laden, nach einem
  Lauf mit dessen Abschluss, sonst mit dem Stand des Gesprächs, und nennt den nächsten Schritt. Mit backlog oder
  einem Task schließt er Übergaben ab.
---

# An die letzte Session anknüpfen

Bringe den Nutzer in einer neuen Session dorthin zurück, wo die letzte aufgehört hat: was offen ist, was er klären
oder tun muss und wie es am besten weitergeht. Er hat die alte Session verlassen, weil es teuer wäre, sie erneut
zu laden. Halte deshalb klein, was du daraus liest.

## Aufruf

- **Ohne Scope:** die letzte Session, wie in dieser Datei beschrieben.
- **`review backlog [Scope]`** und **`review <eindeutiger Task>`:** Schließe Übergaben nach [Übergaben
  abschließen](option-backlog.md) ab. Die Abschnitte nach „Aufruf“ gelten dann nicht. Nach `review` ist das Wort
  `backlog` ein reservierter Scope. Nennt der Aufruf einen anderen Scope, etwa ein Projekt, gilt er wie
  `review backlog <Scope>`.

`review` kennt keine Flags und führt selbst nichts aus: Setze nichts um, starte keine Worker, integriere nichts,
löse keine externe Wirkung aus und pushe nichts.

## Leseliste

1. **Vor dem ersten Schritt:** [Letzte Session lesen](../../../qatlas-core-navigation/references/last-session.md).
2. **Vor dem Abgleich mit dem Planungssystem:** [die Backlog-Norm](../../../qatlas-core-backlog/SKILL.md).
3. **Vor der Ausgabe nach einem Lauf:** [der Abschlussblock](../../references/playbook-closing-block.md).
4. **Vor der ersten offenen Entscheidung:** [Entscheidungen vorlegen](../../references/playbook-decision-card.md),
   hier nur für die Formulierung und das Festhalten der Antworten. Die Ausgabe ersetzt die Karten.
5. **Vor einem Commit:** [die Git-Norm](../../../qatlas-core-git/SKILL.md) und ihre
   [Commit-Referenz](../../../qatlas-core-git/references/playbook-commit.md).

## Stand ermitteln

1. Bestimme die letzte Session und ob in ihr ein Lauf zu Ende ging, erkennbar am Aufruf von `qatlas-run.js` mit
   `close`. Suche danach in den Rohdaten des Verlaufs, weil das herausgezogene Gespräch keine Werkzeugaufrufe
   enthält, und gib nur aus, ob und wann es ihn gibt.
2. **Mit Lauf:** Hole den gespeicherten Abschluss mit `node
   <plugin-root>/skills/qatlas/modes/run/scripts/qatlas-run.js report --repo <repo-root> --closing` und lies aus
   dem Verlauf nur, was der Nutzer und du danach noch besprochen haben. Lautet die Ausgabe `{"closing":null}`, nimm
   den Abschluss aus dem Verlauf.
3. **Ohne Lauf:** Ziehe das Gespräch heraus. Hat die Session einen Lauf begonnen, aber nicht beendet, gehört das
   zum Offenen.
4. **Kein Verlauf:** Nimm den gespeicherten Abschluss des letzten Laufs und sage, dass er nicht aus der letzten
   Session stammen muss. Gibt es auch ihn nicht, sage das in einem Satz, gib nur noch die Zeile zum Backlog aus
   „Ausgeben“ aus und ende.
5. Gleiche jeden offenen Punkt mit dem heutigen Stand ab: einen Punkt mit Task an dessen aktuellem Eintrag, jeden
   anderen an der Stelle, die er nennt, etwa einer Datei, einem Commit oder einem Branch. Lies nur, was die offenen
   Punkte nennen.
   - **Erledigt:** Lass den Punkt weg, wenn er selbst entschieden oder umgesetzt ist. Ein geschlossener Task
     erledigt eine Annahme nicht: Sie bleibt, bis der Nutzer sich zu ihr geäußert hat.
   - **Verändert:** Formuliere ihn nach dem heutigen Stand. Der aktuelle Eintrag geht dem Abschluss und dem
     Verlauf vor.
   - **Nicht prüfbar:** Behalte ihn und sage, dass sein heutiger Stand offen ist.

## Ausgeben

Beginne mit der Ankerzeile aus Projekt, `review`, Zeitpunkt der letzten Session und Stand, etwa `shop-api · review ·
letzte Session gestern 18:40 · 2 Entscheidungen offen`.

- **Nach einem Lauf:** Sage in höchstens zwei Sätzen, was er erreicht hat, und stelle dann nach dem Aufbau des
  Abschlussblocks nur die Fragen `Entscheiden`, `Prüfen`, `Angenommen`, `Festhalten`, `Handeln`, `Risiken`,
  `Umfang` und `Verbesserungen`, jede nur mit dem, was der Abgleich übrig lässt. `Nicht gepusht` nennst du,
  solange es zutrifft.
- **Nach einem Gespräch:** Sage in höchstens drei Sätzen, worum es ging und wie weit ihr wart. Nenne danach, was
  entschieden ist, soweit es für das Weitere zählt, und nummeriert, was offen ist, eine Entscheidung mit deiner
  Empfehlung. Bewerte das Gespräch nicht.
- **Wie geht es weiter?** Empfiehl zum Schluss genau einen nächsten Schritt mit seinem Grund, bei einem Modus in
  der Form, in der der Nutzer ihn aufruft. Leite ihn aus dem Offenen ab, sonst aus der Übersicht des
  Planungssystems. Warten offene Entscheidungen, ist ihre Beantwortung der Schritt, mit dem, was
  danach möglich wird. Starte ihn nicht. Ergibt sich keiner, lass ihn weg.
- **Backlog:** Stehen weitere Tasks auf `review`, die du nicht genannt hast, schließe mit einer Zeile, die ihre Zahl
  und den Aufruf `qatlas review backlog` nennt. Lies dafür nur die Übersicht.

Ist nichts mehr offen, sage nur, worum es ging und dass alles erledigt ist, und nenne den nächsten Schritt und die
Zeile zum Backlog.

## Weiterarbeiten

Mit der Ausgabe ist `review` beendet, und das Gespräch geht normal weiter: Folge dem, was der Nutzer als Nächstes
verlangt. Beantwortet er einen offenen Punkt, halte die Antwort nach „Antworten in diesem Chat“ im Abschlussblock
fest.
