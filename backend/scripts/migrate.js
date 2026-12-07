"use strict";

/**
 * Einmalige Datenmigration:
 * 1. Alte Chats mit "members: [ObjectId]" → neues Format "members: [{ user, ... }]"
 * 2. Gruppen ohne Rollen → erstes Mitglied wird "founder", alle anderen "member"
 *
 * Aufruf: npm run migrate   (liest MONGO_URI aus backend/.env)
 */

require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");

async function migrateMemberFormat(db) {
  const chats = await db.collection("chats").find({}).toArray();

  for (const chat of chats) {
    if (chat.members.length === 0 || chat.members[0]?.user) {
      console.log(`Chat ${chat._id} bereits migriert, übersprungen.`);
      continue;
    }

    const neueMitglieder = chat.members.map((id) => ({
      user: id,
      joinedAt: chat.joinedAt || new Date(),
      leftAt: chat.leftAt || null,
      clearedAt: chat.clearedAt || null,
    }));

    await db
      .collection("chats")
      .updateOne({ _id: chat._id }, { $set: { members: neueMitglieder } });
    console.log(`✅ Chat ${chat._id} migriert`);
  }
}

async function migrateGroupRoles(db) {
  const chatsOhneRollen = await db
    .collection("chats")
    .find({ type: "group", "members.role": { $exists: false } })
    .toArray();

  for (const chat of chatsOhneRollen) {
    const neueMitglieder = chat.members.map((m, index) => ({
      ...m,
      role: index === 0 ? "founder" : "member",
    }));

    await db
      .collection("chats")
      .updateOne({ _id: chat._id }, { $set: { members: neueMitglieder } });
    console.log(`✅ Rollen für Gruppe ${chat._id} gesetzt`);
  }
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/chat_app_db");
  const db = mongoose.connection.db;

  await migrateMemberFormat(db);
  await migrateGroupRoles(db);

  console.log("✅ Migration abgeschlossen!");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("❌ Migration fehlgeschlagen:", err);
  process.exit(1);
});
