"use strict";
const api_http = require("./http.js");
function normalizeEventItem(event) {
  if (!event || typeof event !== "object")
    return event;
  return {
    ...event,
    uiType: event.uiType || event.type,
    standardEvent: event.standardEvent || event.type
  };
}
function toBackendEventType(payload = {}) {
  return payload.uiType || payload.rawType || payload.type;
}
function toBackendEventPayload(payload = {}) {
  const next = {
    ...payload,
    type: toBackendEventType(payload)
  };
  delete next.uiType;
  delete next.standardEvent;
  delete next.rawType;
  return next;
}
function apiCreateMatch(payload) {
  return api_http.http.post("/matches", payload);
}
function apiGetMatch(matchId) {
  return api_http.http.get(`/matches/${matchId}`);
}
function apiUpdateMatch(matchId, payload) {
  return api_http.http.patch(`/matches/${matchId}`, payload);
}
function apiGetMatchEvents(matchId, params = { page: 1, pageSize: 100 }) {
  return api_http.http.get(`/matches/${matchId}/events`, params).then((data) => {
    const list = Array.isArray(data == null ? void 0 : data.list) ? data.list : Array.isArray(data) ? data : [];
    return {
      ...data && typeof data === "object" ? data : {},
      list: list.map(normalizeEventItem)
    };
  });
}
function apiCreateMatchEvent(matchId, payload) {
  return api_http.http.post(`/matches/${matchId}/events`, toBackendEventPayload(payload)).then(normalizeEventItem);
}
function apiUpdateMatchEvent(matchId, eventId, payload) {
  return api_http.http.patch(`/matches/${matchId}/events/${eventId}`, toBackendEventPayload(payload)).then((data) => {
    if (!data || typeof data !== "object")
      return data;
    return normalizeEventItem(data);
  });
}
function apiDeleteMatchEvent(matchId, eventId) {
  return api_http.http.delete(`/matches/${matchId}/events/${eventId}`);
}
function apiTruncateMatchEvents(matchId, afterEventId) {
  return api_http.http.post(`/matches/${matchId}/events/truncate`, { afterEventId });
}
function apiBindMatchTeams(matchId, payload) {
  return api_http.http.post(`/matches/${matchId}/bind-teams`, payload);
}
function apiSetStarters(matchId, payload) {
  return api_http.http.put(`/matches/${matchId}/starters`, payload);
}
function apiResetMatch(matchId) {
  return api_http.http.post(`/matches/${matchId}/reset`, {});
}
exports.apiBindMatchTeams = apiBindMatchTeams;
exports.apiCreateMatch = apiCreateMatch;
exports.apiCreateMatchEvent = apiCreateMatchEvent;
exports.apiDeleteMatchEvent = apiDeleteMatchEvent;
exports.apiGetMatch = apiGetMatch;
exports.apiGetMatchEvents = apiGetMatchEvents;
exports.apiResetMatch = apiResetMatch;
exports.apiSetStarters = apiSetStarters;
exports.apiTruncateMatchEvents = apiTruncateMatchEvents;
exports.apiUpdateMatch = apiUpdateMatch;
exports.apiUpdateMatchEvent = apiUpdateMatchEvent;
