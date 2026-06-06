"use strict";
const api_http = require("./http.js");
function apiGetMe() {
  return api_http.http.get("/users/me");
}
function apiUpdateMyPreferences(payload) {
  return api_http.http.patch("/users/me/preferences", payload);
}
exports.apiGetMe = apiGetMe;
exports.apiUpdateMyPreferences = apiUpdateMyPreferences;
