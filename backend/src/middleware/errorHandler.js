"use strict";

/**
 * Hilfsfunktion: fängt Fehler aus async-Routen ab und leitet sie an den
 * zentralen Error-Handler weiter.
 */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function notFoundHandler(req, res) {
  res.status(404).json({ error: "Route nicht gefunden" });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Ungültiges JSON im Request-Body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Ungültiges JSON" });
  }
  // Ungültige MongoDB-ID (z. B. /api/history/abc)
  if (err.name === "CastError") {
    return res.status(400).json({ error: "Ungültige ID" });
  }

  console.error("❌ Unerwarteter Fehler:", err);
  // Interne Details nicht an den Client weitergeben
  res.status(500).json({ success: false, error: "Interner Serverfehler" });
}

module.exports = { asyncHandler, notFoundHandler, errorHandler };
