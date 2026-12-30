---
description: >
  Befehlskarte aller expliziten Qatlas-Aufrufe, einschließlich der optionalen Packs.
---

# Befehlskarte

| Aufruf | Zweck |
|---|---|
| **qatlas goal [Idee, Task oder Datei] [--check]** | Klärt im Gespräch eine Idee, ein Vorhaben oder ein neues Feature zu einem Ziel mit beantworteten Fragen oder verwirft es. Mit `--check` bewerten vorab mehrere unabhängige Subagents die Idee aus verschiedenen Blickwinkeln, und du entscheidest, ob sie weiterverfolgt wird. |
| **qatlas shape [Datei, Task oder Backlog]** | Hält bestätigtes Wissen aus dem Gesprächskontext oder einer Datei fest, bespricht einzeln an jedem Task, was an ihm offen ist, und schneidet kleine, ausführungsreife Tasks zu. Mit einem Task oder `backlog [Scope]` übernimmt es das Backlog Refinement: schärft Entwürfe und Issues ohne Status, schneidet offene Epics weiter und repariert die Queue. |
| **qatlas run [Scope] [--limit <n\|0>]** | Arbeitet bis zu vier unabhängige Pakete als Subagents ab und zieht nach, was im Lauf ausführbar wird, neue Tasks aus eigenen Funden auch darüber hinaus. `--limit <n>` erlaubt bis zu `n` Pakete im ganzen Lauf, auch mit Funden, `--limit 0` hebt die Grenze auf. Wie viele gleichzeitig arbeiten, stellst du je Projekt und für den Rechner mit `qatlas-core-config` ein. |
| **qatlas review** | Knüpft in einer neuen Session an die letzte an, ohne sie zu laden: nach einem Lauf mit dessen offenen Punkten, sonst mit dem Stand des Gesprächs, jeweils mit dem nächsten Schritt. |
| **qatlas review [Backlog oder Task]** | Geht die Tasks durch, die auf `review` stehen: Erprobungen Schritt für Schritt, Entscheidungen einzeln. Mit `backlog [Scope]` alle des Scopes, mit einem Task nur diesen. |
| **qatlas-work goal [Idee, Aufgabe oder Datei]** | Klärt im Gespräch ein Vorhaben ohne Code-Plattform: Ergebnis, Empfänger, Material, Vorgaben und Frist. |
| **qatlas-work shape [Datei, Aufgabe oder Backlog]** | Schneidet das Geklärte in Aufgaben, so gegliedert, wie dein Planungssystem es vorsieht. |
| **qatlas-work run [Scope]** | Arbeitet die ausführbaren Aufgaben ab, Ketten der Reihe nach und Unabhängiges parallel, ohne Grenze für ihre Zahl. |
| **qatlas-work review** | Knüpft in einer neuen Session an die letzte an, ohne sie zu laden: nach einem Lauf mit dessen offenen Punkten, sonst mit dem Stand des Gesprächs. |
| **qatlas-work review [Backlog oder Aufgabe]** | Legt aus den Aufgaben auf `review` einzeln vor, was nur du entscheiden, ansehen oder tun kannst. |
| **qatlas-project init** | Richtet Git-Repo, Projektzustand, Projektanweisungen und Library ein. |
| **qatlas-project doctor** | Prüft Abhängigkeiten, Scaffold und Library, ohne etwas zu reparieren. |
| **qatlas-project migrate** | Übernimmt den Wissensraum des Projekts in das gültige Layout, ohne Inhalt zu löschen. |
| **qatlas-project audit** | Prüft, ob im Wissensraum alles am richtigen Ort, einmalig, aktuell und kurz genug ist, und zieht es nach deiner Zustimmung glatt. |
| **qatlas-core statusline** | Konfiguriert oder entfernt die Statusline des aktuellen Hosts, `reset` stellt den Standard wieder her. |
| **qatlas-core library** | Übernimmt deine Library in das gültige Layout, ohne Inhalt zu löschen. |
| **qatlas-skill create [Beschreibung]** | Legt aus Gespräch und Beschreibung einen eigenen Skill an, global oder im Projekt, den jeder Host findet. |
| **qatlas-skill improve [Skill]** | Verbessert einen eigenen Skill nach einer Nutzung oder prüft ihn als Ganzes. |
| **qatlas-skill import [Skill]** | Übernimmt einen Skill aus dem Ordner eines Hosts in die Library oder das Projekt. |
| **qatlas-skill sync** | Richtet die Zugänge der Hosts zu deinen Skills auf diesem Gerät ein und repariert sie. |
| **qatlas-mode adhd** | Gestaltet die Zusammenarbeit für den Rest der Session so, dass ein Leser mit ADHS danach handeln kann. |
| **qatlas-help [Thema]** | Führt wie ein Handbuch durch Qatlas. |
| **qatlas-dev [lite\|full\|ultra\|off]** | Setzt die Stufe der Code-Methode für die Session oder schaltet sie ab. |
| **qatlas-dev-review** | Prüft eine Änderung auf Bugs, Risiko, Skalierung, fehlende Tests, Geschwindigkeit und Ballast, ohne Code zu ändern. |
| **qatlas-dev-audit** | Prüft ein ganzes Repo auf dieselbe Weise, mit Rangfolge, ohne Code zu ändern. |
| **qatlas-design** | Gibt einer Webseite oder einem App-Screen eine recherchierte Art Direction und prüft sie in einem echten Browser. |

Claude nutzt `/<aufruf>`, Codex `$<aufruf>` oder das Menü `/skills`. `qatlas-dev` und `qatlas-design`
sind nur verfügbar, wenn ihr Pack installiert ist.
