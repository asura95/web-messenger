"use strict";

const mongoose = require("mongoose");

const User = require("../models/User");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const { findMember } = require("../utils/chatMembers");

const ROOM_TOPIC_PREFIX = "chat/rooms/";

/**
 * Liest die Chat-ID aus einem Topic wie "chat/rooms/<chatId>".
 * Gibt null zurück, wenn das Topic nicht passt oder die ID ungültig ist.
 */
function parseRoomTopic(topic) {
  if (typeof topic !== "string" || !topic.startsWith(ROOM_TOPIC_PREFIX)) return null;
  const chatId = topic.slice(ROOM_TOPIC_PREFIX.length);
  if (chatId.includes("/") || !mongoose.isValidObjectId(chatId)) return null;
  return chatId;
}

/**
 * Prüft und normalisiert eine eingehende Chat-Nachricht.
 * Der Inhalt ist bereits clientseitig verschlüsselt und wird unverändert gespeichert.
 */
function parsePayload(buffer) {
  let data;
  try {
    data = JSON.parse(buffer.toString());
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  if (typeof data.sender !== "string" || !data.sender) return null;
  if (typeof data.content !== "string" || !data.content) return null;

  const rawTime = data.timeStamp || data.timestamp || Date.now();
  const timestamp = new Date(rawTime);

  return {
    sender: data.sender,
    content: data.content,
    index: Number.isInteger(data.index) && data.index > 0 ? data.index : null,
    timestamp: Number.isNaN(timestamp.getTime()) ? new Date() : timestamp,
  };
}

/**
 * Erzeugt den Handler für eingehende MQTT-Nachrichten:
 * speichert sie in MongoDB und benachrichtigt alle Mitglieder.
 */
function createMessageHandler({ notifier, logger = console }) {
  return async function handleMessage(topic, buffer) {
    const chatId = parseRoomTopic(topic);
    if (!chatId) return;

    const data = parsePayload(buffer);
    if (!data) {
      logger.warn(`⚠️  Ungültige Nachricht auf ${topic} verworfen`);
      return;
    }

    try {
      const chat = await Chat.findById(chatId).populate("members.user", "displayName");
      if (!chat) return;

      const absender = await User.findOne({ displayName: data.sender });
      const eintrag = absender && findMember(chat, absender._id);

      // Nur aktive Mitglieder dürfen schreiben
      if (!eintrag || eintrag.leftAt) {
        logger.warn(`🚫 ${data.sender} ist kein aktives Mitglied von ${chatId}`);
        return;
      }
      if (eintrag.mutedUntil && eintrag.mutedUntil > new Date()) {
        logger.log(`🔇 ${data.sender} ist gemutet, Nachricht verworfen`);
        return;
      }

      const index = data.index ?? (await Message.countDocuments({ chatId })) + 1;

      await Message.create({
        chatId,
        senderId: absender._id,
        name: absender.displayName,
        content: data.content,
        index,
        timestamp: data.timestamp,
      });

      // Alle Mitglieder benachrichtigen, damit ausgeblendete Chats wieder auftauchen
      chat.members.forEach((member) => notifier.refreshChats(member.user?.displayName));
    } catch (err) {
      logger.error("❌ Fehler beim Speichern der Nachricht:", err);
    }
  };
}

module.exports = { createMessageHandler, parseRoomTopic, parsePayload };
