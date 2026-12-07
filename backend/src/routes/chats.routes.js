"use strict";

const express = require("express");
const mongoose = require("mongoose");

const User = require("../models/User");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const { asyncHandler } = require("../middleware/errorHandler");
const { findMember } = require("../utils/chatMembers");
const {
  canAddMembers,
  canRemoveMember,
  canAssignRole,
  canMuteMember,
  isValidMuteDuration,
  MUTE_MAX_MINUTES,
} = require("../utils/permissions");

const isId = (value) => typeof value === "string" && mongoose.isValidObjectId(value);

function validateChatId(req, res, next, chatId) {
  if (!isId(chatId)) return res.status(400).json({ error: "Ungültige Chat-ID" });
  next();
}

/** Verlauf eines Chats – nur für Mitglieder, ab dem letzten "Löschen" (clearedAt). */
const getHistory = asyncHandler(async (req, res) => {
  const { chatId } = req.params;
  const chat = await Chat.findById(chatId);
  if (!chat) return res.status(404).json({ error: "Chat nicht gefunden" });

  const meinEintrag = findMember(chat, req.user.userId);
  if (!meinEintrag) return res.status(403).json({ error: "Kein Zugriff" });

  const filter = { chatId };
  if (meinEintrag.clearedAt) {
    filter.timestamp = { $gt: meinEintrag.clearedAt };
  }

  const verlauf = await Message.find(filter).sort({ index: 1 });
  res.json(verlauf);
});

/** Router für /api/history/:chatId (vom Frontend verwendet). */
function createHistoryRouter({ authenticateToken }) {
  const router = express.Router();
  router.use(authenticateToken);
  router.param("chatId", validateChatId);
  router.get("/:chatId", getHistory);
  return router;
}

function createChatsRouter({ authenticateToken, notifier }) {
  const router = express.Router();
  router.use(authenticateToken);

  // Prüft :chatId für alle Routen mit diesem Parameter
  router.param("chatId", validateChatId);

  // ── Privaten Chat starten oder reaktivieren ────────────────────
  router.post(
    "/get-or-create",
    asyncHandler(async (req, res) => {
      const { partnerId } = req.body || {};
      const meinId = req.user.userId;
      if (!partnerId) return res.status(400).json({ error: "Partner-ID fehlt" });
      if (!isId(partnerId)) return res.status(400).json({ error: "Ungültige Partner-ID" });
      if (partnerId === meinId.toString()) {
        return res.status(400).json({ error: "Du kannst keinen Chat mit dir selbst starten" });
      }

      let chat = await Chat.findOne({
        type: "private",
        "members.user": { $all: [meinId, partnerId] },
      });

      if (!chat) {
        chat = new Chat({
          type: "private",
          members: [{ user: meinId }, { user: partnerId }],
        });
        await chat.save();
      } else {
        // Falls ich den Chat gelöscht hatte: clearedAt zurücksetzen
        const meinEintrag = findMember(chat, meinId);
        if (meinEintrag && meinEintrag.clearedAt) {
          meinEintrag.clearedAt = null;
          await chat.save();
        }
      }

      res.json({ success: true, chatId: chat._id });
    }),
  );

  // ── Gruppe erstellen ───────────────────────────────────────────
  router.post(
    "/create-group",
    asyncHandler(async (req, res) => {
      const { groupName, memberIds } = req.body || {};
      const meinId = req.user.userId.toString();

      if (!groupName || !Array.isArray(memberIds) || memberIds.length === 0) {
        return res.status(400).json({ error: "Gruppenname und Mitglieder fehlen!" });
      }
      if (!memberIds.every(isId)) {
        return res.status(400).json({ error: "Ungültige Mitglieds-ID" });
      }

      const alleIds = [...new Set([...memberIds, meinId])];

      const neueGruppe = new Chat({
        type: "group",
        groupName: String(groupName).trim(),
        adminId: meinId,
        members: alleIds.map((id) => ({
          user: id,
          role: id === meinId ? "founder" : "member",
        })),
      });
      await neueGruppe.save();

      const mitglieder = await User.find({ _id: { $in: alleIds } });
      mitglieder.forEach((user) => notifier.refreshChats(user.displayName));

      res.json({ success: true, chatId: neueGruppe._id, groupName: neueGruppe.groupName });
    }),
  );

  // ── Alle eigenen Chats auflisten ───────────────────────────────
  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const meinId = req.user.userId;

      const chats = await Chat.find({ "members.user": meinId })
        .populate("members.user", "displayName mail phone")
        .sort({ createdAt: -1 });

      const result = await Promise.all(
        chats.map(async (chat) => {
          const meinEintrag = findMember(chat, meinId);
          if (!meinEintrag) return null;

          // clearedAt gesetzt → nur anzeigen, wenn es danach neue Nachrichten gibt
          if (meinEintrag.clearedAt) {
            const neueNachrichten = await Message.countDocuments({
              chatId: chat._id,
              timestamp: { $gt: meinEintrag.clearedAt },
            });
            if (neueNachrichten === 0) return null;

            // Person kann wieder mitmachen
            meinEintrag.clearedAt = null;
            meinEintrag.leftAt = null;
            await chat.save();
          }

          const obj = chat.toObject();
          // Mitglieder ohne (gelöschten) User-Datensatz herausfiltern
          obj.members = obj.members.filter((m) => m.user);
          return { ...obj, ichBinAusgetreten: Boolean(meinEintrag.leftAt) };
        }),
      );

      res.json(result.filter(Boolean));
    }),
  );

  // ── Chat-Verlauf laden ─────────────────────────────────────────
  router.get("/:chatId/history", getHistory);

  // ── Gruppeninfo: Mitgliederliste mit Rollen ────────────────────
  router.get(
    "/:chatId/members",
    asyncHandler(async (req, res) => {
      const chat = await Chat.findById(req.params.chatId).populate(
        "members.user",
        "displayName mail phone",
      );
      if (!chat) return res.status(404).json({ error: "Chat nicht gefunden" });
      if (!findMember(chat, req.user.userId)) {
        return res.status(403).json({ error: "Kein Zugriff" });
      }

      const mitglieder = chat.members
        .filter((m) => !m.leftAt && m.user)
        .map((m) => ({
          userId: m.user._id,
          name: m.user.displayName,
          mail: m.user.mail || null,
          phone: m.user.phone || null,
          role: m.role || "member",
          mutedUntil: m.mutedUntil || null,
        }));

      res.json({ success: true, members: mitglieder });
    }),
  );

  // ── Mitglied hinzufügen ────────────────────────────────────────
  router.post(
    "/:chatId/members/add",
    asyncHandler(async (req, res) => {
      const { userId } = req.body || {};
      if (!isId(userId)) return res.status(400).json({ error: "Ungültige User-ID" });

      const chat = await Chat.findById(req.params.chatId);
      if (!chat) return res.status(404).json({ error: "Chat nicht gefunden" });

      const ichSelbst = findMember(chat, req.user.userId);
      if (!ichSelbst) return res.status(403).json({ error: "Kein Zugriff" });
      if (!canAddMembers(ichSelbst.role)) {
        return res.status(403).json({ error: "Keine Berechtigung" });
      }

      const neuerUser = await User.findById(userId);
      if (!neuerUser) return res.status(404).json({ error: "User nicht gefunden" });

      const bereitsIn = findMember(chat, userId);
      if (bereitsIn && !bereitsIn.leftAt) {
        return res.status(400).json({ error: "Person ist bereits in der Gruppe" });
      }

      if (bereitsIn) {
        // Wieder hinzufügen
        bereitsIn.leftAt = null;
        bereitsIn.clearedAt = null;
      } else {
        chat.members.push({ user: userId, role: "member" });
      }
      await chat.save();

      notifier.refreshChats(neuerUser.displayName);
      res.json({ success: true });
    }),
  );

  // ── Mitglied entfernen ─────────────────────────────────────────
  router.post(
    "/:chatId/members/remove",
    asyncHandler(async (req, res) => {
      const { userId } = req.body || {};
      if (!isId(userId)) return res.status(400).json({ error: "Ungültige User-ID" });

      const chat = await Chat.findById(req.params.chatId).populate("members.user", "displayName");
      if (!chat) return res.status(404).json({ error: "Chat nicht gefunden" });

      const ichSelbst = findMember(chat, req.user.userId);
      const ziel = findMember(chat, userId);
      if (!ichSelbst || !ziel) return res.status(404).json({ error: "Mitglied nicht gefunden" });

      if (!canRemoveMember(ichSelbst.role, ziel.role)) {
        return res.status(403).json({ error: "Keine Berechtigung, diese Person zu entfernen" });
      }

      ziel.leftAt = new Date();
      ziel.clearedAt = new Date();
      await chat.save();

      notifier.refreshChats(ziel.user.displayName);
      res.json({ success: true });
    }),
  );

  // ── Rolle vergeben ─────────────────────────────────────────────
  router.post(
    "/:chatId/members/role",
    asyncHandler(async (req, res) => {
      const { userId, newRole } = req.body || {};
      if (!isId(userId)) return res.status(400).json({ error: "Ungültige User-ID" });

      const chat = await Chat.findById(req.params.chatId);
      if (!chat) return res.status(404).json({ error: "Chat nicht gefunden" });

      const ichSelbst = findMember(chat, req.user.userId);
      const ziel = findMember(chat, userId);
      if (!ichSelbst || !ziel) return res.status(404).json({ error: "Mitglied nicht gefunden" });

      if (ziel.role === "founder" || newRole === "founder") {
        return res.status(403).json({ error: "Founder-Rolle ist unveränderbar" });
      }
      if (!canAssignRole(ichSelbst.role, ziel.role, newRole)) {
        return res.status(403).json({ error: "Keine Berechtigung für diese Rolle" });
      }

      ziel.role = newRole;
      await chat.save();
      res.json({ success: true, newRole });
    }),
  );

  // ── Mitglied muten ─────────────────────────────────────────────
  router.post(
    "/:chatId/members/mute",
    asyncHandler(async (req, res) => {
      const { userId } = req.body || {};
      const minutes = Number(req.body?.minutes);
      if (!isId(userId)) return res.status(400).json({ error: "Ungültige User-ID" });
      if (!isValidMuteDuration(minutes)) {
        return res.status(400).json({
          error: `Mute-Dauer muss eine ganze Zahl zwischen 1 und ${MUTE_MAX_MINUTES} Minuten sein`,
        });
      }

      const chat = await Chat.findById(req.params.chatId).populate("members.user", "displayName");
      if (!chat) return res.status(404).json({ error: "Chat nicht gefunden" });

      const ichSelbst = findMember(chat, req.user.userId);
      const ziel = findMember(chat, userId);
      if (!ichSelbst || !ziel) return res.status(404).json({ error: "Mitglied nicht gefunden" });

      if (!canMuteMember(ichSelbst.role, ziel.role)) {
        return res.status(403).json({ error: "Keine Berechtigung, diese Person zu muten" });
      }

      const mutedUntil = new Date(Date.now() + minutes * 60 * 1000);
      ziel.mutedUntil = mutedUntil;
      await chat.save();

      notifier.muted(ziel.user.displayName, chat._id, mutedUntil);
      res.json({ success: true, mutedUntil });
    }),
  );

  // ── Chat verlassen oder löschen ────────────────────────────────
  router.delete(
    "/:chatId",
    asyncHandler(async (req, res) => {
      const { action } = req.query;

      const chat = await Chat.findById(req.params.chatId).populate("members.user", "displayName");
      if (!chat) return res.status(404).json({ error: "Chat nicht gefunden" });

      const meinEintrag = findMember(chat, req.user.userId);
      if (!meinEintrag) return res.status(403).json({ error: "Kein Zugriff" });

      if (chat.type === "private") {
        // Privat: Verlauf ausblenden, taucht bei neuer Nachricht wieder auf
        meinEintrag.clearedAt = new Date();
      } else if (action === "leave") {
        // Verlassen: Verlauf bleibt sichtbar, keine neuen Nachrichten mehr
        meinEintrag.leftAt = new Date();
      } else if (action === "delete") {
        // Löschen: Verlauf ausblenden + austreten
        meinEintrag.leftAt = meinEintrag.leftAt || new Date();
        meinEintrag.clearedAt = new Date();
      } else {
        return res.status(400).json({ error: "Ungültige Aktion." });
      }

      await chat.save();

      chat.members.forEach((member) => notifier.refreshChats(member.user?.displayName));
      res.json({ success: true });
    }),
  );

  return router;
}

module.exports = { createChatsRouter, createHistoryRouter };
