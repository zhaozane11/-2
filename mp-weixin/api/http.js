"use strict";
const common_vendor = require("../common/vendor.js");
const config_api = require("../config/api.js");
const utils_session = require("../utils/session.js");
let refreshPromise = null;
function buildHeaders(needAuth) {
  const token = utils_session.getAccessToken();
  const header = {
    "Content-Type": "application/json"
  };
  if (needAuth && token)
    header.Authorization = `Bearer ${token}`;
  return header;
}
function isAuthExpired(res, payload) {
  return (payload == null ? void 0 : payload.code) === 1002 || (res == null ? void 0 : res.statusCode) === 401;
}
function redirectToLogin() {
  var _a;
  const pages = getCurrentPages();
  const currentRoute = ((_a = pages[pages.length - 1]) == null ? void 0 : _a.route) || "";
  if (currentRoute === "pages/login/login")
    return;
  common_vendor.index.reLaunch({ url: "/pages/login/login" });
}
function forceLogout() {
  utils_session.clearSession();
  redirectToLogin();
}
function runUniRequest({ url, method = "GET", data, needAuth = true }) {
  return new Promise((resolve, reject) => {
    common_vendor.index.request({
      url: `${config_api.API_BASE_URL}${url}`,
      method,
      data,
      header: buildHeaders(needAuth),
      success: (res) => resolve(res),
      fail: (err) => reject(new Error((err == null ? void 0 : err.errMsg) || "网络异常"))
    });
  });
}
async function refreshAccessToken() {
  const refreshToken = utils_session.getRefreshToken();
  if (!refreshToken)
    throw new Error("登录已失效");
  if (!refreshPromise) {
    refreshPromise = runUniRequest({
      url: "/auth/refresh",
      method: "POST",
      data: { refreshToken },
      needAuth: false
    }).then((res) => {
      var _a;
      const payload = (res == null ? void 0 : res.data) || {};
      if (payload.code !== 0 || !((_a = payload.data) == null ? void 0 : _a.accessToken)) {
        throw new Error(payload.message || "刷新登录失败");
      }
      utils_session.setSession({
        accessToken: payload.data.accessToken,
        refreshToken: payload.data.refreshToken,
        expiresIn: payload.data.expiresIn
      });
      return payload.data.accessToken;
    }).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}
async function request({ url, method = "GET", data, needAuth = true, _retried = false }) {
  try {
    const res = await runUniRequest({ url, method, data, needAuth });
    const payload = (res == null ? void 0 : res.data) || {};
    if (payload.code === 0)
      return payload.data;
    if (needAuth && !_retried && isAuthExpired(res, payload)) {
      try {
        await refreshAccessToken();
      } catch (refreshError) {
        forceLogout();
        throw refreshError;
      }
      return request({ url, method, data, needAuth, _retried: true });
    }
    throw new Error(payload.message || "请求失败");
  } catch (error) {
    if (needAuth && !_retried && (error == null ? void 0 : error.message) === "登录已失效") {
      forceLogout();
    }
    throw error;
  }
}
const http = {
  get(url, data, needAuth = true) {
    return request({ url, method: "GET", data, needAuth });
  },
  post(url, data, needAuth = true) {
    return request({ url, method: "POST", data, needAuth });
  },
  patch(url, data, needAuth = true) {
    return request({ url, method: "PATCH", data, needAuth });
  },
  put(url, data, needAuth = true) {
    return request({ url, method: "PUT", data, needAuth });
  },
  delete(url, data, needAuth = true) {
    return request({ url, method: "DELETE", data, needAuth });
  }
};
exports.http = http;
