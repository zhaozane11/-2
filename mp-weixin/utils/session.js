"use strict";
const common_vendor = require("../common/vendor.js");
const KEY_ACCESS_TOKEN = "access_token";
const KEY_REFRESH_TOKEN = "refresh_token";
const KEY_EXPIRES_AT = "token_expires_at";
const KEY_USER_INFO = "user_info";
const KEY_ACTIVE_MATCH_ID = "active_match_id";
function getAccessToken() {
  return common_vendor.index.getStorageSync(KEY_ACCESS_TOKEN) || "";
}
function getRefreshToken() {
  return common_vendor.index.getStorageSync(KEY_REFRESH_TOKEN) || "";
}
function setSession({ accessToken, refreshToken, expiresIn, user }) {
  if (accessToken)
    common_vendor.index.setStorageSync(KEY_ACCESS_TOKEN, accessToken);
  if (refreshToken)
    common_vendor.index.setStorageSync(KEY_REFRESH_TOKEN, refreshToken);
  if (Number(expiresIn) > 0) {
    common_vendor.index.setStorageSync(KEY_EXPIRES_AT, Date.now() + Number(expiresIn) * 1e3);
  }
  if (user)
    common_vendor.index.setStorageSync(KEY_USER_INFO, user);
}
function setUserInfo(user) {
  if (user) {
    common_vendor.index.setStorageSync(KEY_USER_INFO, user);
    return;
  }
  common_vendor.index.removeStorageSync(KEY_USER_INFO);
}
function clearSession() {
  common_vendor.index.removeStorageSync(KEY_ACCESS_TOKEN);
  common_vendor.index.removeStorageSync(KEY_REFRESH_TOKEN);
  common_vendor.index.removeStorageSync(KEY_EXPIRES_AT);
  common_vendor.index.removeStorageSync(KEY_USER_INFO);
  common_vendor.index.removeStorageSync(KEY_ACTIVE_MATCH_ID);
}
function getUserInfo() {
  return common_vendor.index.getStorageSync(KEY_USER_INFO) || null;
}
function setActiveMatchId(matchId) {
  if (matchId)
    common_vendor.index.setStorageSync(KEY_ACTIVE_MATCH_ID, matchId);
}
function getActiveMatchId() {
  return common_vendor.index.getStorageSync(KEY_ACTIVE_MATCH_ID) || "";
}
exports.clearSession = clearSession;
exports.getAccessToken = getAccessToken;
exports.getActiveMatchId = getActiveMatchId;
exports.getRefreshToken = getRefreshToken;
exports.getUserInfo = getUserInfo;
exports.setActiveMatchId = setActiveMatchId;
exports.setSession = setSession;
exports.setUserInfo = setUserInfo;
