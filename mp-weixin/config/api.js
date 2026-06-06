"use strict";
const DEFAULT_API_BASE_URL = "https://drendljjnnoc.sealoshzh.site/api/v1";
const envBaseUrl = typeof process !== "undefined" && process.env && process.env.VITE_API_BASE_URL || "";
const API_BASE_URL = String(envBaseUrl || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
exports.API_BASE_URL = API_BASE_URL;
