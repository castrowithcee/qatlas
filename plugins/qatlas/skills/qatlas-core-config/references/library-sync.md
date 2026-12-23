---
description: >
  Die Library des Nutzers über ein Remote auf mehreren Geräten abgleichen: einrichten, Lesemodus für Server,
  Konflikte lösen, personenbezogene Daten freigeben und Meldungen von QATLAS LIBRARY bearbeiten.
---

# Library abgleichen

Mit `library.sync` holt Qatlas die Library `~/qatlas/` beim Sessionstart vom Remote und pusht neue Commits am Ende
einer Antwort. Beides läuft im Hintergrund und nie mit Force.

## Einrichten

Das Remote richtet der Nutzer ein. Sage ihm vorher:

- Das Repo muss privat sein. In der Library stehen sein Memory und seine Regeln.
- Wer in das Remote schreiben darf, gibt damit allen seinen Agents Anweisungen. Ein Server oder ein Gerät, dem er
  weniger vertraut, bekommt deshalb einen Zugang, der am Remote selbst nur lesen darf, etwa einen Deploy-Key ohne
  Schreibrecht, und `"sync": "read"`. Die Einstellung allein schützt nicht.

Danach:

1. **Erstes Gerät:** Verlangt der Nutzer es, trage das Remote ein und setze den Upstream, ohne zu pushen, damit die
   Prüfung vor dem ersten Push die ganze Historie sieht:
   `git -C ~/qatlas remote add origin <URL>`, `git -C ~/qatlas config branch.<branch>.remote origin` und
   `git -C ~/qatlas config branch.<branch>.merge refs/heads/<branch>`.
2. **Weiteres Gerät ohne Library:** Klone das Repo nach `~/qatlas`.
3. **Weiteres Gerät mit eigener Library:** Sie hat keine gemeinsame Historie. Benenne den Ordner um, klone, und führe
   mit dem Nutzer zusammen, was nur in der alten steht. Lösche die alte erst nach seiner Zustimmung.
4. Setze nach Zustimmung `library.sync` in `~/.qatlas/plugins/config.json` auf `full` oder `read`. Die Einstellung gilt
   nur für dieses Gerät.

Die Anmeldung am Remote muss ohne Rückfrage funktionieren, etwa über einen SSH-Agent oder einen gespeicherten Zugang.
Der Abgleich braucht Git 2.38 oder neuer.

## Meldungen

Qatlas meldet dir einen Befund einmal unter `QATLAS LIBRARY`. Erledige zuerst, was der Nutzer gerade will, und sprich
ihn dann darauf an, außer der Befund betrifft die laufende Arbeit.

- **Dieselben Stellen geändert:** Lies beide Seiten mit `git -C ~/qatlas diff HEAD...@{upstream}` und
  `git -C ~/qatlas diff @{upstream}...HEAD`. Führe `git -C ~/qatlas merge @{upstream}` aus und löse den Konflikt. Zwei
  Zeilen eines Index, die sich nur nebeneinander drängen, behältst du beide. Widersprechen sich Aussagen, entscheidet
  der Nutzer. Committe den Merge, der nächste Abgleich nimmt ihn mit. Brich mit `merge --abort` ab, wenn der Nutzer
  später entscheiden will.
- **Keine gemeinsame Historie:** Gehe nach Punkt 3 oben vor.
- **Personenbezogene Daten:** Zeige dem Nutzer die Fundstellen und frage, ob sie an das Remote gehen dürfen. Stimmt er
  zu, führe `node <plugin-root>/hooks/qatlas-library-sync.js --approve <commit>` mit dem gemeldeten Commit aus. Will er
  nie mehr gefragt werden, setze in `~/qatlas/.qatlas/plugins/config.json` `protection.personal-data` auf `allow`.
- **Secrets:** Dafür gibt es keine Zustimmung. Der Nutzer tauscht den Zugang aus, wenn er echt ist. Entferne ihn nach
  [Historie](../../qatlas-core-git/references/history.md) aus den Commits, die das Remote noch nicht hat.
- **Nur lesendes Gerät:** Nenne dem Nutzer, welche Commits hier bleiben. Will er sie überall, überträgt er sie auf ein
  Gerät mit Schreibrecht.
- **Push oder Abgleich gescheitert:** Nenne Grund und nächsten Schritt. Versuche keine andere Anmeldung.
- **Zugang zu Skills nicht eingeschaltet:** Frage den Nutzer, ob du ihn auf diesem Gerät einrichten sollst. Stimmt er
  zu, folge [Zugänge einrichten](../../qatlas-skill/modes/sync/sync.md). Lehnt er ab, ändere nichts.
- **Skills ohne Zugang:** Nenne die Einträge und verweise auf `qatlas-skill sync`.
- **Nach dem Laden aktualisiert:** Lies die genannten Dateien neu, ohne es zu erwähnen.
