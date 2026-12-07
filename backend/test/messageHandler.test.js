"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { parseRoomTopic, parsePayload } = require("../src/mqtt/messageHandler");

const VALID_ID = "507f1f77bcf86cd799439011";

describe("parseRoomTopic", () => {
  it("liest die Chat-ID aus dem Topic", () => {
    assert.equal(parseRoomTopic(`chat/rooms/${VALID_ID}`), VALID_ID);
  });

  it("ignoriert fremde oder ungültige Topics", () => {
    assert.equal(parseRoomTopic(`chat/updates/${VALID_ID}`), null);
    assert.equal(parseRoomTopic("chat/rooms/keine-id"), null);
    assert.equal(parseRoomTopic(`chat/rooms/${VALID_ID}/extra`), null);
    assert.equal(parseRoomTopic(undefined), null);
  });
});

describe("parsePayload", () => {
  const encode = (obj) => Buffer.from(JSON.stringify(obj));

  it("übernimmt gültige Nachrichten", () => {
    const result = parsePayload(
      encode({ sender: "Anna", content: "U2FsdGVkX1...", index: 3, timeStamp: 1700000000000 }),
    );
    assert.equal(result.sender, "Anna");
    assert.equal(result.index, 3);
    assert.equal(result.timestamp.getTime(), 1700000000000);
  });

  it("setzt index auf null, wenn er fehlt oder ungültig ist", () => {
    assert.equal(parsePayload(encode({ sender: "A", content: "x" })).index, null);
    assert.equal(parsePayload(encode({ sender: "A", content: "x", index: -1 })).index, null);
  });

  it("ersetzt einen ungültigen Zeitstempel durch die aktuelle Zeit", () => {
    const result = parsePayload(encode({ sender: "A", content: "x", timestamp: "kaputt" }));
    assert.ok(Math.abs(result.timestamp.getTime() - Date.now()) < 5000);
  });

  it("verwirft kaputte oder unvollständige Nachrichten", () => {
    assert.equal(parsePayload(Buffer.from("kein json")), null);
    assert.equal(parsePayload(encode({ content: "ohne Absender" })), null);
    assert.equal(parsePayload(encode({ sender: "A" })), null);
    assert.equal(parsePayload(encode(null)), null);
  });
});
