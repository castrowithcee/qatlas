---
name: qatlas-project
description: >
  Bündelt ausdrücklich aufgerufene Verwaltung eines Projekts: einrichten, den Projektzustand diagnostizieren, den
  Wissensraum in das gültige Layout übernehmen und seine Inhalte prüfen und glattziehen.
  Ohne Argument eine kompakte Karte der verfügbaren Modi zeigen und nichts ausführen.
disable-model-invocation: true
argument-hint: "[init|doctor|migrate|audit]"
---

# Qatlas-Project

Dieser Router bündelt die Verwaltung des aktuellen Projekts. Er startet ohne eindeutigen Modus keine Änderung.

## Ohne Argument

Antworte nur mit der folgenden Karte als gerendertes Markdown in der Gesprächssprache. Struktur und Bezeichner
bleiben. Lies keine Modus-Referenz und ändere keinen Zustand.

### Qatlas Project

| Argument | Aufgabe |
|---|---|
| `init` | Richtet Qatlas und den Wissensraum des Projekts ein. |
| `doctor` | Prüft Technik und Aufbau, ohne zu reparieren. |
| `migrate` | Übernimmt den Wissensraum in das gültige Layout, ohne Inhalt zu löschen. |
| `audit` | Prüft, ob jeder Inhalt des Wissensraums am richtigen Ort steht, einmalig, aktuell und kurz genug, und zieht ihn glatt. |

Aufruf: `qatlas-project <argument>`

## Modus wählen

`<plugin-root>` ist die im Sessionkontext genannte `QATLAS PLUGIN ROOT`. Ohne Hook liegt sie zwei Ebenen
über dieser `SKILL.md`. Setze dieses aufgelöste Root immer in die gewählte Referenz ein.

- **`init`:** Lies [Qatlas einrichten](references/playbook-init.md) vollständig und führe nur dieses
  Verfahren aus.
- **`doctor`:** Lies [Qatlas diagnostizieren](references/playbook-doctor.md) vollständig und führe nur dieses
  Verfahren aus.
- **`migrate`:** Lies [Qatlas übernehmen](references/playbook-migrate.md) vollständig und führe nur dieses
  Verfahren aus.
- **`audit`:** Lies [Wissensraum prüfen](references/playbook-audit.md) vollständig und führe nur dieses
  Verfahren aus.

Ist ein übergebenes Argument mehrdeutig, nenne die passenden Optionen in je einem kurzen Satz und frage genau
eine ab. Ist es unbekannt, zeige die kompakte Karte und nenne das unbekannte Argument in einem Satz. Nimm
ein allgemeines Gespräch über Diagnose, Übernahme oder Prüfung nie als Aufruf dieses Skills.
