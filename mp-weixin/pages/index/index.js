"use strict";
const common_vendor = require("../../common/vendor.js");
const api_user = require("../../api/user.js");
const api_team = require("../../api/team.js");
const utils_session = require("../../utils/session.js");
const _sfc_main = {
  data() {
    return {
      theme: "dark",
      user: null,
      side: "home",
      cap: 45,
      match: { clock: "12:45" },
      roster: { home: [], away: [] },
      teams: { home: null, away: null },
      addOpen: false,
      addNo: "",
      addName: "",
      addPos: "WR/外接",
      addErrNo: "",
      addErrName: "",
      renameOpen: false,
      renameName: "",
      renameErr: ""
    };
  },
  computed: {
    themeClass() {
      return this.theme === "light" ? "theme-light" : "theme-dark";
    },
    teamPlayers() {
      return this.side === "home" ? this.roster.home : this.roster.away;
    },
    currentTeam() {
      return this.side === "away" ? this.teams.away : this.teams.home;
    },
    teamName() {
      var _a;
      return ((_a = this.currentTeam) == null ? void 0 : _a.name) || (this.side === "home" ? "LIONS" : "RIVALS");
    },
    homeTeamName() {
      var _a;
      return ((_a = this.teams.home) == null ? void 0 : _a.name) || "LIONS";
    },
    teamIdShort() {
      var _a;
      const id = ((_a = this.currentTeam) == null ? void 0 : _a.id) || "";
      return id ? id : "----";
    },
    availableCount() {
      return this.teamPlayers.filter((p) => p.active).length;
    },
    coachName() {
      var _a, _b, _c;
      return ((_b = (_a = this.currentTeam) == null ? void 0 : _a.coach) == null ? void 0 : _b.name) || ((_c = this.user) == null ? void 0 : _c.name) || "主教练";
    },
    coachRole() {
      var _a, _b, _c;
      return ((_b = (_a = this.currentTeam) == null ? void 0 : _a.coach) == null ? void 0 : _b.role) || ((_c = this.user) == null ? void 0 : _c.role) || "主教练 · 指挥员";
    }
  },
  async onShow() {
    const t = common_vendor.index.getStorageSync("proto_theme");
    if (t === "light" || t === "dark")
      this.theme = t;
    this.user = utils_session.getUserInfo();
    await this.loadTeams();
  },
  methods: {
    async loadTeams() {
      try {
        const list = await api_team.apiGetTeams();
        const arr = Array.isArray(list) ? list : Array.isArray(list == null ? void 0 : list.teams) ? list.teams : [];
        const home = arr.find((x) => x.side === "home") || arr[0] || null;
        const away = arr.find((x) => x.side === "away") || arr[1] || null;
        this.teams.home = home;
        this.teams.away = away;
        this.roster.home = (home == null ? void 0 : home.players) || [];
        this.roster.away = (away == null ? void 0 : away.players) || [];
      } catch (error) {
        this.teams.home = null;
        this.teams.away = null;
        this.roster.home = [];
        this.roster.away = [];
        common_vendor.index.showToast({ title: (error == null ? void 0 : error.message) || "加载球队失败", icon: "none" });
      }
    },
    pickSide(next) {
      if (next !== "home" && next !== "away")
        return;
      this.side = next;
      common_vendor.index.vibrateShort({ type: "light" });
    },
    async toggleTheme() {
      this.theme = this.theme === "dark" ? "light" : "dark";
      common_vendor.index.setStorageSync("proto_theme", this.theme);
      common_vendor.index.vibrateShort({ type: "light" });
      try {
        await api_user.apiUpdateMyPreferences({ theme: this.theme });
      } catch (error) {
        common_vendor.index.showToast({ title: (error == null ? void 0 : error.message) || "主题保存失败", icon: "none" });
      }
    },
    nav(key) {
      common_vendor.index.vibrateShort({ type: "light" });
      if (key === "record") {
        common_vendor.index.navigateTo({ url: "/pages/record/record" });
        return;
      }
      if (key === "settings") {
        common_vendor.index.navigateTo({ url: "/pages/settings/settings" });
        return;
      }
      if (key === "stats") {
        common_vendor.index.showToast({ title: "统计（原型）", icon: "none" });
      }
    },
    addPlayer() {
      common_vendor.index.vibrateShort({ type: "light" });
      this.addOpen = true;
      this.addNo = "";
      this.addName = "";
      this.addPos = "WR/外接";
      this.addErrNo = "";
      this.addErrName = "";
    },
    openRename() {
      this.renameOpen = true;
      this.renameName = this.teamName;
      this.renameErr = "";
      common_vendor.index.vibrateShort({ type: "light" });
    },
    closeRename() {
      this.renameOpen = false;
    },
    async submitRename() {
      this.renameErr = "";
      const name = String(this.renameName || "").trim();
      if (!name) {
        this.renameErr = "请填写球队名称";
        common_vendor.index.vibrateShort({ type: "heavy" });
        return;
      }
      if (name.length > 16) {
        this.renameErr = "名称过长";
        common_vendor.index.vibrateShort({ type: "heavy" });
        return;
      }
      const team = this.currentTeam;
      if (!(team == null ? void 0 : team.id))
        return;
      const saved = await api_team.apiUpdateTeam(team.id, { name });
      this.teams[this.side] = saved || { ...team, name };
      this.renameOpen = false;
      common_vendor.index.vibrateShort({ type: "light" });
      common_vendor.index.showToast({ title: "已保存", icon: "none" });
    },
    closeAdd() {
      this.addOpen = false;
    },
    async submitAdd() {
      this.addErrNo = "";
      this.addErrName = "";
      const no = Number(String(this.addNo).trim());
      const name = String(this.addName).trim();
      if (!Number.isFinite(no) || String(this.addNo).trim() === "")
        this.addErrNo = "请填写号码";
      else if (no < 0 || no > 99)
        this.addErrNo = "号码范围 0-99";
      if (!name)
        this.addErrName = "请填写名字";
      else if (name.length > 12)
        this.addErrName = "名字过长";
      if (this.addErrNo || this.addErrName) {
        common_vendor.index.vibrateShort({ type: "heavy" });
        return;
      }
      const list = this.side === "home" ? this.roster.home : this.roster.away;
      const exist = list.some((p) => Number(p.no) === no);
      if (exist) {
        this.addErrNo = "该号码已存在";
        common_vendor.index.vibrateShort({ type: "heavy" });
        return;
      }
      const team = this.currentTeam;
      if (!(team == null ? void 0 : team.id))
        return;
      const created = await api_team.apiCreatePlayer(team.id, {
        no,
        name,
        pos: this.addPos || "未设置",
        meta: "新加入 · 待完善"
      });
      const nextList = [...list, created];
      this.roster[this.side] = nextList;
      this.teams[this.side] = { ...team, players: nextList };
      this.addOpen = false;
      common_vendor.index.vibrateShort({ type: "light" });
      common_vendor.index.showToast({ title: "已添加", icon: "none" });
    },
    resetRoster() {
      common_vendor.index.vibrateShort({ type: "light" });
      common_vendor.index.showToast({ title: "已切换（原型）", icon: "none" });
    },
    openPlayer(p) {
      common_vendor.index.vibrateShort({ type: "light" });
      common_vendor.index.showToast({ title: `${p.name}（原型）`, icon: "none" });
    },
    morePlayer(p) {
      common_vendor.index.vibrateShort({ type: "light" });
      common_vendor.index.showActionSheet({
        itemList: ["切换出勤/缺勤", "踢出球队", "删除球员"],
        success: async (res) => {
          const list = this.teamPlayers;
          const idx = list.findIndex((x) => x.id === p.id);
          if (idx < 0)
            return;
          const team = this.currentTeam;
          if (!(team == null ? void 0 : team.id))
            return;
          if (res.tapIndex === 0) {
            list[idx].active = !list[idx].active;
            await api_team.apiUpdatePlayer(team.id, p.id, { active: list[idx].active });
            this.roster[this.side] = [...list];
            this.teams[this.side] = { ...team, players: [...list] };
            common_vendor.index.showToast({ title: list[idx].active ? "已设为出勤" : "已设为缺勤", icon: "none" });
            return;
          }
          if (res.tapIndex === 1) {
            common_vendor.index.showModal({
              title: "踢出球队",
              content: `确认将「${p.name}」移出当前队伍？`,
              confirmText: "踢出",
              cancelText: "取消",
              success: async (r) => {
                if (!r.confirm)
                  return;
                list.splice(idx, 1);
                await api_team.apiDeletePlayer(team.id, p.id);
                this.roster[this.side] = [...list];
                this.teams[this.side] = { ...team, players: [...list] };
                common_vendor.index.showToast({ title: "已踢出", icon: "none" });
              }
            });
            return;
          }
          if (res.tapIndex === 2) {
            common_vendor.index.showModal({
              title: "删除球员",
              content: `确认删除「${p.name}」？此操作不可撤销（原型）。`,
              confirmText: "删除",
              cancelText: "取消",
              success: async (r) => {
                if (!r.confirm)
                  return;
                list.splice(idx, 1);
                await api_team.apiDeletePlayer(team.id, p.id);
                this.roster[this.side] = [...list];
                this.teams[this.side] = { ...team, players: [...list] };
                common_vendor.index.showToast({ title: "已删除", icon: "none" });
              }
            });
          }
        }
      });
    },
    async toggleAttendance(p) {
      const list = this.teamPlayers;
      const idx = list.findIndex((x) => x.id === p.id);
      if (idx < 0)
        return;
      list[idx].active = !list[idx].active;
      const team = this.currentTeam;
      if (!(team == null ? void 0 : team.id))
        return;
      await api_team.apiUpdatePlayer(team.id, p.id, { active: list[idx].active });
      this.roster[this.side] = [...list];
      this.teams[this.side] = { ...team, players: [...list] };
      common_vendor.index.vibrateShort({ type: "light" });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.o((...args) => $options.toggleTheme && $options.toggleTheme(...args), "d4"),
    b: $data.theme === "dark" ? "切换到浅色" : "切换到深色",
    c: common_vendor.t($options.teamName),
    d: common_vendor.t($options.teamIdShort),
    e: common_vendor.o((...args) => $options.openRename && $options.openRename(...args), "ec"),
    f: common_vendor.t($options.homeTeamName),
    g: $data.side === "home" ? 1 : "",
    h: common_vendor.o(($event) => $options.pickSide("home"), "41"),
    i: $data.side === "away" ? 1 : "",
    j: common_vendor.o(($event) => $options.pickSide("away"), "47"),
    k: common_vendor.t($options.teamPlayers.length),
    l: common_vendor.t($data.cap),
    m: common_vendor.t($options.availableCount),
    n: common_vendor.o((...args) => $options.addPlayer && $options.addPlayer(...args), "7c"),
    o: common_vendor.t($options.coachName),
    p: common_vendor.t($options.coachRole),
    q: common_vendor.o((...args) => $options.resetRoster && $options.resetRoster(...args), "c7"),
    r: common_vendor.f($options.teamPlayers, (p, k0, i0) => {
      return {
        a: common_vendor.t(p.no),
        b: common_vendor.t(p.name),
        c: common_vendor.t(p.meta),
        d: common_vendor.t(p.pos),
        e: common_vendor.t(p.active ? "出勤" : "缺勤"),
        f: common_vendor.n(p.active ? "on" : "off"),
        g: common_vendor.o(($event) => $options.toggleAttendance(p), p.id),
        h: common_vendor.o(($event) => $options.morePlayer(p), p.id),
        i: p.id,
        j: common_vendor.o(($event) => $options.openPlayer(p), p.id)
      };
    }),
    s: $data.addOpen
  }, $data.addOpen ? common_vendor.e({
    t: common_vendor.o((...args) => $options.closeAdd && $options.closeAdd(...args), "6d"),
    v: common_vendor.t($data.side === "home" ? "主队" : "客队"),
    w: common_vendor.o((...args) => $options.closeAdd && $options.closeAdd(...args), "9d"),
    x: $data.addNo,
    y: common_vendor.o(($event) => $data.addNo = $event.detail.value, "62"),
    z: $data.addErrNo ? 1 : "",
    A: $data.addErrNo
  }, $data.addErrNo ? {
    B: common_vendor.t($data.addErrNo)
  } : {}, {
    C: $data.addName,
    D: common_vendor.o(($event) => $data.addName = $event.detail.value, "98"),
    E: $data.addErrName ? 1 : "",
    F: $data.addErrName
  }, $data.addErrName ? {
    G: common_vendor.t($data.addErrName)
  } : {}, {
    H: $data.addPos === "WR/外接" ? 1 : "",
    I: common_vendor.o(($event) => $data.addPos = "WR/外接", "ea"),
    J: $data.addPos === "QB/四分卫" ? 1 : "",
    K: common_vendor.o(($event) => $data.addPos = "QB/四分卫", "3d"),
    L: $data.addPos === "CB/角卫" ? 1 : "",
    M: common_vendor.o(($event) => $data.addPos = "CB/角卫", "c3"),
    N: $data.addPos === "LB/线卫" ? 1 : "",
    O: common_vendor.o(($event) => $data.addPos = "LB/线卫", "c6"),
    P: common_vendor.o((...args) => $options.closeAdd && $options.closeAdd(...args), "1a"),
    Q: common_vendor.o((...args) => $options.submitAdd && $options.submitAdd(...args), "00")
  }) : {}, {
    R: $data.renameOpen
  }, $data.renameOpen ? common_vendor.e({
    S: common_vendor.o((...args) => $options.closeRename && $options.closeRename(...args), "be"),
    T: common_vendor.t($data.side === "home" ? "主队" : "客队"),
    U: common_vendor.o((...args) => $options.closeRename && $options.closeRename(...args), "9e"),
    V: $data.renameName,
    W: common_vendor.o(($event) => $data.renameName = $event.detail.value, "c0"),
    X: $data.renameErr ? 1 : "",
    Y: $data.renameErr
  }, $data.renameErr ? {
    Z: common_vendor.t($data.renameErr)
  } : {}, {
    aa: common_vendor.o((...args) => $options.closeRename && $options.closeRename(...args), "ed"),
    ab: common_vendor.o((...args) => $options.submitRename && $options.submitRename(...args), "b0")
  }) : {}, {
    ac: common_vendor.o(($event) => $options.nav("record"), "04"),
    ad: common_vendor.o(($event) => $options.nav("stats"), "46"),
    ae: common_vendor.o(($event) => $options.nav("settings"), "40"),
    af: common_vendor.n($options.themeClass)
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-83a5a03c"]]);
wx.createPage(MiniProgramPage);
