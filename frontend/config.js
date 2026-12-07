/**
 * Laufzeit-Konfiguration des Frontends.
 *
 * Lokal (localhost / 127.0.0.1) wird automatisch der Stack aus
 * docker-compose.yml verwendet, sonst die Produktionsumgebung.
 *
 * Hinweis: Alles in dieser Datei ist im Browser öffentlich sichtbar.
 * Die MQTT-Zugangsdaten des Frontends müssen daher beim Broker per ACL
 * auf die Chat-Topics beschränkt sein (siehe SECURITY.md).
 */
(function () {
  const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);

  const local = {
    API_BASE_URL: "http://localhost:3000",
    MQTT_BROKER_URL: "ws://localhost:9001",
    MQTT_USERNAME: undefined,
    MQTT_PASSWORD: undefined,
  };

  const production = {
    API_BASE_URL: "https://webmessager-backend.onrender.com",
    MQTT_BROKER_URL: "wss://38252c9da2304460b2201e73eeae4fac.s1.eu.hivemq.cloud:8884/mqtt",
    MQTT_USERNAME: "webmessenger-frontend",
    MQTT_PASSWORD: "Webmessenger1",
  };

  window.APP_CONFIG = Object.freeze(isLocal ? local : production);
})();
