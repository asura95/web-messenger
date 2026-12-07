"use strict";

const express = require("express");

const User = require("../models/User");
const { asyncHandler } = require("../middleware/errorHandler");
const { escapeRegex } = require("../utils/escapeRegex");

const MAX_QUERY_LENGTH = 100;

function createUsersRouter({ authenticateToken }) {
  const router = express.Router();

  // ── Kontaktsuche (E-Mail exakt, Telefon exakt oder Name teilweise) ──
  router.get(
    "/search",
    authenticateToken,
    asyncHandler(async (req, res) => {
      const { query } = req.query;
      if (!query || typeof query !== "string") {
        return res.status(400).json({ error: "Suchbegriff fehlt" });
      }
      if (query.length > MAX_QUERY_LENGTH) {
        return res.status(400).json({ error: "Suchbegriff ist zu lang" });
      }

      const safe = escapeRegex(query.trim());
      const user = await User.findOne({
        $and: [
          { _id: { $ne: req.user.userId } },
          {
            $or: [
              { mail: { $regex: new RegExp(`^${safe}$`, "i") } },
              { phone: query.trim() },
              { displayName: { $regex: new RegExp(safe, "i") } },
            ],
          },
        ],
      }).select("displayName mail phone _id");

      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: "Keinen passenden Nutzer gefunden." });
      }

      res.json({ success: true, user });
    }),
  );

  return router;
}

module.exports = { createUsersRouter };
