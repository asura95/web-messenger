# Sicherheitsrichtlinie

## Sicherheitslücken melden

Bitte melde Sicherheitsprobleme **nicht** als öffentliches Issue, sondern vertraulich über
[GitHub Security Advisories](https://github.com/asura95/web-messenger/security/advisories/new)
oder direkt an Ismail ([@asura95](https://github.com/asura95)) als Projektleitung.

Hilfreich sind: betroffene Komponente, Schritte zum Reproduzieren und mögliche Auswirkungen.
Wir melden uns so schnell wie möglich zurück.

## Unterstützte Versionen

Sicherheitsupdates gibt es nur für den aktuellen Stand des `main`-Branches.

## Umgesetzte Schutzmaßnahmen

| Bereich           | Maßnahme                                                                      |
| ----------------- | ----------------------------------------------------------------------------- |
| Passwörter        | bcrypt-Hash (10 Runden), Mindestlänge                                         |
| Authentifizierung | JWT mit Ablaufzeit, Secret ausschließlich über Umgebungsvariable              |
| Brute Force       | Rate-Limiting für Login und Registrierung                                     |
| HTTP              | Helmet-Header, CORS-Whitelist, Body-Größenlimit, keine Stacktraces an Clients |
| Autorisierung     | Mitgliedschafts- und Rangprüfung serverseitig für jede Chat-Aktion            |
| Eingaben          | Validierung von IDs und Feldern, Escaping von Suchbegriffen (Regex-Injection) |
| MQTT-Bridge       | Nur aktive, nicht gemutete Mitglieder werden gespeichert                      |
| Lieferkette       | Dependabot, `npm audit` in der CI                                             |

## Bekannte Einschränkungen

WebMessenger ist ein Lernprojekt. Folgende Punkte sind bekannt und stehen auf der Roadmap:

1. **Verschlüsselung ist nicht Ende-zu-Ende.** Der AES-Schlüssel wird aus einem festen Geheimnis
   im Frontend, dem Absendernamen und dem Nachrichtenindex abgeleitet. Die Datenbank enthält
   zwar nur Chiffretext, wer den Frontend-Code kennt, kann Nachrichten aber entschlüsseln.
2. **Frontend-Zugangsdaten für MQTT sind öffentlich.** Alles in `frontend/config.js` ist im Browser
   sichtbar. Der Frontend-Account muss deshalb beim Broker per ACL auf `chat/rooms/#` und
   `chat/updates/#` beschränkt sein und sollte regelmäßig rotiert werden.
3. **Absender werden im Broker nicht verifiziert.** Ein Client mit gültigen Broker-Zugangsdaten
   könnte unter fremdem Namen publizieren. Abhilfe: Broker-Authentifizierung pro Nutzer (z. B. JWT).
4. **Token im `localStorage`.** Anfällig, falls jemals XSS möglich wäre; langfristig sind
   HttpOnly-Cookies vorzuziehen.

## Hinweise für den Betrieb

- `JWT_SECRET` lang und zufällig wählen und nie committen.
- In Produktion MQTT nur über TLS (`mqtts://`, `wss://`) und ohne anonyme Verbindungen betreiben –
  die Mosquitto-Konfiguration in `backend/mosquitto/` ist **nur für die lokale Entwicklung** gedacht.
- `npm run db:reset` ist in `NODE_ENV=production` gesperrt.
