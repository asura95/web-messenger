"use strict";

/**
 * Rollen- und Rechtelogik für Gruppenchats.
 *
 * Rangfolge: founder > admin > moderator > member
 * Die Funktionen sind bewusst "pure" (ohne Datenbankzugriff),
 * damit sie isoliert getestet werden können.
 */

const ROLES = Object.freeze(["founder", "admin", "moderator", "member"]);

const ROLE_RANK = Object.freeze({
  founder: 4,
  admin: 3,
  moderator: 2,
  member: 1,
});

// Welche Rolle darf welche Rollen vergeben?
const ASSIGNABLE_ROLES = Object.freeze({
  founder: ["admin", "moderator", "member"],
  admin: ["moderator", "member"],
  moderator: [],
  member: [],
});

const MUTE_MIN_MINUTES = 1;
const MUTE_MAX_MINUTES = 7 * 24 * 60; // eine Woche

function rankOf(role) {
  return ROLE_RANK[role] || ROLE_RANK.member;
}

function outranks(actorRole, targetRole) {
  return rankOf(actorRole) > rankOf(targetRole);
}

/** Nur founder und admin dürfen Mitglieder hinzufügen. */
function canAddMembers(actorRole) {
  return ["founder", "admin"].includes(actorRole);
}

/** Entfernen: founder/admin und nur Personen mit niedrigerem Rang. */
function canRemoveMember(actorRole, targetRole) {
  return canAddMembers(actorRole) && outranks(actorRole, targetRole);
}

/**
 * Rolle vergeben:
 * - die neue Rolle muss für den Akteur vergebbar sein
 * - die Founder-Rolle ist unveränderbar
 * - man kann nur Personen mit niedrigerem Rang ändern
 */
function canAssignRole(actorRole, targetRole, newRole) {
  if (!ROLES.includes(newRole)) return false;
  if (newRole === "founder" || targetRole === "founder") return false;
  const allowed = ASSIGNABLE_ROLES[actorRole] || [];
  return allowed.includes(newRole) && outranks(actorRole, targetRole);
}

/** Muten: nur Personen mit niedrigerem Rang; Moderatoren nur normale Mitglieder. */
function canMuteMember(actorRole, targetRole) {
  if (!outranks(actorRole, targetRole)) return false;
  if (actorRole === "moderator" && targetRole !== "member") return false;
  return true;
}

function isValidMuteDuration(minutes) {
  return Number.isInteger(minutes) && minutes >= MUTE_MIN_MINUTES && minutes <= MUTE_MAX_MINUTES;
}

module.exports = {
  ROLES,
  ROLE_RANK,
  MUTE_MAX_MINUTES,
  canAddMembers,
  canRemoveMember,
  canAssignRole,
  canMuteMember,
  isValidMuteDuration,
};
