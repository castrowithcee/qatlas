---
name: qatlas-skill
description: >
  Startet auf ausdrücklichen Aufruf die Arbeit an eigenen Skills des Nutzers, die jeder Host findet: einen Skill
  anlegen, verbessern oder aus dem Ordner eines Hosts übernehmen und die Zugänge der Hosts auf diesem Gerät
  einrichten. Nie automatisch starten.
disable-model-invocation: true
argument-hint: "[create|improve|import|sync] [Beschreibung oder Skill]"
---

# Qatlas-Skill

Ein eigener Skill liegt genau einmal, global in der Library des Nutzers oder im Projekt. Jeder Host erreicht ihn
über einen Zugang. Lege deshalb nie einen Skill im Ordner eines Hosts an, auch wenn der Skill Creator des Hosts
das vorsieht.

## Grundlage

Nimm das laufende Gespräch und den Text hinter dem Aufruf zusammen als Auftrag. Korrekturen des Nutzers aus dem
Gespräch wiegen am schwersten, weil sie zeigen, was ohne den Skill schiefgeht. Frage nur, was Gespräch, Projekt
und Library nicht beantworten und was den Skill verändert, und lege zu jeder Frage deine Empfehlung vor.

## Modus wählen

Ein genannter Modus gilt. Ohne Angabe ergibt er sich aus Auftrag und Gespräch, nenne ihn dann in einem Halbsatz.
Passen mehrere, frage nach genau einem. Lies die Datei des Modus vollständig und führe nur ihn aus:

- **`create`:** [Skill anlegen](modes/create/create.md).
- **`improve`:** [Skill verbessern](modes/improve/improve.md).
- **`import`:** [Skill übernehmen](modes/import/import.md).
- **`sync`:** [Zugänge einrichten](modes/sync/sync.md).

`<plugin-root>` ist die im Sessionkontext genannte `QATLAS PLUGIN ROOT`. Ohne Hook liegt sie zwei Ebenen über
dieser `SKILL.md`.

## Ohne Auftrag

Geben weder Aufruf noch Gespräch einen Auftrag her, antworte nur mit dem Inhalt dieser Karte als normalem Text
in der Gesprächssprache, nie in einem Code-Block. Ändere nichts:

```markdown
### Qatlas Skill

Beschreibe, was der Skill können soll, oder wähle einen Modus:  
- `qatlas-skill create [Beschreibung]` legt einen Skill an, global oder im Projekt.
- `qatlas-skill improve [Skill]` verbessert einen Skill nach einer Nutzung oder prüft ihn.
- `qatlas-skill import [Skill]` übernimmt einen Skill aus dem Ordner eines Hosts.
- `qatlas-skill sync` richtet die Zugänge der Hosts auf diesem Gerät ein.
```
