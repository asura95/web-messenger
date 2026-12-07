# Changelog

Alle wichtigen Änderungen an diesem Projekt werden hier dokumentiert.
Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [SemVer](https://semver.org/lang/de/).

## [1.0.0] – 2026-12-07

Erste veröffentlichte Version im neuen Repository.

### Hinzugefügt

- Projektdokumentation: README, Architektur, API-Referenz, Mitwirkungsregeln, Sicherheitsrichtlinie
- GitHub Actions: Lint, Formatprüfung, Tests auf Node 20/22, Docker-Build, CodeQL, Dependabot
- Issue- und Pull-Request-Vorlagen, CODEOWNERS
- Backend-Tests (Node.js Test Runner + Supertest) für Rechte, Validierung, Auth und MQTT-Parsing
- Docker-Image für das Backend und vollständiger lokaler Stack per `docker compose up`
- Health-Check-Endpunkt `GET /api/health`
- Konfiguration über Umgebungsvariablen inkl. `.env.example`; Frontend-Konfiguration in `config.js`
- Rate-Limiting für Login/Registrierung, Helmet-Security-Header, zentrale Fehlerbehandlung

### Geändert

- Backend in Module aufgeteilt (`routes/`, `middleware/`, `mqtt/`, `utils/`, `models/`)
- Rollen- und Rechtelogik als testbare Funktionen ausgelagert
- Migrationsskript: Rollenmigration wird jetzt tatsächlich ausgeführt

### Behoben

- Verlauf und Mitgliederliste waren für Nicht-Mitglieder abrufbar
- Regex-Injection in der Kontaktsuche
- Admins konnten andere Admins herabstufen
- Nachrichten von Nicht-Mitgliedern oder unbekannten Absendern wurden gespeichert
- Ungültige Mute-Dauer führte zu einem Serverfehler
- Content-Security-Policy blockierte Inline-Styles im Frontend

### Entfernt

- Eingecheckte `node_modules` und Prototyp-Skripte aus der CLI-Phase
  (weiterhin im ursprünglichen Repository [asura95/Webmessager](https://github.com/asura95/Webmessager))

## Vorgeschichte (April – Juni 2026)

Entwicklung im Repository [asura95/Webmessager](https://github.com/asura95/Webmessager):
CLI-Prototyp mit MQTT → REST-API mit JWT → Web-Frontend → Privat- und Gruppenchats →
Rollen & Moderation → PWA → Deployment auf Render, Vercel und HiveMQ Cloud.
