# Architektur

## Überblick

WebMessenger trennt **Echtzeit-Zustellung** und **Verwaltung**:

- **MQTT** sorgt für die sofortige Zustellung von Nachrichten an alle Teilnehmer eines Chats.
- Die **REST-API** übernimmt alles, was Zustand verändert oder geschützt sein muss:
  Accounts, Chats, Rollen, Verlauf.
- Eine **MQTT-Bridge** im Backend hört auf alle Chaträume und speichert Nachrichten dauerhaft.

So bleibt die Nachrichtenzustellung schnell, während Rechteprüfungen zentral im Backend stattfinden.

## Komponenten

```mermaid
flowchart TB
    subgraph Frontend
        A[app.js<br/>UI & Zustand] --> B[MQTT.js<br/>WebSocket]
        A --> C[fetch<br/>REST + JWT]
        A --> D[CryptoJS<br/>AES]
        SW[Service Worker<br/>Offline-Cache]
    end

    subgraph Backend
        R[routes/<br/>auth · users · chats] --> M[middleware/<br/>JWT · Fehler]
        R --> P[utils/permissions<br/>Rollenlogik]
        R --> DB[(models/<br/>User · Chat · Message)]
        H[mqtt/messageHandler] --> DB
        H --> P2[utils/chatMembers]
        N[mqtt/notify]
    end

    B <--> Broker[(MQTT-Broker)]
    N --> Broker
    Broker --> H
    C --> R
```

## Datenmodell

```mermaid
erDiagram
    USER ||--o{ MEMBER : "ist"
    CHAT ||--|{ MEMBER : "hat"
    CHAT ||--o{ MESSAGE : "enthält"
    USER ||--o{ MESSAGE : "sendet"

    USER {
        ObjectId _id
        string displayName
        string mail "unique, optional"
        string phone "unique, optional"
        string password "bcrypt-Hash"
        string publicKey
    }
    CHAT {
        ObjectId _id
        string type "private | group"
        string groupName
        ObjectId adminId
    }
    MEMBER {
        ObjectId user
        string role "founder | admin | moderator | member"
        date joinedAt
        date leftAt "gesetzt = ausgetreten"
        date clearedAt "Verlauf bis hier ausgeblendet"
        date mutedUntil
    }
    MESSAGE {
        ObjectId chatId
        ObjectId senderId
        string name
        string content "AES-Chiffretext"
        number index
        date timestamp
    }
```

`MEMBER` ist kein eigenes Dokument, sondern ein eingebettetes Array im Chat.
Dadurch genügt eine Abfrage, um Chat, Mitglieder und Rollen zu laden.

## Wichtige Abläufe

### Chat „löschen“ ohne Datenverlust

Statt Nachrichten zu löschen, wird pro Mitglied ein Zeitstempel `clearedAt` gesetzt.
Der Verlauf wird nur ab diesem Zeitpunkt angezeigt. Kommt danach eine neue Nachricht,
taucht der Chat automatisch wieder in der Liste auf. Andere Teilnehmer sind davon nicht betroffen.

### Rechteprüfung

Die gesamte Rollenlogik liegt in [`backend/src/utils/permissions.js`](../backend/src/utils/permissions.js)
als reine Funktionen ohne Datenbankzugriff. Das macht sie leicht testbar
(siehe [`backend/test/permissions.test.js`](../backend/test/permissions.test.js)) und an einer Stelle änderbar.

### Testbarkeit

`src/app.js` baut nur die Express-App und bekommt Konfiguration und MQTT-Client übergeben
(Dependency Injection). `src/server.js` stellt die echten Verbindungen her.
Dadurch laufen die HTTP-Tests ohne Datenbank und ohne Broker.

## Entwicklungsgeschichte

Das Projekt begann als Kommandozeilen-Prototyp (MQTT-Client im Terminal, lokaler Aedes-Broker)
und wurde schrittweise zur Web-App mit REST-API, Gruppen, Rollen und PWA ausgebaut.
Der ursprüngliche Entwicklungsverlauf liegt im Repository
[asura95/Webmessager](https://github.com/asura95/Webmessager).
