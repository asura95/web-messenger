"use strict";

/**
 * Löscht ALLE Nachrichten aus der Datenbank (nur für die lokale Entwicklung!).
 *
 * Aufruf: npm run db:reset -- --yes
 */

require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const Message = require("../src/models/Message");

async function main() {
  if (!process.argv.includes("--yes")) {
    console.log("⚠️  Dieses Skript löscht alle Nachrichten. Zum Bestätigen mit --yes aufrufen.");
    process.exit(1);
  }
  if (process.env.NODE_ENV === "production") {
    console.error("❌ Abbruch: Reset ist in production nicht erlaubt.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/chat_app_db");
  const { deletedCount } = await Message.deleteMany({});
  console.log(`🗑️  ${deletedCount} Nachrichten gelöscht.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("❌ Fehler beim Löschen:", err);
  process.exit(1);
});
