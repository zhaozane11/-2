"use strict";
const api_http = require("./http.js");
function apiGetTeams() {
  return api_http.http.get("/teams", { mine: true });
}
function apiUpdateTeam(teamId, payload) {
  return api_http.http.patch(`/teams/${teamId}`, payload);
}
function apiCreatePlayer(teamId, payload) {
  return api_http.http.post(`/teams/${teamId}/players`, payload);
}
function apiUpdatePlayer(teamId, playerId, payload) {
  return api_http.http.patch(`/teams/${teamId}/players/${playerId}`, payload);
}
function apiDeletePlayer(teamId, playerId) {
  return api_http.http.delete(`/teams/${teamId}/players/${playerId}`);
}
exports.apiCreatePlayer = apiCreatePlayer;
exports.apiDeletePlayer = apiDeletePlayer;
exports.apiGetTeams = apiGetTeams;
exports.apiUpdatePlayer = apiUpdatePlayer;
exports.apiUpdateTeam = apiUpdateTeam;
