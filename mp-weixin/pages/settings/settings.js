"use strict";
const common_vendor = require("../../common/vendor.js");
const api_auth = require("../../api/auth.js");
const api_user = require("../../api/user.js");
const utils_session = require("../../utils/session.js");
const _sfc_main = {
  data() {
    return {
      theme: "dark",
      user: null
    };
  },
  computed: {
    themeClass() {
      return this.theme === "light" ? "theme-light" : "theme-dark";
    },
    userDisplayName() {
      var _a;
      const name = String(((_a = this.user) == null ? void 0 : _a.name) || "").trim();
      return name || "Coach";
    },
    userDisplayPrefix() {
      const [first] = this.userDisplayName.split(/\s+/);
      return first || "Coach";
    },
    userDisplaySuffix() {
      const parts = this.userDisplayName.split(/\s+/).filter(Boolean);
      return parts.slice(1).join(" ");
    },
    roleLabel() {
      var _a;
      const role = String(((_a = this.user) == null ? void 0 : _a.role) || "").trim();
      return role ? role.toUpperCase() : "COACH";
    }
  },
  onShow() {
    const t = common_vendor.index.getStorageSync("proto_theme");
    if (t === "light" || t === "dark")
      this.theme = t;
    this.user = utils_session.getUserInfo();
  },
  methods: {
    async toggleTheme() {
      this.theme = this.theme === "dark" ? "light" : "dark";
      common_vendor.index.setStorageSync("proto_theme", this.theme);
      common_vendor.index.vibrateShort({ type: "light" });
      try {
        const preferences = await api_user.apiUpdateMyPreferences({ theme: this.theme });
        this.user = {
          ...this.user || {},
          preferences: {
            ...this.user && this.user.preferences || {},
            ...preferences || {}
          }
        };
        utils_session.setUserInfo(this.user);
      } catch (error) {
        common_vendor.index.showToast({ title: (error == null ? void 0 : error.message) || "主题保存失败", icon: "none" });
      }
    },
    viewRecords() {
      common_vendor.index.vibrateShort({ type: "light" });
      common_vendor.index.navigateTo({ url: "/pages/record/record" });
    },
    go(key) {
      common_vendor.index.vibrateShort({ type: "light" });
      const map = {
        match: "我要办赛",
        challenge: "我的约战",
        verify: "身份认证",
        insurance: "保险中心",
        data: "数据认证"
      };
      common_vendor.index.showToast({ title: `${map[key] || "功能"}（原型）`, icon: "none" });
    },
    logout() {
      common_vendor.index.vibrateShort({ type: "light" });
      common_vendor.index.showModal({
        title: "退出登录",
        content: "确认退出并返回登录页？",
        confirmText: "退出",
        cancelText: "取消",
        success: async (res) => {
          if (!res.confirm)
            return;
          try {
            await api_auth.apiLogout();
          } catch {
          }
          utils_session.clearSession();
          common_vendor.index.reLaunch({ url: "/pages/login/login?tab=settings" });
        }
      });
    },
    nav(key) {
      common_vendor.index.vibrateShort({ type: "light" });
      if (key === "record") {
        common_vendor.index.navigateTo({ url: "/pages/record/record" });
        return;
      }
      if (key === "team") {
        common_vendor.index.reLaunch({ url: "/pages/index/index" });
        return;
      }
      if (key === "stats") {
        common_vendor.index.showToast({ title: "统计（原型）", icon: "none" });
      }
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  var _a, _b;
  return common_vendor.e({
    a: common_vendor.o((...args) => $options.toggleTheme && $options.toggleTheme(...args), "f4"),
    b: $data.theme === "dark" ? "切换到浅色" : "切换到深色",
    c: common_vendor.t($options.userDisplayPrefix),
    d: $options.userDisplaySuffix
  }, $options.userDisplaySuffix ? {
    e: common_vendor.t($options.userDisplaySuffix)
  } : {}, {
    f: common_vendor.t($options.roleLabel),
    g: common_vendor.t(((_a = $data.user) == null ? void 0 : _a.id) || "--"),
    h: common_vendor.t(((_b = $data.user) == null ? void 0 : _b.account) || "未绑定账号"),
    i: common_vendor.o((...args) => $options.viewRecords && $options.viewRecords(...args), "ce"),
    j: common_vendor.o(($event) => $options.go("match"), "e2"),
    k: common_vendor.o(($event) => $options.go("challenge"), "df"),
    l: common_vendor.o(($event) => $options.go("verify"), "25"),
    m: common_vendor.o(($event) => $options.go("insurance"), "43"),
    n: common_vendor.o(($event) => $options.go("data"), "99"),
    o: common_vendor.o((...args) => $options.logout && $options.logout(...args), "00"),
    p: common_vendor.o(($event) => $options.nav("team"), "6a"),
    q: common_vendor.o(($event) => $options.nav("record"), "22"),
    r: common_vendor.o(($event) => $options.nav("stats"), "02"),
    s: common_vendor.n($options.themeClass)
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-6d719173"]]);
wx.createPage(MiniProgramPage);
