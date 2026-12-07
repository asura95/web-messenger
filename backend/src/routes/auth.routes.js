"use strict";

const express = require("express");
const bcrypt = require("bcrypt");
const rateLimit = require("express-rate-limit");

const User = require("../models/User");
const { signToken } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");

const BCRYPT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 6;

function createAuthRouter({ config, authenticateToken }) {
  const router = express.Router();

  // Schutz gegen Brute-Force auf Login und Registrierung
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: config.authRateLimit ?? 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Zu viele Versuche. Bitte später erneut probieren.",
      error: "Zu viele Versuche. Bitte später erneut probieren.",
    },
  });

  // ── Token erneuern ─────────────────────────────────────────────
  router.get("/refresh-token", authenticateToken, (req, res) => {
    const token = signToken(req.user, config.jwtSecret, config.jwtExpiresIn);
    res.json({ success: true, token });
  });

  // ── Login (per E-Mail oder Telefonnummer) ──────────────────────
  router.post(
    "/login",
    authLimiter,
    asyncHandler(async (req, res) => {
      const { kontakt, password } = req.body || {};
      if (typeof kontakt !== "string" || typeof password !== "string" || !kontakt || !password) {
        return res
          .status(400)
          .json({ success: false, message: "Kontakt und Passwort sind erforderlich!" });
      }

      const suchTyp = kontakt.includes("@") ? "email" : "phone";
      const ich =
        suchTyp === "email"
          ? await User.findOne({ mail: kontakt })
          : await User.findOne({ phone: kontakt });

      if (!ich) {
        return res.status(404).json({
          success: false,
          message:
            suchTyp === "email"
              ? "Diese E-Mail-Adresse ist nicht registriert!"
              : "Diese Telefonnummer ist nicht registriert!",
        });
      }

      const passwordCorrect = await bcrypt.compare(password, ich.password);
      if (!passwordCorrect) {
        return res.status(401).json({ success: false, message: "Das Passwort ist falsch!" });
      }

      const token = signToken(
        { userId: ich._id, displayName: ich.displayName },
        config.jwtSecret,
        config.jwtExpiresIn,
      );

      const { password: _password, ...userWithoutPassword } = ich.toObject();
      res.json({ success: true, user: userWithoutPassword, token });
    }),
  );

  // ── Registrieren ───────────────────────────────────────────────
  router.post(
    "/register",
    authLimiter,
    asyncHandler(async (req, res) => {
      const { displayName, mail, phone, password, publicKey } = req.body || {};

      if (!displayName || !mail || !password || !publicKey) {
        return res.status(400).json({
          success: false,
          error: "Name, E-Mail, Passwort und Public Key sind erforderlich!",
        });
      }
      if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
        return res.status(400).json({
          success: false,
          error: `Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.`,
        });
      }

      const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const newUser = new User({
        displayName: String(displayName).trim(),
        mail: String(mail).trim(),
        // leere Telefonnummer nicht speichern (sonst Konflikt mit dem Unique-Index)
        phone: phone ? String(phone).trim() : undefined,
        password: hashedPassword,
        publicKey,
      });

      try {
        await newUser.save();
      } catch (err) {
        if (err.code === 11000) {
          return res.status(409).json({
            success: false,
            error: "E-Mail-Adresse oder Telefonnummer ist bereits registriert.",
          });
        }
        throw err;
      }

      res.status(201).json({ success: true, message: "User erfolgreich registriert" });
    }),
  );

  return router;
}

module.exports = { createAuthRouter, MIN_PASSWORD_LENGTH };
