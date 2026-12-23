---
description: >
  Einstieg in einer neuen Session: knüpft an die letzte Session des Projekts an, ohne sie zu laden, nach einem
  Lauf mit dessen Abschluss, sonst mit dem Stand des Gesprächs, und nennt den nächsten Schritt. Mit backlog oder
  einer Aufgabe schließt er Übergaben ab.
---

# An die letzte Session anknüpfen

Bringe den Nutzer in einer neuen Session dorthin zurück, wo die letzte aufgehört hat: was offen ist, was er klären,
ansehen oder tun muss und wie es am besten weitergeht. Er hat die alte Session verlassen, weil es teuer wäre, sie
erneut zu laden. Halte deshalb klein, was du daraus liest.

## Aufruf

- **Ohne Scope:** die letzte Session, wie in dieser Datei beschrieben.
- **`review backlog [Scope]`** und **`review <eindeutige Aufgabe>`:** Schließe Übergaben nach [Übergaben
  abschließen](work-option-backlog.md) ab. Die Abschnitte nach „Aufruf“ gelten dann nicht. Nach `review` ist das
  Wort `backlog` ein reservierter Scope. Nennt der Aufruf einen anderen Scope, etwa ein Vorhaben, gilt er wie
  `review backlog <Scope>`.

In jeder Form gilt: Lies vollständig [die Backlog-Norm](../../../qatlas-core-backlog/SKILL.md), bevor du das
Planungssystem liest oder änderst. Führe nichts aus und löse keine Außenwirkung aus.

## Stand ermitteln

1. Lies vollständig [Letzte Session lesen](../../../qatlas-core-navigation/references/last-session.md), bestimme
   danach die letzte Session und ziehe ihr Gespräch heraus. Ging darin ein Lauf zu Ende, genügen sein Abschluss und
   was danach noch besprochen wurde.
2. Gibt es keinen Verlauf, sage das in einem Satz, gib nur noch die Zeile zum Backlog aus „Ausgeben“ aus und ende.
3. Gleiche jeden offenen Punkt mit dem heutigen Stand ab: an der Aufgabe oder am Ort, den er nennt. Lies nur, was
   die offenen Punkte nennen. Lass weg, was selbst entschieden oder ausgeführt ist, und formuliere
   Verändertes nach dem heutigen Stand. Eine Annahme bleibt, bis der Nutzer sich zu ihr
   geäußert hat, auch wenn ihre Aufgabe geschlossen ist. Was du nicht prüfen kannst, behältst du und sagst es dazu.

## Ausgeben

Beginne mit der Ankerzeile, etwa `messe-2027 · review · letzte Session gestern 18:40 · 2 Übergaben offen`. Sage in
höchstens drei Sätzen, worum es ging und was erreicht ist. Nenne danach, was entschieden ist, soweit es für das
Weitere zählt, und fortlaufend nummeriert, was offen ist, damit der Nutzer mit der Nummer antworten kann:

- **Bei dir:** je Übergabe das Problem oder Ergebnis mit Ort und was der Nutzer entscheiden, ansehen oder tun soll,
  bei einer Entscheidung mit Empfehlung und Grund.
- **Angenommen:** je Annahme eines Laufs Thema, Grund und die Folge, wenn der Nutzer sie zurücknimmt.
- **Dauerhaft:** je Punkt, der noch eine Bestätigung braucht, sein Wortlaut und seine Zieldatei.
- **Wartet:** je Aufgabe Thema und was fehlt.

Was leer ist, entfällt. Empfiehl zum Schluss genau einen nächsten Schritt mit seinem Grund, bei einem Modus in der
Form, in der der Nutzer ihn aufruft. Leite ihn aus dem Offenen ab, sonst aus der Übersicht des Planungssystems,
und lass ihn weg, wenn sich keiner ergibt. Starte ihn nicht. Stehen weitere Aufgaben auf `review`, die du nicht genannt
hast, schließe mit einer Zeile, die ihre Zahl und den Aufruf `qatlas-work review backlog` nennt. Lies dafür nur die
Übersicht.

Ist nichts mehr offen, sage nur, worum es ging und dass alles erledigt ist, und nenne den nächsten Schritt und die
Zeile zum Backlog.

## Weiterarbeiten

Mit der Ausgabe ist `review` beendet, und das Gespräch geht normal weiter: Folge dem, was der Nutzer als Nächstes
verlangt. Beantwortet er einen offenen Punkt, arbeite die Antwort sofort an ihrem inhaltlichen Platz in die Aufgabe
ein, setze den Status nach der Backlog-Norm und trage Bestätigtes fürs Projekt in seine Zieldatei ein. Hast du
dabei Dateien in einem Git-Repo geändert, lege nach [der Git-Norm](../../../qatlas-core-git/SKILL.md) einen lokalen
Commit darüber an und pushe nichts.
