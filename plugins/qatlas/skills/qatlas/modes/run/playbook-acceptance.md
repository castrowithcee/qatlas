---
description: >
  Taskergebnisse im Lauf selbst abnehmen, Fehlschläge einordnen, Korrekturen begrenzen und eine letzte nur
  nach Zustimmung zulassen, die Dokumentationswirkung klären und das Ergebnis über seinen Pull Request
  integrieren.
---

# Abnehmen und integrieren

Nimm als Lead die Ergebnisse deiner Worker ab, bevor du einen Task landest, und lass ein selbst umgesetztes
Ergebnis nach „Umsetzen“ in der [Lead-Rolle](lead.md#umsetzen) abnehmen.

## Abnahme prüfen

Werte eine Erfolgsmeldung des Umsetzers nicht als Beweis der Fertigstellung. Lies den Diff dafür einmal
vollständig. Danach liest du nur, was sich seit dieser Abnahme geändert hat, etwa nach einer Korrektur oder
Konfliktlösung. Das gilt auch für das Lesen vor einem Commit nach der Git-Norm. Prüfe Ergebnis, Diff und
Nachweise selbst und über die Kriterien hinaus auch, ob das Ergebnis das Ziel des Tasks inhaltlich erfüllt.
Gleiche jedes Abnahmekriterium und jede übergreifende Sicherheitsgrenze mit dem tatsächlichen Verhalten ab.
Grüne Standardtests ersetzen weder ausdrücklich vereinbarte Randfälle noch einen Referenzvergleich. Prüfe
übergreifende Invarianten spätestens dann erneut, wenn alle Meilensteine integriert sind. Ordne jeden
Fehlschlag ein, einen roten Status am Pull Request erst, wenn du das Log jedes roten Jobs gelesen hast:

- **Ausführungsfehler:** Ein falscher Pfad, ein Tippfehler, Quoting oder ein ungeeignetes Flag hat die Lösung
  noch nicht getestet. Korrigiere den Aufruf einmal, gezielt. Tritt derselbe Fehler erneut auf, behandle ihn
  als fehlende Voraussetzung oder Lösungsfehler, nicht als unbegrenzte neue Runde.
- **Fehlende Voraussetzung:** Laufzeit, Tool, Berechtigung, Ressource oder Nutzereingabe fehlt. Starte kein
  Ersatzvorgehen und gib den Task nach „An den Nutzer übergeben“ ab.
- **Lösungsfehler:** Das Vorgehen wurde ausgeführt, erfüllt aber ein Abnahmekriterium nicht. Leite aus der
  Diagnose oder neuem Nachweis eine konkrete Korrektur ab.
- **Fehlalarm der Schutzprüfung:** Ein Befund der Schutzprüfung vor dem Commit betrifft einen Wert, den der
  Task selbst als Testdatum angelegt hat. Baue die Testdaten so um, dass kein echt aussehender Wert im Repo
  steht, und lass etwa Schlüssel, Token und ähnliche Geheimnisse vom Test zur Laufzeit erzeugen. Prüfe danach
  erneut. Das ist kein Korrekturversuch. Trage nie `--allow` ein. Braucht der Test nachweislich genau diesen
  festen Wert im Repo, sichere den Stand als Checkpoint ohne die betroffene Datei und übergib den Task an
  `review`. Stammt der Wert nicht aus dem Task oder könnte er ein echtes Geheimnis sein, stoppt der Befund
  den Task.
- **Bekannter Flake:** Ein Fehlschlag am Pull Request gilt nur dann als bekannter Flake und nicht als
  Lösungsfehler, wenn der fehlschlagende Test außerhalb des Diffs liegt und im Planungssystem als bekannter
  Flake mit Task-ID erfasst ist. Starte den fehlgeschlagenen Job dann höchstens einmal pro Pull Request neu
  und zähle den Wiederholungslauf im Abschluss. Ordne ein neues Auftreten dem bestehenden Task zu, statt es
  neu zu erfassen.
- **Neuer Flake:** Ein noch nicht erfasster Fehlschlag am Pull Request gilt nur dann als neuer Flake, wenn (a)
  der fehlschlagende Test außerhalb des Diffs liegt, (b) er nur in einigen Jobs oder auf einigen Plattformen
  fehlschlägt, (c) die übrigen grün sind und (d) ein gezielter lokaler Lauf des Tests grün ist. Erfasse ihn
  dann wie einen Nebenbefund im Planungssystem, starte den fehlgeschlagenen Job höchstens einmal pro Pull Request neu,
  protokolliere den Wiederholungslauf mit der neuen Task-ID und den neuen Task als `erfasst`. Schlägt der
  Wiederholungslauf erneut fehl, behandle das als Lösungsfehler.
- **Umgebungsfehler am Pull Request:** Belegt das Log einen Fehler der Umgebung außerhalb des Diffs, etwa
  Netz, Fremd-Registry oder Runner, genügt das als Nachweis. Behandle ihn ohne lokalen Lauf wie einen neuen
  Flake oder ordne ihn dem bestehenden Task zu.

Behandle jeden anderen Fehlschlag am Pull Request als Lösungsfehler. Nennt die Projektstrategie eine eigene
Flake-Regel, wende sie statt beider Flake-Regeln oben an. Zähle auch dann Rot nie als Grün.

## Teststrategie des Projekts

Wie das Projekt testet, steht in `.qatlas-brain/TESTING.md`. Fehlt sie, suche die Teststrategie in den
übrigen Projektanweisungen und den Dateien, auf die sie verweisen, bevor du annimmst, dass es keine gibt.
Findest du keine, gelten als schnelle Prüfungen die aus [Einen Task ausführen](playbook-task-execution.md).
Belege in jedem Projekt eine geteilte Ressource nie gleichzeitig mit anderen.

Die Strategie beantwortet die Kernfragen zu `TESTING.md` aus [Reservierte Datei
füllen](../../../qatlas-core-filing/references/playbook-reserved-files.md) und für einen Lauf zusätzlich
diese:

1. Welche schnellen Prüfungen führt der Lead vor dem Push aus?
2. Welche Prüfung meldet den Status am Commit, am Pull Request und am Kontroll-Branch?

## Korrekturbudget

Der erste Umsetzungsversuch zählt nicht als Korrektur, ebenso wenig seine geplante Fortsetzung nach einem
geprüften und gesicherten Meilenstein. Lass danach insgesamt höchstens zwei gezielte Korrekturversuche pro
Task zu, auch wenn mehrere Abnahmekriterien betroffen sind. Ein roter Status am Pull Request zählt als
Korrekturversuch, außer er ist ein Flake oder Umgebungsfehler. Ein Konflikt mit der Basis und eine Schranke
außerhalb der eigenen Arbeit zählen nicht. Jede Korrektur braucht neuen Nachweis und eine daraus abgeleitete
Änderung. Bloßes Umformulieren, ein anderer Subagent oder eine neue Session setzt den Zähler nicht zurück.

Ist das Kriterium nach der zweiten Korrektur weiterhin nicht erfüllt, darfst du als Lead den Supervisor je
Task einmal um eine dritte und letzte bitten. Nenne darin belegte Ursache, neuen Nachweis und die konkrete
Korrektur so, dass er ohne Diff und Log entscheiden kann. Der Supervisor stimmt ihr nur zu, wenn alle drei
Bedingungen gelten, gleich ob sie das Produkt oder den Prüfaufbau betrifft:

1. Die Ursache ist mit neuem Nachweis belegt.
2. Die Korrektur ist konkret benannt.
3. Sie ändert weder Ziel, Scope noch Abnahmekriterien.

Eine vierte Korrektur gibt es nicht. Ohne Zustimmung, oder wenn auch die dritte das Kriterium nicht erfüllt:

1. Beende jede weitere Umsetzung dieses Tasks.
2. Sichere den aktuellen Diff, die belegte Ursache, die geprüften Korrekturen und die weiterhin verletzten
   Abnahmekriterien kompakt im Task.
3. Setze den Task auf `review` und formuliere die konkrete Nutzerentscheidung zu Voraussetzung,
   Vorgehenswechsel, Scope oder Verschiebung.
4. Starte keinen Prüfer und keinen Ersatz-Subagent als verdeckte weitere Korrekturrunde.

Beginne keinen übrigen Task, der von diesem Ergebnis abhängt, denn seine Abnahme ist offen. Lass nur
nachweislich unabhängige Tasks weiterlaufen.

## Dokumentationswirkung

Entscheide als Lead über die Dokumentationswirkung jedes Tasks, prüfe sie in der Abnahme und nimm nötige
Änderungen vor dem Push in den Task-Branch auf. Der Aufruf von `run` erlaubt dafür das
Nachziehen von Projektdokumentation, unabhängig von `edit`: Bring eine Aussage mit der kleinsten nötigen
Änderung am bestehenden Ort auf den Stand, den der Task hergestellt hat. Eine Regel, Policy oder Entscheidung
des Nutzers änderst du damit nicht, dafür gilt der Punkt zum Widerspruch unten. Protokolliere jede Änderung an
einer Datei mit `edit: locked` mit Datei und neuer Aussage als `annahme`, damit der Nutzer sie im
Abschlussblock unter `Angenommen` gezielt prüfen kann. Dabei gilt:

- Dokumentiere nur Aussagen, die ein künftiger Maintainer kennen muss, um eine Anforderung zu erfüllen oder
  eine falsche Entscheidung zu vermeiden. Beschreibe keine Details, die Code und Tests ohne relevante
  Fehlentscheidung ohnehin zeigen, und wiederhole weder Taskhistorie, Abschlussbericht noch bestehende
  Regeln. Ohne eine solche Aussage aktualisiere keine Projektdokumentation.
- Korrigiere unmittelbar betroffene Dokumentation, die die Umsetzung falsch gemacht hat, am bestehenden
  maßgeblichen Ort mit der kleinsten nötigen Änderung und prüfe sie erneut.
- Führt die Umsetzung eine übergreifende Verpflichtung für künftige Arbeit im Scope ein oder legt sie eine
  verborgene Kopplung offen, die solche Arbeit binden muss, halte das in der bestehenden
  Projektdokumentation mit der kleinsten nötigen Aussage fest, vorzugsweise bei den betroffenen
  Entscheidungen, Anforderungen oder dem Domänenwissen in `.qatlas-brain/`. Behandle die Aussage dann als
  geänderte maßgebliche Grundlage. Ein Abschlussbericht allein genügt dafür nicht.
- Widerspricht maßgebliche inhaltliche Dokumentation dem beabsichtigten Ergebnis und könnte sie eine
  Nutzerentscheidung ausdrücken, setze den Task auf `review`, statt eine Seite stillschweigend zu
  überschreiben.
- Ändere inhaltlich unbeteiligte fehlerhafte Dokumentation nicht beiläufig. Behandle sie als Nebenbefund.
- Behandle eine erklärte Dokumentationswirkung `Ändern` oder `Prüfen` als Abnahmekriterium. Lass `Keine` nur
  gelten, wenn der tatsächliche Diff keine verwandte Aussage entwertet.

## Landen und abschließen

Halte nach der Landung den Abschlussbericht nach dem maßgeblichen Vertrag am Task fest. Das Ergebnis der
Abnahme steht dort, der Pull Request trägt höchstens eine Zeile dazu. Setze `done` nur, wenn alle Pull
Requests des Tasks gelandet und alle Kriterien auf `origin/<control-branch>` belegt sind, und gleiche dabei
das entstandene Verhalten mit der Ausführungsgrundlage ab, ohne den abgenommenen Diff erneut zu lesen.

## An den Nutzer übergeben

Übergib einen Task erst an den Nutzer, wenn integriert ist, was geprüft und in sich stimmig ist:

- **Nur die Erprobung fehlt:** Sind alle Kriterien belegt, die sich ohne ihn belegen lassen, lande den Task
  wie jeden anderen und setze ihn danach auf `review` statt auf `done`. Verlangt der Taskvertrag eine Prüfung
  durch den Nutzer vor der Integration, bleibt der Stand integrationsreif auf dem Task-Branch.
- **Ein Teil ist fertig:** Lande jeden abgenommenen Meilenstein, bevor der Task an den Nutzer geht. Nur ein
  unfertiger Rest bleibt als Checkpoint auf dem Task-Branch.

Wähle den Status und schreibe die Übergabe nach „Übergabe an den Nutzer“ der Backlog-Norm. Frage vor
`review` zuerst den Supervisor, außer der Taskvertrag selbst weist die Erprobung dem Nutzer zu. Das gilt für
jede Übergabe an `review`, auch wo eine andere Stelle sie verlangt, weil der Supervisor anstelle des Nutzers
entscheidet, was ihn wirklich braucht. Schreibe den
Status nur so, wie „Planungssystem“ im Git-Workflow es regelt.
