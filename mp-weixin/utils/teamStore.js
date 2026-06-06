"use strict";
const common_vendor = require("../common/vendor.js");
const KEY_HOME = "ff_team_home_v1";
const KEY_AWAY = "ff_team_away_v1";
const KEY_INDEX = "ff_team_index_v1";
function rand4() {
  return String(Math.floor(Math.random() * 1e4)).padStart(4, "0");
}
function isTeamId4(id) {
  return typeof id === "string" && /^\d{4}$/.test(id);
}
function makeTeamId4(existingIndex) {
  const index = existingIndex || (common_vendor.index.getStorageSync(KEY_INDEX) || {});
  for (let i = 0; i < 50; i++) {
    const id = rand4();
    if (!index[id])
      return id;
  }
  return rand4();
}
function makeId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}
function seedTeam(side) {
  const isHome = side === "home";
  return {
    id: makeTeamId4(),
    side,
    name: isHome ? "LIONS" : "RIVALS",
    coach: {
      id: makeId(isHome ? "HC_H" : "HC_A"),
      name: isHome ? "主教练" : "客队教练",
      role: "主教练 · 指挥员",
      active: true
    },
    players: [],
    updatedAt: Date.now()
  };
}
function normalizeTeamId(team, index) {
  if (!team)
    return team;
  if (isTeamId4(team.id))
    return team;
  const nextId = makeTeamId4(index);
  return { ...team, id: nextId };
}
function ensureTeamsSeeded() {
  const home = common_vendor.index.getStorageSync(KEY_HOME);
  const away = common_vendor.index.getStorageSync(KEY_AWAY);
  if (!home || !home.id)
    common_vendor.index.setStorageSync(KEY_HOME, seedTeam("home"));
  if (!away || !away.id)
    common_vendor.index.setStorageSync(KEY_AWAY, seedTeam("away"));
}
function setTeam(side, team) {
  const key = side === "away" ? KEY_AWAY : KEY_HOME;
  const index = common_vendor.index.getStorageSync(KEY_INDEX) || {};
  const normalized = normalizeTeamId(team, index);
  const next = { ...normalized, side, updatedAt: Date.now() };
  common_vendor.index.setStorageSync(key, next);
  if (next && next.id)
    index[next.id] = next;
  common_vendor.index.setStorageSync(KEY_INDEX, index);
  return next;
}
function getTeams() {
  ensureTeamsSeeded();
  return { home: common_vendor.index.getStorageSync(KEY_HOME), away: common_vendor.index.getStorageSync(KEY_AWAY) };
}
function findTeamById(id) {
  if (!id)
    return null;
  ensureTeamsSeeded();
  const index = common_vendor.index.getStorageSync(KEY_INDEX) || {};
  if (index[id])
    return index[id];
  const t1 = common_vendor.index.getStorageSync(KEY_HOME);
  const t2 = common_vendor.index.getStorageSync(KEY_AWAY);
  if (t1 && t1.id === id)
    return t1;
  if (t2 && t2.id === id)
    return t2;
  return null;
}
function rebuildTeamIndex() {
  ensureTeamsSeeded();
  const index = {};
  const t1 = common_vendor.index.getStorageSync(KEY_HOME);
  const t2 = common_vendor.index.getStorageSync(KEY_AWAY);
  const n1 = normalizeTeamId(t1, index);
  const n2 = normalizeTeamId(t2, index);
  if (n1 && n1.id)
    index[n1.id] = n1;
  if (n2 && n2.id)
    index[n2.id] = n2;
  if (n1 && (!t1 || n1.id !== t1.id))
    common_vendor.index.setStorageSync(KEY_HOME, n1);
  if (n2 && (!t2 || n2.id !== t2.id))
    common_vendor.index.setStorageSync(KEY_AWAY, n2);
  common_vendor.index.setStorageSync(KEY_INDEX, index);
}
exports.ensureTeamsSeeded = ensureTeamsSeeded;
exports.findTeamById = findTeamById;
exports.getTeams = getTeams;
exports.rebuildTeamIndex = rebuildTeamIndex;
exports.setTeam = setTeam;
