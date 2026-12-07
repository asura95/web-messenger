"use strict";

require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const mqtt = require("mqtt");

const { loadConfig, assertConfig } = require("./config");
const { createApp } = require("./app");
const { createNotifier } = require("./mqtt/notify");
const { createMessageHandler } = require("./mqtt/messageHandler");

async function main() {
  const config = loadConfig();
  assertConfig(config);

  // ── MongoDB ────────────────────────────────────────────────────
  await mongoose.connect(config.mongoUri);
  console.log("✅ MongoDB verbunden!");

  // ── MQTT ───────────────────────────────────────────────────────
  const mqttClient = mqtt.connect(config.mqtt.url, {
    username: config.mqtt.username,
    password: config.mqtt.password,
  });
  const notifier = createNotifier(mqttClient);

  mqttClient.on("connect", () => {
    console.log("✅ MQTT Broker verbunden!");
    mqttClient.subscribe("chat/rooms/+", (err) => {
      if (err) console.error("❌ MQTT Subscribe Fehler:", err);
      else console.log("📡 Backend lauscht auf 'chat/rooms/+'");
    });
  });
  mqttClient.on("error", (err) => console.error("❌ MQTT Verbindungsfehler:", err.message));
  mqttClient.on("message", createMessageHandler({ notifier }));

  // ── HTTP-Server ────────────────────────────────────────────────
  const app = createApp({ config, mqttClient });
  const server = app.listen(config.port, () =>
    console.log(`✅ Server läuft auf Port ${config.port}`),
  );

  // ── Sauber herunterfahren (Docker / Render senden SIGTERM) ─────
  const shutdown = (signal) => {
    console.log(`\n${signal} empfangen – fahre herunter...`);
    server.close(async () => {
      mqttClient.end();
      await mongoose.disconnect();
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("❌ Start fehlgeschlagen:", err.message);
  process.exit(1);
});
