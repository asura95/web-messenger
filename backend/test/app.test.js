"use strict";

/**
 * HTTP-Tests für die Express-App – ohne echte Datenbank.
 * Geprüft werden Authentifizierung, Eingabevalidierung und Fehlerbehandlung.
 * Datenbankabfragen schlagen hier sofort fehl (bufferCommands = false).
 */

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const { createApp } = require("../src/app");
const { loadConfig } = require("../src/config");

const JWT_SECRET = "test-secret";
const USER_ID = "507f1f77bcf86cd799439011";
const OTHER_ID = "507f191e810c19729de860ea";

const config = loadConfig({ JWT_SECRET, NODE_ENV: "test" });
const app = createApp({ config });

const token = jwt.sign({ userId: USER_ID, displayName: "Tester" }, JWT_SECRET, {
  expiresIn: "1h",
});
const auth = { Authorization: `Bearer ${token}` };

describe("Express-App", () => {
  let originalConsoleError;

  before(() => {
    mongoose.set("bufferCommands", false);
    originalConsoleError = console.error;
    console.error = () => {}; // erwartete Fehler-Logs in Tests ausblenden
  });

  after(() => {
    console.error = originalConsoleError;
  });

  describe("Allgemein", () => {
    it("GET /api/health liefert den Status", async () => {
      const res = await request(app).get("/api/health").expect(200);
      assert.equal(res.body.status, "ok");
      assert.equal(res.body.database, "disconnected");
      assert.equal(res.body.mqtt, "disconnected");
    });

    it("unbekannte Routen liefern 404 als JSON", async () => {
      const res = await request(app).get("/api/gibt-es-nicht").expect(404);
      assert.equal(res.body.error, "Route nicht gefunden");
    });

    it("ungültiges JSON liefert 400", async () => {
      await request(app)
        .post("/api/login")
        .set("Content-Type", "application/json")
        .send("{kaputt")
        .expect(400);
    });

    it("setzt Security-Header und keinen X-Powered-By-Header", async () => {
      const res = await request(app).get("/api/health");
      assert.equal(res.headers["x-powered-by"], undefined);
      assert.equal(res.headers["x-content-type-options"], "nosniff");
    });

    it("erlaubt CORS nur für konfigurierte Origins", async () => {
      const allowed = await request(app).get("/api/health").set("Origin", "http://localhost:3000");
      assert.equal(allowed.headers["access-control-allow-origin"], "http://localhost:3000");

      const blocked = await request(app).get("/api/health").set("Origin", "https://evil.example");
      assert.equal(blocked.headers["access-control-allow-origin"], undefined);
    });

    it("gibt bei Datenbankfehlern keine internen Details preis", async () => {
      const res = await request(app)
        .post("/api/login")
        .send({ kontakt: "a@b.de", password: "geheim123" })
        .expect(500);
      assert.equal(res.body.error, "Interner Serverfehler");
    });
  });

  describe("Authentifizierung", () => {
    it("ohne Token → 401", async () => {
      await request(app).get("/api/chats").expect(401);
      await request(app).get(`/api/history/${OTHER_ID}`).expect(401);
      await request(app).get("/api/users/search?query=x").expect(401);
    });

    it("mit ungültigem Token → 403", async () => {
      await request(app).get("/api/chats").set("Authorization", "Bearer falsch").expect(403);
    });

    it("mit Token signiert durch falsches Secret → 403", async () => {
      const fake = jwt.sign({ userId: USER_ID }, "anderes-secret");
      await request(app).get("/api/chats").set("Authorization", `Bearer ${fake}`).expect(403);
    });

    it("GET /api/refresh-token liefert ein neues gültiges Token", async () => {
      const res = await request(app).get("/api/refresh-token").set(auth).expect(200);
      const payload = jwt.verify(res.body.token, JWT_SECRET);
      assert.equal(payload.userId, USER_ID);
      assert.equal(payload.displayName, "Tester");
    });
  });

  describe("Validierung", () => {
    it("Login ohne Daten → 400", async () => {
      const res = await request(app).post("/api/login").send({}).expect(400);
      assert.equal(res.body.success, false);
    });

    it("Registrierung ohne Pflichtfelder → 400", async () => {
      const res = await request(app).post("/api/register").send({ mail: "a@b.de" }).expect(400);
      assert.match(res.body.error, /erforderlich/);
    });

    it("Registrierung mit zu kurzem Passwort → 400", async () => {
      const res = await request(app)
        .post("/api/register")
        .send({ displayName: "A", mail: "a@b.de", password: "123", publicKey: "k" })
        .expect(400);
      assert.match(res.body.error, /mindestens/);
    });

    it("Suche ohne Suchbegriff → 400", async () => {
      await request(app).get("/api/users/search").set(auth).expect(400);
    });

    it("Suche mit zu langem Suchbegriff → 400", async () => {
      await request(app)
        .get(`/api/users/search?query=${"a".repeat(101)}`)
        .set(auth)
        .expect(400);
    });

    it("ungültige Chat-ID → 400", async () => {
      await request(app).get("/api/history/abc").set(auth).expect(400);
      await request(app).get("/api/chats/abc/members").set(auth).expect(400);
      await request(app).delete("/api/chats/abc?action=leave").set(auth).expect(400);
    });

    it("Chat mit sich selbst → 400", async () => {
      await request(app)
        .post("/api/chats/get-or-create")
        .set(auth)
        .send({ partnerId: USER_ID })
        .expect(400);
    });

    it("Gruppe ohne Mitglieder → 400", async () => {
      await request(app)
        .post("/api/chats/create-group")
        .set(auth)
        .send({ groupName: "Team", memberIds: [] })
        .expect(400);
    });

    it("Gruppe mit ungültiger Mitglieds-ID → 400", async () => {
      await request(app)
        .post("/api/chats/create-group")
        .set(auth)
        .send({ groupName: "Team", memberIds: ["xyz"] })
        .expect(400);
    });

    it("Muten mit ungültiger Dauer → 400", async () => {
      await request(app)
        .post(`/api/chats/${OTHER_ID}/members/mute`)
        .set(auth)
        .send({ userId: OTHER_ID, minutes: 0 })
        .expect(400);
    });
  });
});
