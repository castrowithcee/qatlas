---
description: >
  Modus create: aus Gespräch und Auftrag einen neuen Skill anlegen, global oder im Projekt, und für jeden Host
  zugänglich machen.
---

# Skill anlegen

Lies zuerst vollständig [Skills gestalten](../../references/skill-design.md).

1. **Auftrag verstehen.** Halte für dich fest, was der Skill leisten soll, wann er gebraucht wird, was am Ende
   vorliegt und was der Nutzer im Gespräch korrigiert hat. Wurde die Arbeit im Gespräch schon einmal getan, nimm
   den Weg, der am Ende funktioniert hat, nicht die verworfenen Versuche.
2. **Form prüfen.** Sieh die vorhandenen Skills in Library und Projekt durch. Deckt einer den Zweck fast, schlage
   vor, ihn zu verbessern. Gehört der Inhalt nicht in einen Skill, sage das und schlage den richtigen Ort vor: Was in
   jeder Session gelten muss, ist eine Regel in der Agentendatei, und was nachgeschlagen wird, ist Wissen.
3. **Vorlegen.** Zeige in wenigen Zeilen Name, Ort, Auslösung, Aufbau und die vollständige Beschreibung, dazu je
   Modus einen Satz. Nenne, was du angenommen hast. Schreibe erst nach der Zustimmung des Nutzers.
4. **Schreiben.** Übernimm die passende Vorlage, ersetze jeden Platzhalter und streiche Abschnitte, die der Skill
   nicht braucht. Überschreibe nie einen vorhandenen Ordner.
5. **Prüfen.** Führe `node <plugin-root>/scripts/qatlas-skill.js check <Ordner des Skills>` aus und behebe jeden
   Befund. Prüfe dann die Wirkung:
   - Startet der Skill von selbst, formuliere je drei Nachrichten, bei denen er laden soll und bei denen nicht, und
     miss die Beschreibung daran.
   - Lass einen Subagent ohne Kenntnis des Gesprächs eine typische Aufgabe nur mit dem Skill durchgehen, ohne
     Wirkung nach außen, und schließe die Lücken, die er meldet. Kennt der Host keine Subagents, geh sie selbst
     anhand des Texts durch.
   - Bietet der Host einen Skill Creator mit Tests, nutze ihn, wenn der Nutzer gründlicher prüfen will. Der Ort des
     Skills bleibt.
6. **Zugänglich machen.** Für einen Skill im Projekt führe im Projekt
   `node <plugin-root>/scripts/qatlas-skill.js project` aus. Für einen globalen Skill führe `qatlas-skill.js status`
   aus: Ist der Zugang eingeschaltet, genügt `qatlas-skill.js sync`, sonst folge
   [Zugänge einrichten](../sync/sync.md).
7. **Abschließen.** Nenne den Ort des Skills, wie der Nutzer ihn aufruft oder wann er lädt, und welcher Host ihn
   erst in einer neuen Session zeigt.
