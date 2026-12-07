"use strict";

const jwt = require("jsonwebtoken");

/**
 * Prüft das JWT im Header "Authorization: Bearer <token>".
 * Bei Erfolg steht der Token-Inhalt in req.user ({ userId, displayName }).
 */
function createAuthMiddleware(jwtSecret) {
  return function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, jwtSecret, (err, payload) => {
      if (err) return res.sendStatus(403);
      req.user = payload;
      next();
    });
  };
}

function signToken(user, jwtSecret, expiresIn) {
  return jwt.sign({ userId: user.userId, displayName: user.displayName }, jwtSecret, { expiresIn });
}

module.exports = { createAuthMiddleware, signToken };
