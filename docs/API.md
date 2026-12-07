# API-Referenz

Basis-URL lokal: `http://localhost:3000` · Alle Antworten sind JSON.

Geschützte Endpunkte (🔒) erwarten den Header:

```
Authorization: Bearer <JWT>
```

| Status | Bedeutung                                   |
| ------ | ------------------------------------------- |
| `400`  | Ungültige Eingabe (fehlende Felder, ID …)   |
| `401`  | Kein Token mitgeschickt                     |
| `403`  | Token ungültig oder keine Berechtigung      |
| `404`  | Ressource nicht gefunden                    |
| `409`  | Konflikt (z. B. E-Mail bereits registriert) |
| `429`  | Zu viele Login-/Registrierungsversuche      |

---

## System

### `GET /api/health`

Status von Server, Datenbank und MQTT-Verbindung.

```json
{ "status": "ok", "uptime": 42, "database": "connected", "mqtt": "connected" }
```

## Authentifizierung

### `POST /api/register`

```json
{
  "displayName": "Lena",
  "mail": "lena@example.com",
  "phone": "+4366012345",
  "password": "mind. 6 Zeichen",
  "publicKey": "…"
}
```

`201` → `{ "success": true, "message": "User erfolgreich registriert" }`

### `POST /api/login`

`kontakt` ist eine E-Mail-Adresse oder Telefonnummer.

```json
{ "kontakt": "lena@example.com", "password": "…" }
```

`200` → `{ "success": true, "token": "<JWT>", "user": { "_id": "…", "displayName": "Lena", … } }`

### 🔒 `GET /api/refresh-token`

Liefert ein neues Token mit verlängerter Laufzeit: `{ "success": true, "token": "<JWT>" }`

## Nutzer

### 🔒 `GET /api/users/search?query=<text>`

Sucht nach exakter E-Mail, exakter Telefonnummer oder Teil des Namens (ohne den eigenen Account).

`200` → `{ "success": true, "user": { "_id": "…", "displayName": "…", "mail": "…", "phone": "…" } }`

## Chats

| Methode   | Pfad                               | Beschreibung                                | Body                           |
| --------- | ---------------------------------- | ------------------------------------------- | ------------------------------ |
| 🔒 GET    | `/api/chats`                       | Eigene Chats inkl. Mitglieder               | –                              |
| 🔒 POST   | `/api/chats/get-or-create`         | Privaten Chat starten oder reaktivieren     | `{ partnerId }`                |
| 🔒 POST   | `/api/chats/create-group`          | Gruppe erstellen (Ersteller wird `founder`) | `{ groupName, memberIds: [] }` |
| 🔒 GET    | `/api/history/:chatId`             | Nachrichtenverlauf (nur für Mitglieder)     | –                              |
| 🔒 DELETE | `/api/chats/:chatId?action=leave`  | Gruppe verlassen (Verlauf bleibt sichtbar)  | –                              |
| 🔒 DELETE | `/api/chats/:chatId?action=delete` | Gruppe aus der Liste löschen                | –                              |
| 🔒 DELETE | `/api/chats/:chatId`               | Privaten Chat ausblenden                    | –                              |

### Gruppenverwaltung

| Methode | Pfad                                | Wer darf?                                                   | Body                  |
| ------- | ----------------------------------- | ----------------------------------------------------------- | --------------------- |
| 🔒 GET  | `/api/chats/:chatId/members`        | alle Mitglieder                                             | –                     |
| 🔒 POST | `/api/chats/:chatId/members/add`    | founder, admin                                              | `{ userId }`          |
| 🔒 POST | `/api/chats/:chatId/members/remove` | founder, admin – nur niedrigerer Rang                       | `{ userId }`          |
| 🔒 POST | `/api/chats/:chatId/members/role`   | founder → admin/moderator/member · admin → moderator/member | `{ userId, newRole }` |
| 🔒 POST | `/api/chats/:chatId/members/mute`   | höherer Rang; Moderatoren nur Mitglieder                    | `{ userId, minutes }` |

Rangfolge: `founder (4) > admin (3) > moderator (2) > member (1)`.
Die Founder-Rolle kann weder vergeben noch entzogen werden. `minutes` muss eine ganze Zahl
zwischen 1 und 10080 (eine Woche) sein.

---

## MQTT-Topics

| Topic                 | Richtung                  | Payload                                                                      |
| --------------------- | ------------------------- | ---------------------------------------------------------------------------- |
| `chat/rooms/<chatId>` | Client ↔ Broker → Backend | `{ sender, content, index, timeStamp }` – `content` ist AES-verschlüsselt    |
| `chat/updates/<name>` | Backend → Client          | `{ action: "refresh_chats" }` oder `{ action: "muted", chatId, mutedUntil }` |

Das Backend speichert Nachrichten nur, wenn der Absender aktives Mitglied des Chats und nicht gemutet ist.
