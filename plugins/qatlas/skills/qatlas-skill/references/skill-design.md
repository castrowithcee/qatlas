---
description: >
  Vorgaben für eigene Skills des Nutzers: Ort und Name, Auslösung von selbst oder von Hand, ein Skill mit Modi
  oder getrennte Skills, Frontmatter für alle Hosts, Beschreibung und Inhalt.
---

# Skills gestalten

Eine Vorgabe des Nutzers oder des Projekts zu Ort, Name oder Aufbau geht vor.

## Ort und Name

| Geltung | Ort des Originals | Name |
|---|---|---|
| in jedem Projekt des Nutzers | `~/qatlas/skills/<name>/` | `my-<slug>` |
| nur in diesem Projekt | `.agents/skills/<name>/` im Repo | `repo-<slug>` |

- Wähle das Projekt, sobald der Skill Pfade, Befehle oder Regeln dieses Projekts braucht. Er zieht dann mit dem
  Repo, und wer es klont, hat ihn auch.
- Die Präfixe sind eine Voreinstellung. Sie trennen eigene Skills in der Liste des Hosts von denen der Plugins
  und halten global und Projekt auseinander. Haben vorhandene eigene Skills ein anderes Muster, folge ihm.
- Ordner und `name` sind gleich: Kleinbuchstaben, Ziffern und einzelne Bindestriche, höchstens 64 Zeichen. Das
  Präfix `qatlas-` gehört dem Plugin.

## Auslösung und Aufbau

| Fall | Aufbau | Start |
|---|---|---|
| ein Zweck mit klar erkennbarem Anlass | eine `SKILL.md` nach der [einfachen Vorlage](../assets/skill-simple.md) | von selbst |
| ein Zweck mit Wirkung nach außen oder ohne erkennbaren Anlass | ebenso | von Hand |
| mehrere Zwecke, die zusammengehören | Einstieg und eine Datei je Modus nach der [Vorlage mit Modi](../assets/skill-modes.md) | immer von Hand |
| mehrere Zwecke ohne Zusammenhang | getrennte Skills | je Skill |

- Zwecke gehören zusammen, wenn sie denselben Gegenstand bearbeiten und sich Grundlagen teilen.
- Ein Skill mit Modi startet nie von selbst: Seine Beschreibung müsste mehrere Anlässe nennen, und der Agent lüde
  ihn zu oft oder an der falschen Stelle. Braucht einer der Zwecke den Start von selbst, wird er ein eigener Skill.
- Bilde erst ab zwei Modi einen Einstieg. Ein einfacher Skill bleibt eine einzige Datei, solange nichts darin nur
  in einem bestimmten Fall gebraucht wird.

## Frontmatter

`name` und `description` sind Pflicht und genügen für einen Skill, der von selbst startet. Weitere Felder nimmt nur
auf, was ein Host wirklich braucht.

Ein Skill, der nur von Hand startet, trägt alle drei Angaben, weil jeder Host eine andere liest:

- `disable-model-invocation: true` im Frontmatter,
- eine Datei `agents/openai.yaml` mit `policy:` und darunter eingerückt `allow_implicit_invocation: false`,
- in der Beschreibung „Startet nur auf ausdrücklichen Aufruf“ für Hosts ohne eigenen Schalter.

## Beschreibung

Die Beschreibung entscheidet allein, ob der Agent einen Skill lädt. Sie ist in jeder Session geladen.

- Nenne zuerst, was der Skill leistet, dann den Anlass mit den Worten, die der Nutzer dafür gebraucht.
- Grenze ab, wo ein naher Anlass nicht gemeint ist.
- Bleibe bei zwei bis vier Sätzen und höchstens 1.024 Zeichen. Alles zum Wann steht hier, nicht im Text.
- Schreibe sie als `description: >` mit eingerücktem Text darunter, sonst bricht ein Doppelpunkt das YAML.

## Inhalt

- Schreibe Anweisungen an den Agenten in der Sprache, in der der Nutzer arbeitet: was er tut, in welcher
  Reihenfolge und woran er erkennt, dass es fertig ist. Nenne zu einer Regel den Grund, wenn er beim Abwägen hilft.
- Lass weg, was ein Agent ohnehin kann oder was in Projektanweisungen und Library schon steht. Verweise dorthin.
- Halte Werte, die nur auf einem Gerät gelten, aus einem globalen Skill heraus oder nenne das Gerät.
- Verlagere nach `references/`, was nur in einem bestimmten Fall gilt, und nenne an der Stelle den Fall. Vorlagen
  liegen unter `assets/`. Was jedes Mal gleich abläuft und fehlerfrei sein muss, wird ein Skript unter `scripts/`.
- Halte die `SKILL.md` unter etwa 200 Zeilen. Wird sie länger, verlagere, statt Regeln zu kürzen.
- Nenne Werkzeuge und andere Skills so, dass jeder Host sie versteht: mit ihrem Namen, ohne `/` oder `$`, und mit
  einem Weg für den Host, dem das Werkzeug fehlt. Verweise auf eigene Dateien sind relativ.
- Ein Skill enthält nie Zugangsdaten. Er nennt, woher sie kommen.
