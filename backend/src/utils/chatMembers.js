"use strict";

/**
 * Liefert die ID eines Mitglieds – egal ob "members.user" per populate()
 * aufgelöst wurde (Objekt) oder nur eine ObjectId ist.
 */
function memberUserId(member) {
  if (!member || !member.user) return null;
  return (member.user._id ?? member.user).toString();
}

function findMember(chat, userId) {
  if (!chat || !userId) return undefined;
  const id = userId.toString();
  return chat.members.find((m) => memberUserId(m) === id);
}

function isActiveMember(member) {
  return Boolean(member) && !member.leftAt;
}

module.exports = { memberUserId, findMember, isActiveMember };
