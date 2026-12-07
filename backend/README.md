# Backend

REST-API und MQTT-Bridge des WebMessengers. Übersicht und Schnellstart: siehe [Haupt-README](../README.md).

```bash
cp .env.example .env   # JWT_SECRET setzen
npm install
npm run dev            # Entwicklung mit Auto-Reload
npm test               # Tests
```

| Skript                      | Beschreibung                                    |
| --------------------------- | ----------------------------------------------- |
| `npm start`                 | Server starten (Produktion)                     |
| `npm run dev`               | Server mit `--watch` starten                    |
| `npm test`                  | Unit- und HTTP-Tests                            |
| `npm run test:coverage`     | Tests mit Abdeckungsbericht                     |
| `npm run migrate`           | Datenmigration (altes Mitgliederformat, Rollen) |
| `npm run db:reset -- --yes` | Alle Nachrichten löschen (nur lokal)            |

API-Dokumentation: [`docs/API.md`](../docs/API.md)
