<div align="center">

# 💬 WebMessenger

**Echtzeit-Messenger mit Privat- und Gruppenchats, Rollenverwaltung und installierbarer PWA**

[![CI](https://github.com/asura95/web-messenger/actions/workflows/ci.yml/badge.svg)](https://github.com/asura95/web-messenger/actions/workflows/ci.yml)
[![CodeQL](https://github.com/asura95/web-messenger/actions/workflows/codeql.yml/badge.svg)](https://github.com/asura95/web-messenger/actions/workflows/codeql.yml)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20.19-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![MQTT](https://img.shields.io/badge/MQTT-Echtzeit-660066?logo=mqtt&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<img src="docs/screenshots/chat-desktop.png" alt="Chatansicht des WebMessengers" width="800">

</div>

---

## 📖 Inhalt

- [Über das Projekt](#-über-das-projekt)
- [Features](#-features)
- [Tech-Stack](#-tech-stack)
- [Architektur](#-architektur)
- [Schnellstart](#-schnellstart)
- [Konfiguration](#-konfiguration)
- [Tests & Codequalität](#-tests--codequalität)
- [Projektstruktur](#-projektstruktur)
- [Deployment](#-deployment)
- [Sicherheit & bekannte Grenzen](#-sicherheit--bekannte-grenzen)
- [Roadmap](#-roadmap)
- [Team](#-team)
- [Lizenz](#-lizenz)

## 🧭 Über das Projekt

WebMessenger ist ein Team-Projekt zweier angehender Entwickler.
Ziel war es, einen vollständigen Messenger **von der Datenbank bis zur Oberfläche selbst zu bauen**
– ohne fertige Chat-SDKs. Nachrichten werden in Echtzeit über **MQTT** verteilt, dauerhaft in
**MongoDB** gespeichert und über eine **REST-API** mit JWT-Authentifizierung verwaltet.
Das Frontend ist eine schlanke **Progressive Web App** ohne Framework, die sich auf
Smartphone und Desktop installieren lässt.

## ✨ Features

| Bereich                | Funktionen                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| 🔐 **Accounts**        | Registrierung, Login per E-Mail **oder** Telefonnummer, Passwort-Hashing mit bcrypt, JWT mit Refresh |
| 💬 **Chats**           | Private Chats und Gruppenchats, Echtzeit-Zustellung über MQTT, persistenter Verlauf                  |
| 👥 **Gruppen**         | Rollen _Founder → Admin → Moderator → Mitglied_, Mitglieder hinzufügen/entfernen, Rollen vergeben    |
| 🔇 **Moderation**      | Mitglieder zeitlich muten, Rechteprüfung serverseitig nach Rang                                      |
| 🗂️ **Chatverwaltung**  | Chats ausblenden (tauchen bei neuer Nachricht wieder auf), Gruppen verlassen oder löschen            |
| 🔍 **Kontaktsuche**    | Suche nach E-Mail, Telefonnummer oder Name                                                           |
| 📱 **PWA**             | Installierbar, Service Worker mit Offline-Cache, responsives Dark-Theme                              |
| 🔒 **Verschlüsselung** | Nachrichteninhalte werden clientseitig mit AES verschlüsselt, der Server speichert nur Chiffretext   |

<details>
<summary>📸 Weitere Screenshots</summary>
<br>

| Login                                | Gruppenverwaltung mit Rollen                     |
| ------------------------------------ | ------------------------------------------------ |
| ![Login](docs/screenshots/login.png) | ![Gruppeninfo](docs/screenshots/gruppeninfo.png) |

</details>

## 🛠️ Tech-Stack

| Schicht       | Technologien                                                                   |
| ------------- | ------------------------------------------------------------------------------ |
| **Frontend**  | HTML5, CSS3, Vanilla JavaScript, MQTT.js (WebSocket), CryptoJS, Service Worker |
| **Backend**   | Node.js, Express 5, Mongoose, MQTT.js, JSON Web Tokens, bcrypt, Helmet         |
| **Datenbank** | MongoDB                                                                        |
| **Messaging** | MQTT – lokal Eclipse Mosquitto, in Produktion HiveMQ Cloud                     |
| **DevOps**    | Docker & Docker Compose, GitHub Actions (CI, CodeQL), Dependabot               |
| **Qualität**  | ESLint, Prettier, Node.js Test Runner, Supertest                               |

## 🏗️ Architektur

```mermaid
flowchart LR
    subgraph Client["📱 Browser / PWA"]
        UI["Frontend<br/>(Vanilla JS)"]
    end

    subgraph Server["🖥️ Backend (Node.js)"]
        API["REST-API<br/>Express"]
        Bridge["MQTT-Bridge<br/>speichert Nachrichten"]
    end

    Broker[("📡 MQTT-Broker<br/>Mosquitto / HiveMQ")]
    DB[("🍃 MongoDB")]

    UI -- "HTTPS + JWT<br/>Login, Chats, Verlauf" --> API
    UI <-- "WebSocket<br/>chat/rooms/:id" --> Broker
    Broker -- "chat/rooms/+" --> Bridge
    Bridge -- "chat/updates/:user" --> Broker
    API --> DB
    Bridge --> DB
```

**Ablauf einer Nachricht:**

1. Der Client verschlüsselt den Text und veröffentlicht ihn auf `chat/rooms/<chatId>`.
2. Alle Teilnehmer, die den Raum abonniert haben, erhalten die Nachricht sofort vom Broker.
3. Das Backend hört auf `chat/rooms/+`, prüft Mitgliedschaft und Mute-Status und speichert die Nachricht.
4. Über `chat/updates/<name>` werden alle Mitglieder informiert, ihre Chatliste zu aktualisieren.

Details: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · API-Referenz: [`docs/API.md`](docs/API.md)

## 🚀 Schnellstart

### Voraussetzungen

- [Docker](https://docs.docker.com/get-docker/) mit Docker Compose **oder**
- [Node.js](https://nodejs.org/) ≥ 20.19 (siehe `.nvmrc`) und eine MongoDB-Instanz

### Variante A – alles mit Docker (empfohlen)

```bash
git clone https://github.com/asura95/web-messenger.git
cd web-messenger
docker compose up --build
```

| Dienst   | Adresse                                                              |
| -------- | -------------------------------------------------------------------- |
| Frontend | [http://localhost:8080](http://localhost:8080)                       |
| Backend  | [http://localhost:3000/api/health](http://localhost:3000/api/health) |
| MQTT     | `mqtt://localhost:1883` (TCP) · `ws://localhost:9001` (WebSocket)    |
| MongoDB  | `mongodb://localhost:27017`                                          |

Das Frontend erkennt `localhost` automatisch und verbindet sich mit dem lokalen Stack (`frontend/config.js`).

### Variante B – Backend lokal mit Node.js

```bash
# MongoDB und Mosquitto per Docker starten
docker compose up -d mongodb mqtt

# Backend einrichten
cd backend
cp .env.example .env      # JWT_SECRET setzen!
npm install
npm run dev               # startet mit Auto-Reload

# Frontend in einem zweiten Terminal ausliefern
npx serve ../frontend -l 8080
```

## ⚙️ Konfiguration

Alle Einstellungen des Backends erfolgen über Umgebungsvariablen – Vorlage: [`backend/.env.example`](backend/.env.example).

| Variable                      | Beschreibung                                 | Standard                                |
| ----------------------------- | -------------------------------------------- | --------------------------------------- |
| `JWT_SECRET`                  | **Pflicht.** Geheimer Schlüssel für JWTs     | –                                       |
| `MONGO_URI`                   | Verbindungs-URL zur MongoDB                  | `mongodb://localhost:27017/chat_app_db` |
| `MQTT_BROKER_URL`             | URL des MQTT-Brokers                         | `mqtt://localhost:1883`                 |
| `MQTT_USER` / `MQTT_PASSWORD` | Zugangsdaten für den Broker                  | leer                                    |
| `PORT`                        | HTTP-Port des Backends                       | `3000`                                  |
| `CORS_ORIGINS`                | Erlaubte Frontend-Origins (kommagetrennt)    | Vercel-URL + localhost                  |
| `JWT_EXPIRES_IN`              | Gültigkeit der Tokens                        | `7d`                                    |
| `TRUST_PROXY`                 | Anzahl vorgeschalteter Proxies (Render: `1`) | `1`                                     |

## 🧪 Tests & Codequalität

```bash
npm install                 # Tooling im Root (ESLint, Prettier)
npm --prefix backend install

npm test                    # Backend-Tests (Node.js Test Runner + Supertest)
npm run lint                # ESLint für Backend und Frontend
npm run format:check        # Prettier
npm run check               # alles zusammen – wie in der CI
```

Die Tests decken u. a. die **Rechte- und Rollenlogik**, Eingabevalidierung, JWT-Authentifizierung,
CORS, Fehlerbehandlung und das Parsen der MQTT-Nachrichten ab.

Bei jedem Push und Pull Request läuft die **GitHub-Actions-Pipeline**:

```
Lint & Format ─┐
               ├─► Docker Build (Image + Compose-Validierung)
Tests (Node 20/22) ─┘        + CodeQL-Sicherheitsanalyse · Dependabot
```

## 📁 Projektstruktur

```
web-messenger/
├── backend/
│   ├── src/
│   │   ├── app.js               # Express-App (ohne Infrastruktur → testbar)
│   │   ├── server.js            # Einstiegspunkt: DB, MQTT, HTTP-Server
│   │   ├── config.js            # Konfiguration aus Umgebungsvariablen
│   │   ├── middleware/          # JWT-Auth, Fehlerbehandlung
│   │   ├── models/              # Mongoose-Schemas: User, Chat, Message
│   │   ├── mqtt/                # MQTT-Bridge & Benachrichtigungen
│   │   ├── routes/              # auth, users, chats
│   │   └── utils/               # Rollen-/Rechtelogik, Helfer
│   ├── test/                    # Unit- und HTTP-Tests
│   ├── scripts/                 # Migration & DB-Reset
│   ├── mosquitto/               # Broker-Konfiguration (lokal)
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── app.js                   # UI-Logik, MQTT-Client, Verschlüsselung
│   ├── config.js                # Umgebungsabhängige URLs
│   ├── style.css
│   ├── service-worker.js        # Offline-Cache (PWA)
│   └── manifest.json
├── docs/                        # Architektur, API, Screenshots
├── .github/                     # CI-Workflows, Templates, CODEOWNERS
└── docker-compose.yml
```

## ☁️ Deployment

| Komponente | Plattform     | Hinweise                                                                                  |
| ---------- | ------------- | ----------------------------------------------------------------------------------------- |
| Frontend   | Vercel        | Statisches Hosting des Ordners `frontend/`                                                |
| Backend    | Render        | Root-Verzeichnis `backend`, Build `npm ci`, Start `npm start`, Health-Check `/api/health` |
| Datenbank  | MongoDB Atlas | `MONGO_URI` als Secret hinterlegen                                                        |
| MQTT       | HiveMQ Cloud  | TLS (`mqtts://` bzw. `wss://`), getrennte Zugangsdaten für Backend und Frontend           |

> Die Produktions-URLs des Frontends stehen in `frontend/config.js`. Nach Änderungen am Frontend
> `CACHE_NAME` in `service-worker.js` erhöhen, damit Clients die neue Version laden.

## 🔐 Sicherheit & bekannte Grenzen

Umgesetzt:

- Passwörter werden mit **bcrypt** gehasht, Logins über **JWT** abgesichert
- **Rate-Limiting** für Login und Registrierung, **Helmet**-Security-Header, CORS-Whitelist
- Serverseitige **Mitgliedschafts- und Rechteprüfung** für alle Chat-Endpunkte und eingehende MQTT-Nachrichten
- Regex-Injection in der Suche verhindert, Eingaben werden validiert, interne Fehler werden nicht ausgeliefert
- CodeQL-Analyse und Dependabot im Repository

Als Lernprojekt hat WebMessenger bewusst noch Grenzen, die wir transparent machen:

- **Keine echte Ende-zu-Ende-Verschlüsselung:** Der AES-Schlüssel wird aus einem gemeinsamen Geheimnis
  im Frontend abgeleitet. Das schützt vor Klartext in der Datenbank, aber nicht vor jemandem, der den
  Frontend-Code kennt. Geplant ist ein Schlüsselaustausch über die bereits vorhandenen Public Keys.
- **MQTT-Absender werden nicht kryptografisch geprüft:** Das Backend prüft Mitgliedschaft und Mute-Status,
  der Broker selbst kennt aber keine Nutzer-Identitäten.
- Benachrichtigungs-Topics basieren auf dem Anzeigenamen, der nicht eindeutig sein muss.

Mehr dazu in [`SECURITY.md`](SECURITY.md).

## 🗺️ Roadmap

- [ ] Echte E2E-Verschlüsselung (ECDH-Schlüsselaustausch über Web Crypto API)
- [ ] MQTT-Authentifizierung pro Nutzer (JWT-basiert) und Broker-ACLs pro Chat
- [ ] Benachrichtigungs-Topics auf User-IDs statt Anzeigenamen umstellen
- [ ] Integrationstests mit MongoDB-Testcontainer
- [ ] Gelesen-Status, Tipp-Indikator und Push-Benachrichtigungen
- [ ] Mobile Layout der Chatliste verbessern

## 👥 Team

| Person                                    | Rolle                    | Verantwortung                                                                |
| ----------------------------------------- | ------------------------ | ---------------------------------------------------------------------------- |
| [**asura95**](https://github.com/asura95) | Projektleitung & Backend | Planung, Architektur, REST-API, MQTT-Bridge, Datenbankmodell, Deployment, CI |
| **Anas**                                  | Frontend & Design        | Benutzeroberfläche, UI/UX-Design, PWA, responsives Layout                    |

## 📄 Lizenz

Dieses Projekt steht unter der [MIT-Lizenz](LICENSE).
