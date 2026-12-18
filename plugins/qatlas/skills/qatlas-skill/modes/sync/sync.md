---
description: >
  Modus sync: die Zugänge der Hosts zu den Skills der Library und des Projekts auf diesem Gerät einrichten, prüfen,
  reparieren, ausschließen oder entfernen.
---

# Zugänge einrichten

Ein Zugang ist ein Link auf den Ordner des Skills. Wo ein Host Links nicht findet oder keiner angelegt werden kann,
ist es eine Weiterleitung, eine `SKILL.md` mit demselben Frontmatter und einem Verweis auf das Original. Ändere nie
einen Zugang, sondern das Original.

## Library

Zeige zuerst den Stand mit `node <plugin-root>/scripts/qatlas-skill.js status`.

- **Noch nicht eingeschaltet:** Sage dem Nutzer in zwei Sätzen, dass Qatlas auf diesem Gerät Zugänge in
  `~/.claude/skills/` und `~/.agents/skills/` anlegt und sie bei jedem Sessionstart abgleicht. Der Aufruf mit `sync` ist
  seine Zustimmung, sonst hole sie ein. Führe dann `qatlas-skill.js setup` aus. Es prüft mit einem leeren Profil ohne
  Anmeldung, ob Claude Code und Codex verlinkte Skills finden, wählt danach Link oder Weiterleitung und schaltet den
  Abgleich ein.
- **Eingeschaltet:** Führe `qatlas-skill.js sync` aus. Nach einem Update eines Hosts oder wenn ein Host einen Skill
  nicht zeigt, führe `setup` erneut aus.
- **Eintrag mit demselben Namen:** Ein Ordner oder Link, den Qatlas nicht angelegt hat, bleibt unverändert. Sieh ihn
  an. Ist er nur eine alte Weiterleitung auf denselben Skill, ersetze ihn nach Zustimmung mit
  `qatlas-skill.js sync --replace <name>`. Enthält er einen eigenen Skill, gilt
  [Skill übernehmen](../import/import.md).
- **Skill auf diesem Gerät nicht anzeigen:** Trage den Namen unter `library.skills.exclude` in
  `~/.qatlas/plugins/config.json` ein und führe `sync` aus.
- **Abschalten:** `qatlas-skill.js remove` schaltet den Abgleich ab und entfernt alle Zugänge. Die Skills bleiben.

Codex, Gemini CLI und Antigravity lesen `~/.agents/skills/`. Ob Gemini CLI und Antigravity Links folgen, prüft das
Skript nicht. Zeigt einer von ihnen einen Skill nicht, nenne das dem Nutzer. Hermes liest keinen der beiden Ordner.
Nutzt der Nutzer Hermes, schlage vor, `~/qatlas/skills` in `~/.hermes/config.yaml` unter `skills.external_dirs` zu
ergänzen. Ein Ausschluss wirkt dort nicht.

## Projekt

Liegen Skills unter `.agents/skills/`, führe im Projekt `node <plugin-root>/scripts/qatlas-skill.js project` aus. Es legt
für Claude Code Weiterleitungen unter `.claude/skills/` an, erneuert geänderte und entfernt verwaiste. Sie werden
mit versioniert. Links verwendet es dort nicht, weil Git sie ohne Symlink-Unterstützung, etwa unter Windows, als
Textdatei auscheckt. Hermes lädt Skills eines Projekts erst nach `hermes skills trust`.

## Abschluss

Nenne je Host, wie er die Skills erreicht, und jeden Eintrag mit `PROBLEM` samt deinem Vorschlag. Was ein Host erst in
einer neuen Session zeigt, sagst du dazu. Soll die Library auf mehreren Geräten gleich sein, verweise auf
[Library abgleichen](../../../qatlas-core-config/references/library-sync.md).
