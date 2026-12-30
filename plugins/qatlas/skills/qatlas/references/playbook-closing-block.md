---
description: >
  Gemeinsamer Abschluss von run und shape im Chat und Aufbau der Ausgabe von review als Antworten auf feste
  Fragen: was sich geändert hat, was der Nutzer entscheiden, ausprobieren, bestätigen oder tun muss, was neu,
  riskant oder zu lang ist und was sich verbessern lässt, dazu Kennzahlen und ungepushte Commits.
---

# Abschlussblock

Beende den Modus mit genau einem Block, als normalem Text und nie in einem Code-Block. Der Block beantwortet
dem Nutzer die Fragen der Vorlage in ihrer Reihenfolge. Stelle eine Frage nur, wenn du aus diesem Lauf eine
belegte Antwort hast. Fülle keine Frage, um sie zu zeigen, und schreibe zu keiner „nichts“. Jeder Punkt steht
nur hier, einmal, mit dem Thema zuerst und der Task-ID danach. Nummeriere die Punkte der ersten vier Fragen
und die Vorschläge unter `Umfang` fortlaufend, damit der Nutzer mit der Nummer antworten kann.

```markdown
<Projekt> · <Modus> · <Stand, z. B. fertig, 2 Entscheidungen offen>

<Was ist jetzt anders? Knapp.>

**Was musst du entscheiden?**
1. <Thema> (#<ID>)
   <Problem und seine Folge für dich oder dein Produkt>.
   <Frage>? Empfehlung: <Option>, weil <Grund>.

**Was solltest du ausprobieren?**
2. <Thema> (#<ID>): <was, wo, woran sich Erfolg zeigt und wann, falls nicht jetzt>.

**Was wurde angenommen?**
3. <Thema> (#<ID>): <Annahme>, weil <Grund>. Sie zurückzunehmen hätte <Folge>.

**Was soll dauerhaft gelten?**
4. <Thema>: <genauer Wortlaut, wie er in der Datei stehen wird>. Ziel: <Datei>, Abschnitt <Abschnitt>.
   Empfehlung: <Empfehlung>, weil <Grund>.
5. <Thema, das Geltendes ersetzt>. Ziel: <Datei>, Abschnitt <Abschnitt>.
   Bisher: <geltender Wortlaut der betroffenen Sätze>
   Neu: <neuer Wortlaut>
   Empfehlung: <Empfehlung>, weil <Grund>.

**Was musst du selbst tun?**
- <Thema> (#<ID>): <Aktion mit genauem Ort oder Befehl>.

**Was ist neu im Planungssystem?**
- <Thema> (#<ID>): <was>. <Warum es nötig ist>.

**Was ist noch riskant?**
- <Thema> (#<ID>): <Problem und seine Folge>. <Nur zur Kenntnis | Behebung: was, Kosten>.

**Was ist länger als vorgesehen?**
6. <Datei> (#<ID>): <n> statt <Grenze> Wörter.
   Vorschlag: <was entfällt oder kürzer wird, was in welche Datei zieht>. Danach etwa <n> Wörter.
- <Task> (#<ID>): <n> Wörter, weil <Grund>.

**Was lässt sich verbessern?**
- <Schwäche mit ihrem Nachweis aus diesem Lauf> (#<Entwurf-ID>): <Datei>: „<Textvorschlag>“.
- <Werkzeug> <Version>: Beobachtung: <…>. Erwartung: <…>. Nachweis: <…>. Melden: <Adresse, die das Werkzeug nennt>.

**Kennzahlen:** Dauer <Zeit> · <n> Rückfragen · <n> Konflikte · <n> Wiederholungen
**Nicht gepusht:** <Repo>: <Commit-ID> <Betreff>
```

Die Anweisungen der Modi nennen eine Frage mit ihrem Kennwort, in der Reihenfolge der Vorlage: `Ergebnis`,
`Entscheiden`, `Prüfen`, `Angenommen`, `Festhalten`, `Handeln`, `Neu`, `Risiken`, `Umfang` und
`Verbesserungen`.

- **Ergebnis:** was jetzt funktioniert oder sich geändert hat, in den Begriffen des Nutzers, keine Liste von
  Paketen oder Tasks.
- **Entscheiden:** so, dass der Nutzer ohne den Task antworten kann und seine Antwort den Task möglichst
  ausführungsreif macht. Formuliere protokollierte Einträge dafür neu, nach „Verständlich formulieren“ in
  [Entscheidungen vorlegen](playbook-decision-card.md).
- **Task zum offenen Punkt:** Was nach einem Lauf noch eine Handlung braucht, steht in einem offenen Task.
  `Entscheiden`, `Handeln`, `Risiken` und `Umfang` fassen es zusammen und nennen im Lauf dessen ID. Ohne ID
  steht dort nur ein Hinweis ohne nötige Handlung oder ein Sicherheitsrisiko, das kein Task tragen darf.
- **Angenommen:** nur Annahmen, deren Umkehr etwas ändern würde.
- **Festhalten:** das Dauerhafte aus dem Gespräch, das noch eine Bestätigung braucht, nach „Wortlaut zeigen“
  in [Projektwissen aktuell halten](../../qatlas-core-filing/references/playbook-keep-current.md). Der Nutzer
  bestätigt mit der Nummer, korrigiert den Punkt oder lehnt ihn ab.
- **Risiken:** nur Risiken, die nach dem Lauf noch offen sind, darunter ein unbehobenes Sicherheitsrisiko,
  das nicht öffentlich festgehalten werden darf. Was wie erwartet behandelt wurde, bleibt draußen. Sage bei
  jedem, ob es nur zur Kenntnis ist oder was es beheben würde und was das kostet, nach der `risiko`-Notiz.
  Formuliere sie wie `Entscheiden`.
- **Umfang:** jede in diesem Lauf angelegte oder gewachsene Datei über der Umfangsgrenze des Wissensraums, mit
  einem Vorschlag nach „Vorschlag statt Änderung“ in
  [Umfangsgrenzen](../../qatlas-core-filing/references/size-limits.md) und nie nur mit Wortzahl und Grund.
  Fasse eine reservierte Datei und die Dateien ihres Ordners zu einem Punkt mit einer Zeile je Datei zusammen.
  Der Task mit den Vorschlägen steht nur hier, nicht unter `Neu`. Dazu jeder angelegte oder geänderte Task
  über dem Prüfwert der Backlog-Norm, mit Umfang und Grund.
- **Verbesserungen:** Ein Eintrag braucht einen Nachweis aus diesem Lauf: eine Rückfrage, eine Nacharbeit,
  eine Übergabe an den Nutzer, ein belegtes Fehlverhalten eines Werkzeugs oder eine protokollierte Annahme
  oder Abweichung, weil zwei Vorgaben sich widersprechen. Ohne Nachweis entsteht kein Eintrag, auch nicht für
  einen Wunsch.
  - **Projekt zuerst:** Lässt sich die Schwäche durch eine Vorgabe des Projekts lösen, etwa in Teststrategie,
    Beitragsregeln, Konventionen oder Planungsregeln, ist sie eine Verbesserung des Projekts, auch
    wenn ein Werkzeug beteiligt war. Erfasse sie vorher als Entwurf im Planungssystem mit der betroffenen
    Datei und dem konkreten Textvorschlag, sodass die Zustimmung des Nutzers genügt, und nenne seine ID.
    Ändere die Vorgabe dafür nicht selbst.
  - **Werkzeug nur bei Defekt:** Löst keine Vorgabe des Projekts die Schwäche, nenne ein Werkzeug, das das
    Projekt nur nutzt, nur, wenn es sich anders verhält, als es selbst beschreibt, oder zwei seiner Regeln
    sich widersprechen. Schreibe den Eintrag als
    fertigen Meldetext mit Werkzeug, Version, Beobachtung, Erwartung und Nachweis, ohne Projektnamen, Pfade
    des Projekts, Task-IDs oder andere Daten des Projekts, und ergänze die Meldeadresse, falls das Werkzeug
    selbst eine nennt. Sende die Meldung nie selbst.
- **Kennzahlen:** eine Zeile in der Reihenfolge der Vorlage. Lass jede Angabe mit dem Wert null weg.

## Antworten in diesem Chat

Antwortet der Nutzer auf den Block, halte jeden beantworteten Punkt sofort nach den Aufzeichnungsregeln von
[Entscheidungen vorlegen](playbook-decision-card.md) fest, einen Punkt aus `Festhalten` nach dem gemeinsamen
Vertrag. Kläre nur einen mehrdeutigen Punkt. Bringe daraus folgende Dateiänderungen in einen weiteren lokalen
Commit pro betroffenem Repo, pushe nichts und bestätige in einer Zeile, was festgehalten wurde.
