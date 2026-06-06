"use strict";
const api_http = require("./http.js");
const utils_session = require("../utils/session.js");
function apiLogin(payload) {
  return api_http.http.post("/auth/login", payload, false);
}
function apiLogout() {
  const refreshToken = utils_session.getRefreshToken();
  return api_http.http.post("/auth/logout", refreshToken ? { refreshToken } : {});
}
function apiSendSmsCode(payload) {
  return api_http.http.post("/auth/send-sms-code", payload, false);
}
function apiRegister(payload) {
  return api_http.http.post("/auth/register", payload, false);
}
function apiResetPassword(payload) {
  return api_http.http.post("/auth/reset-password", payload, false);
}
exports.apiLogin = apiLogin;
exports.apiLogout = apiLogout;
exports.apiRegister = apiRegister;
exports.apiResetPassword = apiResetPassword;
exports.apiSendSmsCode = apiSendSmsCode;
