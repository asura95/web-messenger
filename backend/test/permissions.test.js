"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const {
  canAddMembers,
  canRemoveMember,
  canAssignRole,
  canMuteMember,
  isValidMuteDuration,
  MUTE_MAX_MINUTES,
} = require("../src/utils/permissions");

describe("permissions", () => {
  describe("canAddMembers", () => {
    it("erlaubt founder und admin", () => {
      assert.equal(canAddMembers("founder"), true);
      assert.equal(canAddMembers("admin"), true);
    });

    it("verbietet moderator und member", () => {
      assert.equal(canAddMembers("moderator"), false);
      assert.equal(canAddMembers("member"), false);
      assert.equal(canAddMembers(undefined), false);
    });
  });

  describe("canRemoveMember", () => {
    it("founder darf admin, moderator und member entfernen", () => {
      for (const target of ["admin", "moderator", "member"]) {
        assert.equal(canRemoveMember("founder", target), true, target);
      }
    });

    it("admin darf keinen anderen admin oder founder entfernen", () => {
      assert.equal(canRemoveMember("admin", "admin"), false);
      assert.equal(canRemoveMember("admin", "founder"), false);
      assert.equal(canRemoveMember("admin", "member"), true);
    });

    it("moderator darf niemanden entfernen", () => {
      assert.equal(canRemoveMember("moderator", "member"), false);
    });
  });

  describe("canAssignRole", () => {
    it("founder darf admin, moderator und member vergeben", () => {
      assert.equal(canAssignRole("founder", "member", "admin"), true);
      assert.equal(canAssignRole("founder", "admin", "moderator"), true);
      assert.equal(canAssignRole("founder", "moderator", "member"), true);
    });

    it("admin darf nur moderator/member vergeben", () => {
      assert.equal(canAssignRole("admin", "member", "moderator"), true);
      assert.equal(canAssignRole("admin", "member", "admin"), false);
    });

    it("admin darf einen anderen admin nicht herabstufen", () => {
      assert.equal(canAssignRole("admin", "admin", "member"), false);
    });

    it("die founder-Rolle ist unveränderbar", () => {
      assert.equal(canAssignRole("founder", "member", "founder"), false);
      assert.equal(canAssignRole("founder", "founder", "member"), false);
    });

    it("lehnt unbekannte Rollen ab", () => {
      assert.equal(canAssignRole("founder", "member", "superuser"), false);
      assert.equal(canAssignRole("founder", "member", undefined), false);
    });

    it("moderator und member dürfen nichts vergeben", () => {
      assert.equal(canAssignRole("moderator", "member", "member"), false);
      assert.equal(canAssignRole("member", "member", "moderator"), false);
    });
  });

  describe("canMuteMember", () => {
    it("höherer Rang darf niedrigeren muten", () => {
      assert.equal(canMuteMember("founder", "admin"), true);
      assert.equal(canMuteMember("admin", "moderator"), true);
      assert.equal(canMuteMember("moderator", "member"), true);
    });

    it("gleicher oder niedrigerer Rang darf nicht muten", () => {
      assert.equal(canMuteMember("admin", "admin"), false);
      assert.equal(canMuteMember("member", "moderator"), false);
      assert.equal(canMuteMember("member", "member"), false);
    });
  });

  describe("isValidMuteDuration", () => {
    it("akzeptiert ganze Minuten im erlaubten Bereich", () => {
      for (const minutes of [1, 5, 15, 30, 60, MUTE_MAX_MINUTES]) {
        assert.equal(isValidMuteDuration(minutes), true, String(minutes));
      }
    });

    it("lehnt ungültige Werte ab", () => {
      for (const minutes of [0, -5, 1.5, NaN, MUTE_MAX_MINUTES + 1, "15", undefined]) {
        assert.equal(isValidMuteDuration(minutes), false, String(minutes));
      }
    });
  });
});
