"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const common_vendor = require("./common/vendor.js");
const api_user = require("./api/user.js");
const utils_session = require("./utils/session.js");
if (!Math) {
  "./pages/login/login.js";
  "./pages/record/record.js";
  "./pages/index/index.js";
  "./pages/settings/settings.js";
}
const _sfc_main = {
  data() {
    return {
      bootChecking: false
    };
  },
  onLaunch() {
    console.log("App Launch");
  },
  async onShow() {
    console.log("App Show");
    await this.bootstrapSession();
  },
  onHide() {
    console.log("App Hide");
  },
  methods: {
    async bootstrapSession() {
      var _a;
      if (this.bootChecking)
        return;
      const token = utils_session.getAccessToken();
      const pages = getCurrentPages();
      const currentRoute = ((_a = pages[pages.length - 1]) == null ? void 0 : _a.route) || "";
      const isLoginPage = currentRoute === "pages/login/login";
      if (!token) {
        utils_session.setUserInfo(null);
        if (!isLoginPage) {
          common_vendor.index.reLaunch({ url: "/pages/login/login" });
        }
        return;
      }
      this.bootChecking = true;
      try {
        const user = await api_user.apiGetMe();
        utils_session.setUserInfo(user);
        if (isLoginPage) {
          common_vendor.index.reLaunch({ url: "/pages/index/index" });
        }
      } catch (error) {
        utils_session.clearSession();
        if (!isLoginPage) {
          common_vendor.index.reLaunch({ url: "/pages/login/login" });
        }
      } finally {
        this.bootChecking = false;
      }
    }
  }
};
function createApp() {
  const app = common_vendor.createSSRApp(_sfc_main);
  return {
    app
  };
}
createApp().app.mount("#app");
exports.createApp = createApp;
