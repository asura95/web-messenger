"use strict";

/**
 * Kleine Hilfsfunktionen für MQTT-Benachrichtigungen an Clients.
 * Jeder Client abonniert "chat/updates/<displayName>".
 */
function createNotifier(mqttClient) {
  function publish(displayName, payload) {
    if (!mqttClient || !displayName) return;
    mqttClient.publish(`chat/updates/${displayName}`, JSON.stringify(payload));
  }

  return {
    refreshChats(displayName) {
      publish(displayName, { action: "refresh_chats" });
    },
    muted(displayName, chatId, mutedUntil) {
      publish(displayName, { action: "muted", chatId, mutedUntil });
    },
  };
}

module.exports = { createNotifier };
