---
name: qatlas-core
description: >
  Bündelt ausdrücklich aufgerufene Verwaltung für den Nutzer und sein Gerät, unabhängig vom Projekt: die
  Statusline konfigurieren und die Library in das gültige Layout übernehmen.
  Ohne Argument eine kompakte Karte der verfügbaren Modi zeigen und nichts ausführen.
disable-model-invocation: true
argument-hint: "[statusline|library] [Argumente]"
---

# Qatlas-Core

Dieser Router bündelt Werkzeuge, die für den Nutzer und sein Gerät gelten. Er startet ohne eindeutigen Modus
keine Änderung.

## Ohne Argument

Antworte nur mit der folgenden Karte als gerendertes Markdown in der Gesprächssprache. Struktur und Bezeichner
bleiben. Lies keine Modus-Referenz und ändere keinen Zustand.

### Qatlas Core

| Argument | Aufgabe |
|---|---|
| `statusline` | Richtet die Statusline des aktuellen Hosts ein, passt sie an, setzt sie mit `reset` auf den Standard zurück oder entfernt sie. |
| `library` | Übernimmt die Library des Nutzers in das gültige Layout, ohne Inhalt zu löschen. |

Aufruf: `qatlas-core <argument>`. Ein Projekt verwaltet `qatlas-project`.

## Modus wählen

`<plugin-root>` ist die im Sessionkontext genannte `QATLAS PLUGIN ROOT`. Ohne Hook liegt sie zwei Ebenen
über dieser `SKILL.md`. Setze dieses aufgelöste Root immer in die gewählte Referenz ein.

- **`statusline [Argumente]`:** Lies [Statusline konfigurieren](references/playbook-statusline.md)
  vollständig und führe nur dieses Verfahren mit den übrigen Argumenten aus.
- **`library`:** Lies [Qatlas übernehmen](../qatlas-project/references/playbook-migrate.md) vollständig und führe
  nur dieses Verfahren für die Library aus.
- **`init`, `doctor`, `migrate` oder `audit`:** Führe nichts aus und nenne in einem Satz den Aufruf
  `qatlas-project <argument>`, für `migrate library` den Aufruf `qatlas-core library`.

Ist ein übergebenes Argument mehrdeutig, nenne die passenden Optionen in je einem kurzen Satz und frage genau
eine ab. Ist es unbekannt, zeige die kompakte Karte und nenne das unbekannte Argument in einem Satz. Nimm
ein allgemeines Gespräch über die Statusline oder die Library nie als Aufruf dieses Skills.
