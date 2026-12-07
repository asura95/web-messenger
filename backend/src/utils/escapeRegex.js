"use strict";

/**
 * Maskiert Sonderzeichen, damit Benutzereingaben sicher in einem
 * regulären Ausdruck verwendet werden können (verhindert Regex-Injection/ReDoS).
 */
function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = { escapeRegex };
