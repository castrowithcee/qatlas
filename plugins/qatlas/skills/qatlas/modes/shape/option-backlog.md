---
description: >
  Shape-Variante für Backlog Refinement eines bestehenden Tasks oder Backlog-Abschnitts: dessen Entwürfe und
  Issues ohne Status einzeln reifen lassen und aus dessen offenen Epics weiterschneiden.
---

# Bestehende Arbeit zuschneiden

Bearbeite die offenen Issues des Scopes in `draft` oder ohne Status, gleich welchen Typs, jeweils an ihrem
bestehenden Platz, und seine offenen Epics. Ein Epic bleibt ohne Status und folgt „Epics weiterschneiden“.
Lass Tasks in anderen Status unberührt. Einen `deferred`-Task nimmst du nach der Backlog-Norm nur auf, wenn der Aufruf ihn
ausdrücklich nennt.

## Bestand aufnehmen

1. Löse den Scope im maßgeblichen Planungssystem auf: einen Task, ein Projekt oder eine andere Teilmenge,
   die das Planungssystem eindeutig bestimmt. Frage nicht nach einem Scope, nur weil keiner angegeben wurde.
2. Bilde aus den Entwürfen und Issues ohne Status die Gesprächs-Queue: zuerst den Fokus einer vorhandenen
   `ROADMAP.md` unter Einhaltung ihrer festen Reihenfolgen, sonst in inhaltlich sinnvoller Reihenfolge.
3. Lies einen Task erst vollständig, wenn er an der Reihe ist. Halte bei großem Bestand nur einen sinnvollen
   Ausschnitt und den aktuellen Task im Kontext. Die Größe des Bestands ist kein Grund, nach der Übersicht
   aufzuhören oder Entwürfe ungeprüft zu überspringen.

## Reifen lassen

Kläre sie einzeln nach [Tasks zuschneiden](../../../qatlas-core-backlog/references/task-cutting.md), zuerst
nach „Ob vor wie“. Ein Issue ohne Status wird dabei ein Task mit Status, ein Epic oder auf Entscheidung des
Nutzers geschlossen.
Ergänze dabei auch an `ready`-Tasks des Scopes fehlende Merkmale für Abhängigkeit und Kopplung, die du beim
Lesen erkennst. Reihenfolge oder Abhängigkeit allein belegen keine
Unreife. Lässt sich eine Frage nur durch ein Arbeitsergebnis beantworten, das noch nicht existiert, bleibt
der Task `draft` mit der genauen fehlenden Information.

## Epics weiterschneiden

Schneide nach den Entwürfen aus jedem offenen Epic des Scopes, was inzwischen ausreichend verstanden ist,
über mehrere Bereiche zugleich. Fehlt dafür eine Entscheidung oder Klärung, die das Gespräch liefern kann,
lege sie im Gespräch vor und schneide danach. Kürze das Epic um den geschnittenen Teil und schließe ein
leeres. Im Epic bleibt mit dem, was dafür fehlt, nur, was das Gespräch nicht beantworten kann oder der Nutzer
zurückstellt.

## Abschluss

Beende erst, wenn jedes anfangs gewählte Issue `ready` ist, mit seiner konkreten, aktuell unbeantwortbaren
Frage `draft` bleibt, nach der Backlog-Norm `deferred` ist, ein Epic wurde oder geschlossen ist und jedes
offene Epic des Scopes geprüft ist. Das Ergebnis des Abschlussblocks nennt, wie viele dieser Issues nun
`ready`, `draft` und `deferred` sind, wie viele Epics wurden und wie viele geschlossen sind,
wie viele Tasks aus Epics entstanden und wie viele Epics offen bleiben.
