# Mitwirken am WebMessenger

Danke, dass du zum Projekt beitragen möchtest! Diese Regeln sorgen dafür, dass der Code
sauber, nachvollziehbar und stabil bleibt.

## Arbeitsablauf

1. **Issue anlegen** (oder ein bestehendes übernehmen) – kurz beschreiben, was und warum.
2. **Branch von `main` erstellen** – nach dem Schema unten.
3. **Klein und fokussiert committen** – ein Commit = eine logische Änderung.
4. **Lokal prüfen:** `npm run check` muss grün sein.
5. **Pull Request öffnen** – die Vorlage ausfüllen und das Issue verlinken (`Closes #12`).
6. **Review abwarten** – mindestens eine Freigabe durch die zuständige Person (siehe `CODEOWNERS`).
7. **Squash & Merge** – danach den Branch löschen.

Direkte Pushes auf `main` vermeiden – `main` ist immer lauffähig.

## Branch-Namen

| Präfix      | Wofür                         | Beispiel                   |
| ----------- | ----------------------------- | -------------------------- |
| `feature/`  | Neue Funktion                 | `feature/typing-indicator` |
| `fix/`      | Fehlerbehebung                | `fix/mute-check-group`     |
| `refactor/` | Umbau ohne Verhaltensänderung | `refactor/chat-routes`     |
| `docs/`     | Nur Dokumentation             | `docs/api-mqtt-topics`     |
| `chore/`    | Tooling, Abhängigkeiten, CI   | `chore/update-eslint`      |

## Commit-Nachrichten

Wir verwenden [Conventional Commits](https://www.conventionalcommits.org/de/):

```
<typ>(<bereich>): <kurze Beschreibung im Imperativ>
```

| Typ        | Bedeutung                                 |
| ---------- | ----------------------------------------- |
| `feat`     | neues Feature                             |
| `fix`      | Bugfix                                    |
| `refactor` | Umbau ohne neue Funktion                  |
| `test`     | Tests hinzufügen oder anpassen            |
| `docs`     | Dokumentation                             |
| `style`    | Formatierung, CSS ohne Logikänderung      |
| `ci`       | GitHub Actions, Pipelines                 |
| `chore`    | Sonstiges (Abhängigkeiten, Konfiguration) |

Beispiele:

```
feat(chats): Gruppenmitglieder zeitlich muten
fix(auth): leere Telefonnummer bei Registrierung ignorieren
docs(readme): Schnellstart mit Docker ergänzen
```

## Code-Stil

- **Prettier** formatiert, **ESLint** prüft – beides läuft in der CI.
  Im Editor am besten „Format on Save“ aktivieren (Empfehlungen in `.vscode/extensions.json`).
- Sprache im Code: Variablen- und Funktionsnamen dürfen Deutsch oder Englisch sein,
  aber **innerhalb einer Datei einheitlich**. Kommentare auf Deutsch.
- Keine Secrets im Code. Konfiguration gehört in `backend/.env` (siehe `.env.example`)
  bzw. `frontend/config.js`.
- Neue Backend-Logik bekommt Tests in `backend/test/`. Reine Logik (z. B. Rechte) möglichst
  als eigene Funktion ohne Datenbankzugriff schreiben.

## Nützliche Befehle

```bash
npm run lint:fix      # automatisch behebbare Lint-Fehler korrigieren
npm run format        # alle Dateien formatieren
npm test              # Backend-Tests
npm run check         # Lint + Format + Tests (wie in der CI)
docker compose up     # kompletten Stack lokal starten
```

## Verhalten

Für alle Beteiligten gilt unser [Verhaltenskodex](CODE_OF_CONDUCT.md).
Sicherheitslücken bitte **nicht** als öffentliches Issue melden, sondern wie in
[SECURITY.md](SECURITY.md) beschrieben.
