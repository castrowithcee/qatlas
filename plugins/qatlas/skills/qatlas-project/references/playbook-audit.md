---
description: >
  Den Wissensraum eines Projekts inhaltlich prüfen und glattziehen: falscher Ort, Dopplungen, Widersprüche,
  Veraltetes, fehlende Antworten und Umfang, dazu die wiederkehrende Fälligkeit mit Verschieben, Abschalten und
  dem Modus auto.
---

# Wissensraum prüfen

Prüfe `.qatlas-brain/` des Projekts gegen den [Projekt-Wissensraum](../../qatlas-core-filing/references/structure.md)
und ziehe es glatt. Maßstab ist, dass jede Aussage in der Datei steht, deren Frage sie beantwortet, und nur dort.
Lösche keine Aussage, die noch gilt.

## Wann

- **Aufruf:** Ruft der Nutzer die Prüfung auf oder stimmt er ihr zu, führe sie jetzt durch.
- **Fällig mit `remind`:** Der Sessionkontext nennt sie unter `QATLAS AUDIT`. Erledige zuerst den Auftrag des
  Nutzers und sage ihm dann in einem Satz, dass sie fällig ist und dass er sie jetzt durchführen, auf ein Datum
  verschieben oder für das Projekt oder alle Projekte abschalten kann.
- **Fällig mit `auto`:** Führe sie nach dem Auftrag des Nutzers ohne Rückfrage durch.
- **Nie** in einem Lauf und nie als Subagent.

Verschiebt der Nutzer sie, trage das Datum ein. Einen genannten Zeitraum rechnest du vorher in ein Datum um:

```sh
node <plugin-root>/scripts/qatlas-audit.js --until <YYYY-MM-DD>
```

Schaltet er sie ab oder ändert er Abstand oder Modus, setze den Block `audit` nach
[Konfiguration](../../qatlas-core-config/references/config.md): für das Projekt in der Projektdatei, für alle
Projekte in der Nutzerdatei. Committe eine geänderte Projektdatei als eigenen Commit.

## Prüfen

Liegen im Wissensraum uncommittete Änderungen, nenne sie und beginne erst, wenn der Nutzer sie committet hat oder
die Prüfung trotzdem verlangt. Mit `auto` lässt du die Prüfung in diesem Fall aus und nennst den Grund.

1. **Aufbau:** Führe `node <plugin-root>/scripts/qatlas-migrate.js --list` aus. Seine Befunde gehören zu dieser
   Prüfung und werden nach „Umsetzen“ in [Qatlas übernehmen](playbook-migrate.md) behoben, `rename` vor `missing`.
2. **Lesen:** Lies `AGENTS.md`, jede reservierte Datei mit den Dateien ihres Ordners und den Memory-Index
   vollständig. In einem großen Wissensraum genügen für die Dateien der Ordner zuerst Kopf und Überschriften, der
   Rumpf folgt bei Verdacht. Lies `knowledge/` und `playbooks/` nur über ihre Köpfe.
3. **Befunde sammeln:**
   - **Falscher Ort:** eine Aussage, die nach der Tabelle in eine andere Datei gehört. Achte auf Verhalten einzelner
     Funktionen in `PROJECT.md`, Gestaltung und Bedienung außerhalb von `DESIGN.md`, Release außerhalb von
     `DEPLOYMENT.md`, Zuschnittregeln außerhalb von `PLANNING.md`, Entscheidungen in `knowledge/` und Regeln des
     Projekts im Memory.
   - **Doppelt:** dieselbe Aussage an zwei Orten. Behalte die an ihrem Ort und ersetze die andere höchstens durch
     einen Verweis.
   - **Widerspruch:** zwei Aussagen, die nicht zugleich gelten können.
   - **Veraltet:** eine Aussage, die Code, Konfiguration oder Git-Historie widerlegt, und Umsetzungsstand.
   - **Leer:** eine Datei ohne Inhalt, deren Kernfragen in [Reservierte Datei
     füllen](../../qatlas-core-filing/references/playbook-reserved-files.md) auf das Projekt zutreffen.
   - **Umfang:** eine Datei über ihrer [Umfangsgrenze](../../qatlas-core-filing/references/size-limits.md).

Belege jeden Befund mit Datei und Stelle. Was du nur vermutest, kennzeichnest du so.

## Vorlegen

Lege alles einmal gebündelt vor, außer mit `auto`:

1. Je Art eine Zeile mit Anzahl und dem, was geschieht.
2. Einzeln nur, was der Nutzer entscheiden muss: Widersprüche, Veraltetes ohne eindeutigen Beleg, Aussagen ohne
   passenden Ort und offene Kernfragen, je mit deinem Vorschlag.
3. Die Frage nach der Zustimmung und der Hinweis, dass du die vollständige Liste auf Wunsch zeigst.

Findest du nichts, sage das in einer Zeile und fahre mit „Abschluss“ fort.

## Umsetzen

Es gilt [Umstrukturieren](../../qatlas-core-filing/references/playbook-restructure.md). Verschiebe Aussagen in ihrem
Wortlaut mit ihrem Grund, kürze nur Wiederholung und ziehe Verweise und Lesebedingungen nach.

- **Nach Zustimmung:** Setze nur um, wozu der Nutzer zugestimmt hat. Die Zustimmung deckt auch Dateien mit
  `edit: locked`.
- **Mit `auto`:** Das Einschalten durch den Nutzer ist die Zustimmung, auch bei `edit: locked`, aber nur für das,
  was keine Aussage ändert: verschieben, eine wortgleiche oder sinngleiche Dopplung auflösen, Aufbau, Verweise und
  Umfang. Alles, was unter „Vorlegen“ eine Entscheidung braucht, änderst du nicht und legst es danach gebündelt vor.

## Abschluss

1. Setze den nächsten Termin erst, wenn die Prüfung durchgeführt ist:

   ```sh
   node <plugin-root>/scripts/qatlas-audit.js --done
   ```

2. Committe das Ergebnis samt der Projektkonfiguration als eigenen Commit nach der Git-Norm, ohne Push, wenn das
   Projekt nichts anderes festlegt.
3. Nenne in höchstens fünf Zeilen, was umgezogen oder zusammengeführt wurde, was offen bleibt und den nächsten
   Termin. Will der Nutzer einen anderen, setze ihn mit `--until`.
