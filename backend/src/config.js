"use strict";

/**
 * Zentrale Konfiguration des Backends.
 * Alle Werte kommen aus Umgebungsvariablen (siehe backend/.env.example).
 */

const DEFAULT_CORS_ORIGINS = [
  "https://webmessenger-nine.vercel.app",
  "http://localhost:3000",
  "http://localhost:8080",
];

function parseList(value, fallback) {
  if (!value) return fallback;
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function loadConfig(env = process.env) {
  return {
    nodeEnv: env.NODE_ENV || "development",
    port: Number(env.PORT) || 3000,
    mongoUri: env.MONGO_URI || "mongodb://localhost:27017/chat_app_db",
    jwtSecret: env.JWT_SECRET,
    jwtExpiresIn: env.JWT_EXPIRES_IN || "7d",
    corsOrigins: parseList(env.CORS_ORIGINS, DEFAULT_CORS_ORIGINS),
    trustProxy: env.TRUST_PROXY !== undefined ? Number(env.TRUST_PROXY) : 1,
    mqtt: {
      url: env.MQTT_BROKER_URL || "mqtt://localhost:1883",
      username: env.MQTT_USER || undefined,
      password: env.MQTT_PASSWORD || undefined,
    },
  };
}

/**
 * Bricht den Start ab, wenn sicherheitsrelevante Werte fehlen.
 */
function assertConfig(config) {
  const missing = [];
  if (!config.jwtSecret) missing.push("JWT_SECRET");
  if (missing.length > 0) {
    throw new Error(
      `Fehlende Umgebungsvariablen: ${missing.join(", ")} – siehe backend/.env.example`,
    );
  }
}

module.exports = { loadConfig, assertConfig, parseList };
