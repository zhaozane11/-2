"use strict";
const common_vendor = require("../../common/vendor.js");
const api_auth = require("../../api/auth.js");
const utils_session = require("../../utils/session.js");
const _sfc_main = {
  data() {
    return {
      theme: "dark",
      account: "",
      password: "",
      showPassword: false,
      remember: false,
      focusKey: "",
      loading: false,
      activeTab: "team",
      registerOpen: false,
      resetOpen: false,
      codeLoading: false,
      registerForm: {
        account: "",
        password: ""
      },
      resetForm: {
        account: "",
        code: "",
        password: ""
      }
    };
  },
  computed: {
    themeClass() {
      return this.theme === "light" ? "theme-light" : "theme-dark";
    },
    accountTrim() {
      return (this.account || "").replace(/\s+/g, " ").trim();
    },
    canSubmit() {
      return this.isAccountValid(this.accountTrim) && (this.password || "").trim().length >= 6 && !this.loading;
    }
  },
  onLoad(options) {
    const t = common_vendor.index.getStorageSync("proto_theme");
    if (t === "light" || t === "dark")
      this.theme = t;
    if ((options == null ? void 0 : options.tab) === "settings")
      this.activeTab = "settings";
  },
  methods: {
    toggleTheme() {
      this.theme = this.theme === "dark" ? "light" : "dark";
      common_vendor.index.setStorageSync("proto_theme", this.theme);
      common_vendor.index.vibrateShort({ type: "light" });
    },
    isPhone(v) {
      const s = (v || "").replace(/\s+/g, "");
      return /^1\d{10}$/.test(s);
    },
    isCoachId(v) {
      return /^[a-zA-Z0-9_-]{4,18}$/.test(v || "");
    },
    isAccountValid(v) {
      return this.isPhone(v) || this.isCoachId(v);
    },
    clearAccount() {
      if (!this.accountTrim)
        return;
      this.account = "";
      common_vendor.index.vibrateShort({ type: "light" });
    },
    togglePassword() {
      this.showPassword = !this.showPassword;
      common_vendor.index.vibrateShort({ type: "light" });
    },
    openRegister() {
      this.registerOpen = true;
      this.registerForm = { account: this.accountTrim || "", password: "" };
      common_vendor.index.vibrateShort({ type: "light" });
    },
    closeRegister() {
      this.registerOpen = false;
    },
    forgot() {
      this.resetOpen = true;
      this.resetForm = { account: this.accountTrim || "", code: "", password: "" };
      common_vendor.index.vibrateShort({ type: "light" });
    },
    closeReset() {
      this.resetOpen = false;
    },
    async sendCode(scene) {
      if (this.codeLoading)
        return;
      const form = scene === "register" ? this.registerForm : this.resetForm;
      const phone = String(form.account || "").trim();
      if (!this.isPhone(phone)) {
        common_vendor.index.showToast({ title: "请输入正确手机号", icon: "none" });
        return;
      }
      this.codeLoading = true;
      try {
        await api_auth.apiSendSmsCode({
          phone,
          scene: scene === "register" ? "register" : "reset-password"
        });
        common_vendor.index.showToast({ title: "验证码已发送", icon: "none" });
      } catch (error) {
        common_vendor.index.showToast({ title: (error == null ? void 0 : error.message) || "验证码发送失败", icon: "none" });
      } finally {
        this.codeLoading = false;
      }
    },
    async submitRegister() {
      if (this.loading)
        return;
      const phone = String(this.registerForm.account || "").trim();
      const password = String(this.registerForm.password || "").trim();
      if (!this.isPhone(phone))
        return common_vendor.index.showToast({ title: "手机号格式不正确", icon: "none" });
      if (password.length < 6)
        return common_vendor.index.showToast({ title: "密码至少6位", icon: "none" });
      this.loading = true;
      try {
        const data = await api_auth.apiRegister({
          phone,
          password,
          name: `Coach${phone.slice(-4)}`
        });
        utils_session.setSession({
          accessToken: data == null ? void 0 : data.accessToken,
          refreshToken: data == null ? void 0 : data.refreshToken,
          expiresIn: data == null ? void 0 : data.expiresIn,
          user: (data == null ? void 0 : data.user) || null
        });
        this.registerOpen = false;
        common_vendor.index.showToast({ title: "注册成功", icon: "none" });
        setTimeout(() => {
          common_vendor.index.reLaunch({ url: "/pages/index/index" });
        }, 350);
      } catch (error) {
        common_vendor.index.showToast({ title: (error == null ? void 0 : error.message) || "注册失败", icon: "none" });
      } finally {
        this.loading = false;
      }
    },
    async submitReset() {
      if (this.loading)
        return;
      const phone = String(this.resetForm.account || "").trim();
      const code = String(this.resetForm.code || "").trim();
      const password = String(this.resetForm.password || "").trim();
      if (!this.isPhone(phone))
        return common_vendor.index.showToast({ title: "手机号格式不正确", icon: "none" });
      if (!code)
        return common_vendor.index.showToast({ title: "请输入验证码", icon: "none" });
      if (password.length < 6)
        return common_vendor.index.showToast({ title: "密码至少6位", icon: "none" });
      this.loading = true;
      try {
        await api_auth.apiResetPassword({
          phone,
          smsCode: code,
          newPassword: password
        });
        this.resetOpen = false;
        this.account = phone;
        this.password = password;
        common_vendor.index.showToast({ title: "密码已重置，请登录", icon: "none" });
      } catch (error) {
        common_vendor.index.showToast({ title: (error == null ? void 0 : error.message) || "重置失败", icon: "none" });
      } finally {
        this.loading = false;
      }
    },
    oauth(kind) {
      common_vendor.index.vibrateShort({ type: "light" });
      const map = { msg: "短信登录", device: "设备登录", finger: "指纹登录" };
      common_vendor.index.showToast({ title: `${map[kind] || "第三方登录"}（原型）`, icon: "none" });
    },
    setTab(tab) {
      this.activeTab = tab;
      common_vendor.index.vibrateShort({ type: "light" });
      const map = { team: "球队", record: "记录", stats: "统计", settings: "设置" };
      if (tab === "record") {
        common_vendor.index.navigateTo({ url: "/pages/record/record" });
        return;
      }
      if (tab === "settings") {
        common_vendor.index.navigateTo({ url: "/pages/settings/settings" });
        return;
      }
      if (tab === "team") {
        common_vendor.index.reLaunch({ url: "/pages/index/index" });
        return;
      }
      common_vendor.index.showToast({ title: `切换到「${map[tab] || tab}」`, icon: "none" });
    },
    focusPassword() {
      try {
        const r = this.$refs.pwdRef;
        if (r && r.focus)
          r.focus();
      } catch {
      }
    },
    async submit() {
      if (this.loading)
        return;
      const a = this.accountTrim;
      const p = (this.password || "").trim();
      if (!a) {
        common_vendor.index.showToast({ title: "请输入账号", icon: "none" });
        common_vendor.index.vibrateShort({ type: "heavy" });
        return;
      }
      if (!this.isAccountValid(a)) {
        common_vendor.index.showToast({ title: "账号格式不正确", icon: "none" });
        common_vendor.index.vibrateShort({ type: "heavy" });
        return;
      }
      if (p.length < 6) {
        common_vendor.index.showToast({ title: "密码至少 6 位", icon: "none" });
        common_vendor.index.vibrateShort({ type: "heavy" });
        return;
      }
      this.loading = true;
      common_vendor.index.vibrateShort({ type: "light" });
      try {
        const data = await api_auth.apiLogin({
          account: a,
          password: p
        });
        utils_session.setSession({
          accessToken: data == null ? void 0 : data.accessToken,
          refreshToken: data == null ? void 0 : data.refreshToken,
          expiresIn: data == null ? void 0 : data.expiresIn,
          user: (data == null ? void 0 : data.user) || null
        });
        common_vendor.index.showToast({ title: "登录成功", icon: "none" });
        setTimeout(() => {
          common_vendor.index.reLaunch({ url: "/pages/index/index" });
        }, 350);
      } catch (err) {
        common_vendor.index.showToast({ title: (err == null ? void 0 : err.message) || "登录失败", icon: "none" });
        common_vendor.index.vibrateShort({ type: "heavy" });
      } finally {
        this.loading = false;
      }
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.o((...args) => $options.toggleTheme && $options.toggleTheme(...args), "36"),
    b: $data.theme === "dark" ? "切换到浅色" : "切换到深色",
    c: common_vendor.o(($event) => $data.focusKey = "account", "00"),
    d: common_vendor.o(($event) => $data.focusKey = "", "63"),
    e: common_vendor.o((...args) => $options.focusPassword && $options.focusPassword(...args), "c5"),
    f: $data.account,
    g: common_vendor.o(($event) => $data.account = $event.detail.value, "ec"),
    h: !$options.accountTrim ? 1 : "",
    i: common_vendor.o((...args) => $options.clearAccount && $options.clearAccount(...args), "19"),
    j: $data.focusKey === "account" ? 1 : "",
    k: !$data.showPassword,
    l: common_vendor.o(($event) => $data.focusKey = "password", "bb"),
    m: common_vendor.o(($event) => $data.focusKey = "", "18"),
    n: common_vendor.o((...args) => $options.submit && $options.submit(...args), "0f"),
    o: $data.password,
    p: common_vendor.o(($event) => $data.password = $event.detail.value, "1c"),
    q: $data.showPassword ? 1 : "",
    r: common_vendor.o((...args) => $options.togglePassword && $options.togglePassword(...args), "84"),
    s: $data.showPassword ? "隐藏密码" : "显示密码",
    t: $data.focusKey === "password" ? 1 : "",
    v: $data.remember ? 1 : "",
    w: common_vendor.o(($event) => $data.remember = !$data.remember, "5d"),
    x: common_vendor.o((...args) => $options.openRegister && $options.openRegister(...args), "a4"),
    y: common_vendor.o((...args) => $options.forgot && $options.forgot(...args), "2a"),
    z: common_vendor.t($data.loading ? "验证中…" : "立即开赛"),
    A: !$options.canSubmit ? 1 : "",
    B: $data.loading ? 1 : "",
    C: common_vendor.o((...args) => $options.submit && $options.submit(...args), "04"),
    D: common_vendor.o(($event) => $options.oauth("msg"), "1f"),
    E: common_vendor.o(($event) => $options.oauth("device"), "1f"),
    F: common_vendor.o(($event) => $options.oauth("finger"), "73"),
    G: $data.activeTab === "team" ? 1 : "",
    H: common_vendor.o(($event) => $options.setTab("team"), "9c"),
    I: $data.activeTab === "record" ? 1 : "",
    J: common_vendor.o(($event) => $options.setTab("record"), "e5"),
    K: $data.activeTab === "stats" ? 1 : "",
    L: common_vendor.o(($event) => $options.setTab("stats"), "96"),
    M: $data.activeTab === "settings" ? 1 : "",
    N: common_vendor.o(($event) => $options.setTab("settings"), "38"),
    O: $data.registerOpen
  }, $data.registerOpen ? {
    P: common_vendor.o((...args) => $options.closeRegister && $options.closeRegister(...args), "cc"),
    Q: $data.registerForm.account,
    R: common_vendor.o(($event) => $data.registerForm.account = $event.detail.value, "74"),
    S: $data.registerForm.password,
    T: common_vendor.o(($event) => $data.registerForm.password = $event.detail.value, "4c"),
    U: common_vendor.o((...args) => $options.closeRegister && $options.closeRegister(...args), "5a"),
    V: $data.loading ? 1 : "",
    W: common_vendor.o((...args) => $options.submitRegister && $options.submitRegister(...args), "58")
  } : {}, {
    X: $data.resetOpen
  }, $data.resetOpen ? {
    Y: common_vendor.o((...args) => $options.closeReset && $options.closeReset(...args), "29"),
    Z: $data.resetForm.account,
    aa: common_vendor.o(($event) => $data.resetForm.account = $event.detail.value, "ca"),
    ab: $data.resetForm.code,
    ac: common_vendor.o(($event) => $data.resetForm.code = $event.detail.value, "c6"),
    ad: common_vendor.t($data.codeLoading ? "发送中" : "发送验证码"),
    ae: common_vendor.o(($event) => $options.sendCode("reset"), "6c"),
    af: $data.resetForm.password,
    ag: common_vendor.o(($event) => $data.resetForm.password = $event.detail.value, "10"),
    ah: common_vendor.o((...args) => $options.closeReset && $options.closeReset(...args), "90"),
    ai: $data.loading ? 1 : "",
    aj: common_vendor.o((...args) => $options.submitReset && $options.submitReset(...args), "30")
  } : {}, {
    ak: common_vendor.n($options.themeClass)
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-cdfe2409"]]);
wx.createPage(MiniProgramPage);
