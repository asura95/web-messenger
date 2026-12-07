"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { escapeRegex } = require("../src/utils/escapeRegex");
const { findMember, memberUserId, isActiveMember } = require("../src/utils/chatMembers");
const { loadConfig, assertConfig, parseList } = require("../src/config");

describe("escapeRegex", () => {
  it("maskiert alle Regex-Sonderzeichen", () => {
    const input = ".*+?^${}()|[]\\";
    const regex = new RegExp(`^${escapeRegex(input)}$`);
    assert.equal(regex.test(input), true);
    assert.equal(regex.test("abc"), false);
  });

  it("lässt normalen Text unverändert", () => {
    assert.equal(escapeRegex("max.mustermann"), "max\\.mustermann");
    assert.equal(escapeRegex("Anna"), "Anna");
  });
});

describe("chatMembers", () => {
  const chat = {
    members: [
      { user: "aaa", role: "founder" },
      { user: { _id: "bbb", displayName: "Bob" }, role: "member", leftAt: new Date() },
    ],
  };

  it("findet Mitglieder mit und ohne populate()", () => {
    assert.equal(findMember(chat, "aaa").role, "founder");
    assert.equal(findMember(chat, "bbb").role, "member");
    assert.equal(findMember(chat, "ccc"), undefined);
  });

  it("liefert die User-ID als String", () => {
    assert.equal(memberUserId(chat.members[1]), "bbb");
    assert.equal(memberUserId({ user: null }), null);
  });

  it("erkennt ausgetretene Mitglieder", () => {
    assert.equal(isActiveMember(chat.members[0]), true);
    assert.equal(isActiveMember(chat.members[1]), false);
  });
});

describe("config", () => {
  it("nutzt sinnvolle Standardwerte", () => {
    const config = loadConfig({});
    assert.equal(config.port, 3000);
    assert.equal(config.jwtExpiresIn, "7d");
    assert.ok(config.corsOrigins.includes("http://localhost:3000"));
  });

  it("liest CORS_ORIGINS als kommagetrennte Liste", () => {
    assert.deepEqual(parseList(" https://a.de, https://b.de ,", []), [
      "https://a.de",
      "https://b.de",
    ]);
  });

  it("bricht ohne JWT_SECRET ab", () => {
    assert.throws(() => assertConfig(loadConfig({})), /JWT_SECRET/);
    assert.doesNotThrow(() => assertConfig(loadConfig({ JWT_SECRET: "x" })));
  });
});
