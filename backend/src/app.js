"use strict";

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");

const { createAuthMiddleware } = require("./middleware/auth");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { createNotifier } = require("./mqtt/notify");
const { createAuthRouter } = require("./routes/auth.routes");
const { createUsersRouter } = require("./routes/users.routes");
const { createChatsRouter, createHistoryRouter } = require("./routes/chats.routes");

/**
 * Baut die Express-App zusammen. Datenbank- und MQTT-Verbindung werden
 * von außen übergeben, damit die App in Tests ohne Infrastruktur läuft.
 */
function createApp({ config, mqttClient = null }) {
  const app = express();
  const authenticateToken = createAuthMiddleware(config.jwtSecret);
  const notifier = createNotifier(mqttClient);

  app.set("trust proxy", config.trustProxy);
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      methods: ["GET", "POST", "PUT", "DELETE"],
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));

  // ── Health-Check (z. B. für Render / Docker) ───────────────────
  app.get("/api/health", (req, res) => {
    const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];
    res.json({
      status: "ok",
      uptime: Math.round(process.uptime()),
      database: dbStates[mongoose.connection.readyState] || "unknown",
      mqtt: mqttClient?.connected ? "connected" : "disconnected",
    });
  });

  app.get("/favicon.ico", (req, res) => res.status(204).end());

  // ── API-Routen ─────────────────────────────────────────────────
  app.use("/api", createAuthRouter({ config, authenticateToken }));
  app.use("/api/users", createUsersRouter({ authenticateToken }));
  app.use("/api/chats", createChatsRouter({ authenticateToken, notifier }));
  app.use("/api/history", createHistoryRouter({ authenticateToken }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
