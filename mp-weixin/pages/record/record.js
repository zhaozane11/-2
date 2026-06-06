"use strict";
const common_vendor = require("../../common/vendor.js");
const utils_teamStore = require("../../utils/teamStore.js");
const api_team = require("../../api/team.js");
const api_match = require("../../api/match.js");
const utils_session = require("../../utils/session.js");
const utils_ruleEngine = require("../../utils/ruleEngine.js");
const _sfc_main = {
  data() {
    return {
      theme: "dark",
      homeScore: 24,
      awayScore: 17,
      quarter: 3,
      timeLeft: 8 * 60 + 42,
      clockRunning: false,
      ticker: null,
      pausePulse: false,
      swapPulse: false,
      scoreSheetOpen: false,
      scoreSheetSide: "home",
      tickerLastAt: 0,
      clockWatchdog: null,
      topSafePad: "0px",
      // 当前状态（通过事件重放计算）
      down: 2,
      toGo: 10,
      ballOn: 15,
      // 简化：距离对方端区剩余 yards（0=达阵线）
      possession: "home",
      // home=进攻方/持球方，away=防守方
      seriesStartBallOn: 25,
      lastPlayFromBallOn: null,
      lastPlayToBallOn: null,
      lastPlayYards: null,
      selectedId: "",
      ballCarrierId: "qb",
      dragModeId: "",
      dragCtx: null,
      fieldRect: null,
      tapState: {},
      showLayer: true,
      history: [],
      drawerOpen: true,
      fullTimelineOpen: false,
      // 比赛事件：可编辑，编辑后从该条起重放重算状态
      events: [],
      players: [
        { id: "wr1", side: "off", code: "WR1", name: "外接手1", x: 40, y: 22 },
        { id: "wr3", side: "off", code: "WR3", name: "外接手3", x: 40, y: 34 },
        { id: "qb", side: "off", code: "QB", name: "四分卫", x: 40, y: 46 },
        { id: "c", side: "off", code: "C", name: "中锋", x: 40, y: 58 },
        { id: "wr2", side: "off", code: "WR2", name: "外接手2", x: 40, y: 70 },
        { id: "cb1", side: "def", code: "CB1", name: "角卫1", x: 60, y: 22 },
        { id: "s1", side: "def", code: "S1", name: "安全卫1", x: 60, y: 34 },
        { id: "dl", side: "def", code: "DL", name: "中线防守线", x: 60, y: 46 },
        { id: "s2", side: "def", code: "S2", name: "安全卫2", x: 60, y: 58 },
        { id: "cb2", side: "def", code: "CB2", name: "角卫2", x: 60, y: 70 }
      ],
      yardNums: [10, 20, 30, 40, 50, 40, 30, 20, 10],
      homeTeam: null,
      awayTeam: null,
      bindOpen: false,
      bindHomeId: "",
      bindAwayId: "",
      bindErr: "",
      startersOpen: false,
      menuOpen: false,
      downPanelOpen: false,
      deadBallOpen: false,
      deadBallCandidates: [],
      penaltyCatalog: {
        offense: [
          { name: "提前移动/假开局", yards: -5, loseDown: 1, needsOffender: true },
          { name: "越线", yards: -5, loseDown: 1, needsOffender: true },
          { name: "护旗", yards: -5, loseDown: 1, needsOffender: true },
          { name: "跳跃/俯冲", yards: -5, loseDown: 1, needsOffender: true },
          { name: "非法传球", yards: -5, loseDown: 1, needsOffender: true },
          { name: "进攻干扰接球", yardsRange: [-5, -10], loseDown: 1, needsOffender: true },
          { name: "拖延比赛", yards: -5, loseDown: 1, needsOffender: false }
        ],
        defense: [
          { name: "越线", yards: 5, autoFirstDown: true, needsOffender: true },
          { name: "非法突袭", yards: 5, autoFirstDown: true, needsOffender: true },
          { name: "非法扯旗", yardsRange: [5, 10], autoFirstDown: true, needsOffender: true },
          { name: "防守干扰接球", spotFoulFirstDown: true, needsOffender: true },
          { name: "非法接触", yards: 10, autoFirstDown: true, needsOffender: true },
          { name: "拉人/抱人", yardsRange: [5, 10], autoFirstDown: true, needsOffender: true },
          { name: "撞击四分卫", yardsRange: [5, 10], autoFirstDown: true, needsOffender: true },
          { name: "非体育道德", yards: 10, autoFirstDown: true, needsOffender: false }
        ],
        other: [
          { name: "比赛干扰", yardsRange: [5, 10], needsOffender: false },
          { name: "故意踢球", yardsRange: [5, 10], needsOffender: false },
          { name: "人数过多", yardsRange: [5, 10], needsOffender: true }
        ]
      },
      penaltyOffenderOpen: false,
      penaltyOffenderCandidates: [],
      pendingPenaltyCtx: null,
      activeMatchId: "",
      drive: null,
      drives: [],
      pendingPlay: null,
      pendingStatusText: "",
      flagPullOpen: false,
      flagPullDefenderId: "",
      flagPullCarrierId: "",
      lastSyncToastAt: 0
    };
  },
  computed: {
    themeClass() {
      return this.theme === "light" ? "theme-light" : "theme-dark";
    },
    timeText() {
      const m = Math.floor(this.timeLeft / 60);
      const s = this.timeLeft % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    },
    selectedLabel() {
      const p = this.players.find((x) => x.id === this.selectedId);
      if (!p)
        return "";
      return `${p.code} ${p.name}`;
    },
    downSuffix() {
      const d = this.down;
      if (d === 1)
        return "st";
      if (d === 2)
        return "nd";
      if (d === 3)
        return "rd";
      return "th";
    },
    downDisplayText() {
      const d = Number(this.down) || 1;
      if (d <= 1)
        return "1st";
      if (d === 2)
        return "2nd";
      return "3rd";
    },
    toGoDisplay() {
      const n = Number(this.toGo);
      if (!Number.isFinite(n))
        return 10;
      return Math.max(0, Math.round(n));
    },
    lineDisplay() {
      const n = Number(this.ballOn);
      if (!Number.isFinite(n))
        return 25;
      return Math.max(0, Math.min(50, Math.round(n)));
    },
    possessionOffenseText() {
      var _a, _b;
      const name = this.possession === "home" ? ((_a = this.homeTeam) == null ? void 0 : _a.name) || "主队" : ((_b = this.awayTeam) == null ? void 0 : _b.name) || "客队";
      return `${name}进攻`;
    },
    bindHomeTeam() {
      const id = String(this.bindHomeId || "").trim();
      return id ? utils_teamStore.findTeamById(id) : null;
    },
    bindAwayTeam() {
      const id = String(this.bindAwayId || "").trim();
      return id ? utils_teamStore.findTeamById(id) : null;
    },
    gainTop() {
      if (typeof this.lastPlayFromBallOn !== "number" || typeof this.lastPlayToBallOn !== "number")
        return 0;
      const a = this.ballOnToTop(this.lastPlayFromBallOn);
      const b = this.ballOnToTop(this.lastPlayToBallOn);
      return Math.min(a, b);
    },
    gainHeight() {
      if (typeof this.lastPlayFromBallOn !== "number" || typeof this.lastPlayToBallOn !== "number")
        return 0;
      const a = this.ballOnToTop(this.lastPlayFromBallOn);
      const b = this.ballOnToTop(this.lastPlayToBallOn);
      return Math.max(1.2, Math.abs(a - b));
    },
    driveStats() {
      const finished = Array.isArray(this.drives) ? this.drives : [];
      const all = this.drive ? [...finished, this.drive] : finished;
      const resultCount = { ongoing: 0, touchdown: 0, turnover: 0, fail: 0 };
      const playsByOffense = { home: 0, away: 0 };
      const yardsByOffense = { home: 0, away: 0 };
      all.forEach((d) => {
        const offense = (d == null ? void 0 : d.offense) === "away" ? "away" : "home";
        const r = (d == null ? void 0 : d.result) || "ongoing";
        if (resultCount[r] === void 0)
          resultCount[r] = 0;
        resultCount[r] += 1;
        const plays = Array.isArray(d == null ? void 0 : d.plays) ? d.plays : [];
        playsByOffense[offense] += plays.length;
        yardsByOffense[offense] += plays.reduce((sum, p) => sum + (Number(p == null ? void 0 : p.yards) || 0), 0);
      });
      return {
        driveCount: all.length,
        finishedDriveCount: finished.length,
        ongoingDriveCount: this.drive ? 1 : 0,
        resultCount,
        playsByOffense,
        yardsByOffense
      };
    },
    offensePlayersOnField() {
      const offenseTeam = this.possession;
      const side = offenseTeam === "home" ? "off" : "def";
      return this.players.filter((p) => p.side === side);
    },
    defensePlayersOnField() {
      const defenseTeam = this.possession === "home" ? "away" : "home";
      const side = defenseTeam === "home" ? "off" : "def";
      return this.players.filter((p) => p.side === side);
    }
  },
  async onShow() {
    this.syncTopSafePad();
    const t = common_vendor.index.getStorageSync("proto_theme");
    if (t === "light" || t === "dark")
      this.theme = t;
    utils_teamStore.ensureTeamsSeeded();
    utils_teamStore.rebuildTeamIndex();
    const saved = common_vendor.index.getStorageSync("ff_events_v1");
    if (Array.isArray(saved) && saved.length) {
      this.events = saved;
      this.replayFrom(0);
    }
    await this.loadBoundTeams();
    try {
      await this.ensureRemoteMatch();
      await this.pullRemoteMatchData();
    } catch (error) {
      this.notifySyncError("比赛数据同步失败", error);
    }
    if (this.events.length === 0) {
      this.events = [this.makeEvent({ type: "kickoff", team: "home" })];
      this.persistEvents();
      this.replayFrom(0);
    }
    setTimeout(() => this.refreshFieldRect(), 80);
    this.ensureClockWatchdog();
    this.bindCommitShortcut();
  },
  onHide() {
    this.setClockRunning(false);
    this.stopClockWatchdog();
    this.unbindCommitShortcut();
  },
  onUnload() {
    this.setClockRunning(false);
    this.stopClockWatchdog();
    this.unbindCommitShortcut();
  },
  methods: {
    bindCommitShortcut() {
      if (typeof window === "undefined")
        return;
      if (this._onCommitKeydown)
        return;
      this._onCommitKeydown = (e) => {
        if (!this.pendingPlay)
          return;
        if (e.key === "Enter") {
          e.preventDefault();
          this.commitPendingPlay();
        }
      };
      window.addEventListener("keydown", this._onCommitKeydown);
    },
    unbindCommitShortcut() {
      if (typeof window === "undefined")
        return;
      if (!this._onCommitKeydown)
        return;
      window.removeEventListener("keydown", this._onCommitKeydown);
      this._onCommitKeydown = null;
    },
    syncTopSafePad() {
      try {
        const info = common_vendor.index.getSystemInfoSync ? common_vendor.index.getSystemInfoSync() : null;
        const statusBarHeight = Number(info == null ? void 0 : info.statusBarHeight) || 0;
        let menuTop = 0;
        if (typeof common_vendor.wx$1 !== "undefined" && common_vendor.wx$1.getMenuButtonBoundingClientRect) {
          const rect = common_vendor.wx$1.getMenuButtonBoundingClientRect();
          menuTop = Number(rect == null ? void 0 : rect.top) || 0;
        }
        const baseTop = Math.max(menuTop, statusBarHeight);
        const px = Math.max(20, Math.round(baseTop + 8));
        this.topSafePad = `${px}px`;
      } catch (e) {
        this.topSafePad = "24px";
      }
    },
    toStandardEvent(type) {
      const map = {
        // standard
        gain: "gain",
        incomplete: "incomplete",
        turnover: "turnover",
        touchdown: "touchdown",
        penalty: "penalty",
        end_of_drive: "end_of_drive",
        dead_ball: "dead_ball",
        xp1: "xp1",
        xp2: "xp2",
        interception_return: "interception_return",
        try_fail: "try_fail",
        defense_try_return: "defense_try_return",
        try_start: "try_start",
        // ui/raw types
        run: "gain",
        pass_complete: "gain",
        kickoff: "dead_ball",
        punt: "gain",
        interception: "turnover",
        fumble: "turnover",
        turnover_on_downs: "turnover",
        // 顶部“球权转换”仅做手动换边，不计入失误回合
        possession: "dead_ball",
        safety: "touchdown",
        timeout: "end_of_drive"
      };
      return map[type] || "end_of_drive";
    },
    async ensureRemoteMatch() {
      var _a, _b;
      if (this.activeMatchId)
        return this.activeMatchId;
      const localId = utils_session.getActiveMatchId();
      if (localId) {
        this.activeMatchId = localId;
        return localId;
      }
      const homeTeamId = (_a = this.homeTeam) == null ? void 0 : _a.id;
      const awayTeamId = (_b = this.awayTeam) == null ? void 0 : _b.id;
      if (!homeTeamId || !awayTeamId)
        return "";
      const created = await api_match.apiCreateMatch({ homeTeamId, awayTeamId });
      const id = (created == null ? void 0 : created.id) || "";
      if (id) {
        this.activeMatchId = id;
        utils_session.setActiveMatchId(id);
      }
      return id;
    },
    async pullRemoteMatchData() {
      if (!this.activeMatchId)
        return;
      const match = await api_match.apiGetMatch(this.activeMatchId);
      if (match) {
        this.homeScore = Number(match.homeScore ?? this.homeScore);
        this.awayScore = Number(match.awayScore ?? this.awayScore);
        this.quarter = Number(match.quarter ?? this.quarter);
        this.timeLeft = Number(match.timeLeft ?? this.timeLeft);
        this.down = Number(match.down ?? this.down);
        this.toGo = Number(match.toGo ?? this.toGo);
        this.ballOn = Number(match.ballOn ?? this.ballOn);
        this.possession = match.possession || this.possession;
      }
      const eventsPayload = await api_match.apiGetMatchEvents(this.activeMatchId, { page: 1, pageSize: 100 });
      const remoteEvents = Array.isArray(eventsPayload == null ? void 0 : eventsPayload.list) ? eventsPayload.list : [];
      if (remoteEvents.length) {
        this.events = remoteEvents.map((event) => {
          const uiType = (event == null ? void 0 : event.uiType) || (event == null ? void 0 : event.type);
          const standardEvent = (event == null ? void 0 : event.standardEvent) || this.toStandardEvent(uiType);
          return {
            ...event,
            uiType,
            standardEvent,
            type: standardEvent
          };
        });
        this.replayFrom(0);
      }
    },
    async syncRemoteMatchState() {
      if (!this.activeMatchId)
        return;
      await api_match.apiUpdateMatch(this.activeMatchId, {
        quarter: this.quarter,
        timeLeft: this.timeLeft,
        homeScore: this.homeScore,
        awayScore: this.awayScore,
        down: this.down,
        toGo: this.toGo,
        ballOn: this.ballOn,
        possession: this.possession,
        drive: this.drive ? { ...this.drive, plays: [...this.drive.plays || []] } : null,
        drives: this.drives.map((d) => ({ ...d, plays: [...d.plays || []] })),
        driveStats: this.driveStats
      });
    },
    async loadBoundTeams() {
      var _a, _b;
      const link = common_vendor.index.getStorageSync("ff_record_teamlink_v1") || {};
      const homeId = link.homeId;
      const awayId = link.awayId;
      let teams = utils_teamStore.getTeams();
      try {
        const remoteList = await api_team.apiGetTeams();
        const arr = Array.isArray(remoteList) ? remoteList : Array.isArray(remoteList == null ? void 0 : remoteList.teams) ? remoteList.teams : [];
        const home = arr.find((x) => x.side === "home");
        const away = arr.find((x) => x.side === "away");
        teams = { home: home || teams.home, away: away || teams.away };
      } catch (error) {
        this.notifySyncError("拉取球队失败，已使用本地数据", error);
      }
      this.homeTeam = utils_teamStore.findTeamById(homeId) || teams.home;
      this.awayTeam = utils_teamStore.findTeamById(awayId) || teams.away;
      this.bindHomeId = ((_a = this.homeTeam) == null ? void 0 : _a.id) || "";
      this.bindAwayId = ((_b = this.awayTeam) == null ? void 0 : _b.id) || "";
      this.syncFormationFromTeams();
    },
    syncFormationFromTeams() {
      const pick = (team, count) => {
        const arr = ((team == null ? void 0 : team.players) || []).filter((p) => p.active);
        return arr.slice(0, count);
      };
      const homeActive = pick(this.homeTeam, 5);
      const awayActive = pick(this.awayTeam, 5);
      const mkName = (p, fallback) => p ? `${p.name}` : fallback;
      const mkCode = (p, fallback) => p ? String(p.no ?? fallback) : fallback;
      const off = [
        { id: "wr1", side: "off", code: mkCode(homeActive[0], "WR1"), name: mkName(homeActive[0], "外接手1"), x: 40, y: 22 },
        { id: "wr3", side: "off", code: mkCode(homeActive[1], "WR3"), name: mkName(homeActive[1], "外接手3"), x: 40, y: 34 },
        { id: "qb", side: "off", code: mkCode(homeActive[2], "QB"), name: mkName(homeActive[2], "四分卫"), x: 40, y: 46 },
        { id: "c", side: "off", code: mkCode(homeActive[3], "C"), name: mkName(homeActive[3], "中锋"), x: 40, y: 58 },
        { id: "wr2", side: "off", code: mkCode(homeActive[4], "WR2"), name: mkName(homeActive[4], "外接手2"), x: 40, y: 70 }
      ];
      const def = [
        { id: "cb1", side: "def", code: mkCode(awayActive[0], "CB1"), name: mkName(awayActive[0], "角卫1"), x: 60, y: 22 },
        { id: "s1", side: "def", code: mkCode(awayActive[1], "S1"), name: mkName(awayActive[1], "安全卫1"), x: 60, y: 34 },
        { id: "dl", side: "def", code: mkCode(awayActive[2], "DL"), name: mkName(awayActive[2], "中线防守线"), x: 60, y: 46 },
        { id: "s2", side: "def", code: mkCode(awayActive[3], "S2"), name: mkName(awayActive[3], "安全卫2"), x: 60, y: 58 },
        { id: "cb2", side: "def", code: mkCode(awayActive[4], "CB2"), name: mkName(awayActive[4], "角卫2"), x: 60, y: 70 }
      ];
      this.players = [...off, ...def];
    },
    noop() {
    },
    refreshFieldRect() {
      const q = common_vendor.index.createSelectorQuery().in(this);
      q.select(".field").boundingClientRect((rect) => {
        if (!rect)
          return;
        this.fieldRect = rect;
      }).exec();
    },
    ballOnToTop(ballOn) {
      const b = Math.max(0, Math.min(50, Number(ballOn) || 0));
      return 8 + b / 50 * 84;
    },
    clampBallOn(v) {
      const n = Number(v);
      if (!Number.isFinite(n))
        return this.ballOn;
      return Math.max(0, Math.min(50, Math.round(n)));
    },
    async queuePendingPlay(ev) {
      await this.addEvent({ ...ev });
      this.pendingPlay = null;
      this.pendingStatusText = "最近操作：已记录";
      this.soft();
      common_vendor.index.showToast({ title: "已记录本次操作", icon: "none" });
    },
    async commitPendingPlay() {
      if (!this.pendingPlay) {
        common_vendor.index.showToast({ title: "暂无待确认本攻", icon: "none" });
        return;
      }
      const ev = { ...this.pendingPlay };
      common_vendor.index.showModal({
        title: "确认本攻",
        content: `${this.eventTitle(ev)} 将被结算并写入记录，是否继续？`,
        confirmText: "确认",
        cancelText: "取消",
        success: async (r) => {
          if (!r.confirm)
            return;
          this.pendingPlay = null;
          await this.addEvent(ev);
          this.pendingStatusText = "最近操作：本攻已确认";
          common_vendor.index.showToast({ title: "本攻已确认", icon: "none" });
        }
      });
    },
    cancelPendingPlay() {
      if (!this.pendingPlay)
        return;
      this.pendingPlay = null;
      this.pendingStatusText = "最近操作：本攻已撤销";
      this.soft();
      common_vendor.index.showToast({ title: "已撤销暂存本攻", icon: "none" });
    },
    toggleDrawer() {
      this.drawerOpen = !this.drawerOpen;
      this.soft();
    },
    openFullTimeline() {
      this.fullTimelineOpen = true;
      this.soft();
    },
    openEventCreator() {
      this.soft();
      common_vendor.index.showActionSheet({
        itemList: [
          "推进（run）",
          "传球完成（pass complete）",
          "传球未完成（incomplete）",
          "拦截（INT）",
          "掉球/失误（Fumble）",
          "达阵（TD）",
          "加分成功（XP +1）",
          "两分成功（XP +2）",
          "安全分（Safety +2）",
          "犯规/罚码（Penalty）",
          "弃踢（Punt）",
          "回合结束（Turnover on downs）"
        ],
        success: (res) => {
          const map = {
            0: "run",
            1: "pass_complete",
            2: "incomplete",
            3: "interception",
            4: "fumble",
            5: "touchdown",
            6: "xp1",
            7: "xp2",
            8: "safety",
            9: "penalty",
            10: "punt",
            11: "turnover_on_downs"
          };
          const type = map[res.tapIndex];
          if (!type)
            return;
          this.createEventFlow(type);
        }
      });
    },
    createEventFlow(type) {
      const team = this.possession;
      const mk = (patch) => this.makeEvent({ type, team, ...patch });
      const defenseTeam = this.possession === "home" ? "away" : "home";
      const askCustomYards = (title, fallback, cb) => {
        common_vendor.index.showModal({
          title,
          editable: true,
          placeholderText: "请输入整数码数，如 7 或 -3",
          confirmText: "确定",
          cancelText: "取消",
          success: (r) => {
            if (!r.confirm)
              return;
            const val = Number(String(r.content || "").trim());
            if (!Number.isFinite(val)) {
              common_vendor.index.showToast({ title: "输入无效，使用默认码数", icon: "none" });
              cb(fallback);
              return;
            }
            cb(Math.round(val));
          }
        });
      };
      const askYards = (title, cb) => {
        common_vendor.index.showActionSheet({
          itemList: ["+1", "+3", "+5", "+7", "+10", "+12", "-1", "-5", "自定义输入…"],
          success: (x) => {
            const arr = [1, 3, 5, 7, 10, 12, -1, -5];
            if (x.tapIndex === 8) {
              askCustomYards(title, 0, cb);
              return;
            }
            cb(arr[x.tapIndex] ?? 0);
          }
        });
      };
      if (type === "run" || type === "pass_complete" || type === "penalty") {
        askYards("推进/罚码：选择码数", (yards) => {
          this.queuePendingPlay(mk({ yards }));
        });
        return;
      }
      if (type === "incomplete") {
        this.queuePendingPlay(mk({ yards: 0 }));
        return;
      }
      if (type === "interception") {
        common_vendor.index.showModal({
          title: "抄截",
          content: "是否抄截达阵？",
          confirmText: "是",
          cancelText: "否",
          success: (r) => {
            if (r.confirm) {
              this.queuePendingPlay(this.makeEvent({ type: "touchdown", team: defenseTeam, yards: 0, note: "抄截达阵", uiType: "interception_pick6" }));
              return;
            }
            askYards("抄截回攻：输入返回码数", (yards) => {
              this.queuePendingPlay(
                this.makeEvent({
                  type: "interception_return",
                  team: defenseTeam,
                  yards,
                  returned: true,
                  note: "抄截回攻（可拔旗达阵）"
                })
              );
            });
          }
        });
        return;
      }
      if (type === "fumble") {
        common_vendor.index.showActionSheet({
          itemList: ["无回攻推进（立即交换）", "有回攻推进（选择码数）"],
          success: (r) => {
            if (r.tapIndex === 0)
              this.queuePendingPlay(mk({ yards: 0, returned: false }));
            if (r.tapIndex === 1) {
              askYards("回攻推进：选择码数", (yards) => {
                this.queuePendingPlay(mk({ yards, returned: true }));
              });
            }
          }
        });
        return;
      }
      if (type === "touchdown") {
        this.quickTouchdown();
        return;
      }
      if (type === "xp1" || type === "xp2" || type === "safety") {
        this.queuePendingPlay(mk({ yards: 0 }));
        return;
      }
      if (type === "punt") {
        askYards("弃踢净推进：选择码数（正数=踢远）", (yards) => {
          this.queuePendingPlay(mk({ yards }));
        });
        return;
      }
      if (type === "turnover_on_downs") {
        this.queuePendingPlay(mk({ yards: 0 }));
        return;
      }
      if (type === "kickoff") {
        this.queuePendingPlay(mk({ yards: 0 }));
        return;
      }
    },
    teamLabel(t) {
      return t === "home" ? "主队" : "客队";
    },
    fmtClock(sec) {
      const s = typeof sec === "number" ? sec : this.timeLeft;
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    },
    eventClockText(e) {
      const q = Number(e.quarterAfter || this.quarter || 1);
      return `第${q}节 ${this.fmtClock(e.clock)}`;
    },
    eventTitle(e) {
      const map = {
        kickoff: "开球/开局",
        run: "推进",
        pass_complete: "传球完成",
        incomplete: "传球未完成",
        timeout: "暂停时间（TO）",
        interception: "拦截（INT）",
        fumble: "掉球/失误",
        touchdown: "达阵（+6）",
        xp1: "加分成功（+1）",
        xp2: "两分成功（+2）",
        safety: "安全分（+2）",
        penalty: "罚码",
        punt: "弃踢",
        turnover_on_downs: "回合结束（未过首攻）",
        try_fail: "附加分失败",
        defense_try_return: "附加分防守回攻达阵（防守+2）",
        try_start: "附加分开始",
        possession: "球权转换",
        interception_pick6: "抄截达阵",
        interception_return: "抄截回攻（可拔旗达阵）",
        flag_pull: "被拔旗",
        dead_ball: "死球",
        gain: "推进",
        turnover: "换边",
        end_of_drive: "回合结束"
      };
      const key = e.uiType || e.type;
      return map[key] || map[e.type] || e.type;
    },
    eventSubtitle(e) {
      const parts = [];
      if (typeof e.downBefore === "number" && typeof e.toGoBefore === "number" && typeof e.ballOnBefore === "number") {
        parts.push(`${this.teamLabel(e.team)} ${e.downBefore}${this.downSuffixFor(e.downBefore)} & ${e.toGoBefore}（${e.ballOnBefore}码线）`);
      }
      parts.push(`→ ${this.eventTitle(e)}`);
      if (typeof e.downAfter === "number" && typeof e.toGoAfter === "number")
        parts.push(`👉 ${e.downAfter}${this.downSuffixFor(e.downAfter)} & ${e.toGoAfter}`);
      if (e.note)
        parts.push(e.note);
      return parts.join(" · ");
    },
    downSuffixFor(d) {
      if (d === 1)
        return "st";
      if (d === 2)
        return "nd";
      if (d === 3)
        return "rd";
      return "th";
    },
    makeEvent({ type, team, yards = 0, returned = false, note = "", uiType = "", receiverId = "", interceptorId = "", manualState = null }) {
      const standardEvent = this.toStandardEvent(type);
      return {
        id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
        type: standardEvent,
        uiType: uiType || type,
        standardEvent,
        team,
        // home/away
        yards,
        returned,
        clock: this.timeLeft,
        // derived snapshots after apply:
        downAfter: null,
        toGoAfter: null,
        ballOnAfter: null,
        possessionAfter: null,
        ballCarrierIdAfter: null,
        scoreAfter: null,
        seriesStartBallOnAfter: null,
        receiverId,
        interceptorId,
        manualState,
        note
      };
    },
    async persistEvents() {
      common_vendor.index.setStorageSync("ff_events_v1", this.events);
      try {
        await this.syncRemoteMatchState();
      } catch (error) {
        this.notifySyncError("比赛状态同步失败", error);
      }
    },
    async addEvent(e) {
      this.pushHistory();
      const rawType = e.uiType || e.rawType || e.type;
      const standardEvent = e.standardEvent || this.toStandardEvent(e.type);
      e.type = standardEvent;
      e.standardEvent = standardEvent;
      e.uiType = rawType;
      this.events.push(e);
      this.replayFrom(Math.max(0, this.events.length - 1));
      const latest = this.events[this.events.length - 1];
      if (latest == null ? void 0 : latest.firstDownAwarded)
        common_vendor.index.showToast({ title: "🔥 首攻！", icon: "none" });
      if (latest == null ? void 0 : latest.possessionSwitched)
        common_vendor.index.showToast({ title: "球权交换", icon: "none" });
      await this.persistEvents();
      if (this.activeMatchId) {
        try {
          const created = await api_match.apiCreateMatchEvent(this.activeMatchId, {
            type: e.type,
            uiType: e.uiType,
            team: e.team,
            yards: e.yards,
            returned: e.returned,
            clock: e.clock,
            note: e.note,
            standardEvent: e.standardEvent
          });
          if (created == null ? void 0 : created.id)
            this.events[this.events.length - 1].id = created.id;
        } catch (error) {
          this.notifySyncError("事件写入后端失败", error);
        }
      }
      this.soft();
    },
    editEvent(idx) {
      const e = this.events[idx];
      if (!e)
        return;
      this.soft();
      common_vendor.index.showActionSheet({
        itemList: ["修改码数", "修改归属队伍", "删除这条", "在此处之后全部清空"],
        success: (r) => {
          var _a;
          if (r.tapIndex === 0) {
            common_vendor.index.showActionSheet({
              itemList: ["+1", "+3", "+5", "+8", "+10", "-1", "-5", "置为 0"],
              success: async (x) => {
                const arr = [1, 3, 5, 8, 10, -1, -5];
                const next = x.tapIndex === 7 ? 0 : arr[x.tapIndex];
                if (typeof next !== "number")
                  return;
                this.events[idx] = { ...e, yards: next, standardEvent: this.toStandardEvent(e.type) };
                this.replayFrom(idx);
                await this.persistEvents();
                if (this.activeMatchId && e.id) {
                  try {
                    await api_match.apiUpdateMatchEvent(this.activeMatchId, e.id, {
                      yards: next,
                      standardEvent: this.toStandardEvent(e.type)
                    });
                  } catch (error) {
                    this.notifySyncError("事件更新失败", error);
                  }
                }
              }
            });
            return;
          }
          if (r.tapIndex === 1) {
            this.events[idx] = {
              ...e,
              team: e.team === "home" ? "away" : "home",
              standardEvent: this.toStandardEvent(e.type)
            };
            this.replayFrom(idx);
            this.persistEvents();
            if (this.activeMatchId && e.id) {
              api_match.apiUpdateMatchEvent(this.activeMatchId, e.id, {
                team: this.events[idx].team,
                standardEvent: this.toStandardEvent(e.type)
              }).catch((error) => {
                this.notifySyncError("事件更新失败", error);
              });
            }
            return;
          }
          if (r.tapIndex === 2) {
            this.events.splice(idx, 1);
            this.replayFrom(Math.max(0, idx - 1));
            this.persistEvents();
            if (this.activeMatchId && e.id) {
              api_match.apiDeleteMatchEvent(this.activeMatchId, e.id).catch((error) => {
                this.notifySyncError("事件删除失败", error);
              });
            }
            return;
          }
          if (r.tapIndex === 3) {
            this.events = this.events.slice(0, idx + 1);
            this.replayFrom(0);
            this.persistEvents();
            if (this.activeMatchId) {
              api_match.apiTruncateMatchEvents(this.activeMatchId, (_a = this.events[this.events.length - 1]) == null ? void 0 : _a.id).catch((error) => {
                this.notifySyncError("事件截断失败", error);
              });
            }
          }
        }
      });
    },
    resetToKickoff() {
      common_vendor.index.showModal({
        title: "重置",
        content: "清空所有事件并回到开局？",
        confirmText: "重置",
        success: async (r) => {
          if (!r.confirm)
            return;
          await this.applyKickoffReset();
          this.soft();
        }
      });
    },
    handlePlay(state, ev) {
      return utils_ruleEngine.applyPlayEvent(state, ev, this.toStandardEvent);
    },
    replayFrom(startIdx) {
      var _a, _b, _c, _d, _e, _f, _g;
      let state = {
        homeScore: 24,
        awayScore: 17,
        quarter: this.quarter,
        timeLeft: this.timeLeft,
        down: 1,
        toGo: 10,
        ballOn: 15,
        possession: "home",
        ballCarrierId: this.ballCarrierId || "qb"
      };
      state = {
        homeScore: this.homeScore,
        awayScore: this.awayScore,
        quarter: this.quarter,
        timeLeft: this.timeLeft,
        down: this.down,
        toGo: this.toGo,
        ballOn: this.ballOn,
        possession: this.possession,
        ballCarrierId: this.ballCarrierId
      };
      const base = {
        homeScore: 0,
        awayScore: 0,
        quarter: 1,
        timeLeft: this.timeLeft,
        down: 1,
        toGo: 10,
        ballOn: 25,
        // 50码场简化：默认从 25 开始进攻（距端区 25）
        possession: "home",
        ballCarrierId: "qb",
        seriesStartBallOn: 25,
        lastPlayFromBallOn: null,
        lastPlayToBallOn: null,
        lastPlayYards: null,
        drive: {
          offense: "home",
          startYard: 25,
          plays: [],
          result: "ongoing"
        },
        drives: []
      };
      state = { ...base };
      for (let i = 0; i < this.events.length; i++) {
        const ev = {
          ...this.events[i],
          type: ((_a = this.events[i]) == null ? void 0 : _a.type) || this.toStandardEvent((_b = this.events[i]) == null ? void 0 : _b.type),
          standardEvent: ((_c = this.events[i]) == null ? void 0 : _c.standardEvent) || ((_d = this.events[i]) == null ? void 0 : _d.type) || this.toStandardEvent((_e = this.events[i]) == null ? void 0 : _e.type),
          uiType: ((_f = this.events[i]) == null ? void 0 : _f.uiType) || ((_g = this.events[i]) == null ? void 0 : _g.type)
        };
        ev.downBefore = state.down;
        ev.toGoBefore = state.toGo;
        ev.ballOnBefore = state.ballOn;
        ev.possessionBefore = state.possession;
        state = this.handlePlay(state, ev);
        if ((ev == null ? void 0 : ev.manualState) && typeof ev.manualState === "object") {
          const ms = ev.manualState;
          if (Number.isFinite(Number(ms.down)))
            state.down = Math.max(1, Math.min(3, Math.round(Number(ms.down))));
          if (Number.isFinite(Number(ms.toGo)))
            state.toGo = Math.max(0, Math.round(Number(ms.toGo)));
          if (Number.isFinite(Number(ms.ballOn)))
            state.ballOn = Math.max(0, Math.min(50, Math.round(Number(ms.ballOn))));
          if (ms.possession === "home" || ms.possession === "away")
            state.possession = ms.possession;
          if (ms.ballCarrierId)
            state.ballCarrierId = ms.ballCarrierId;
        }
        if (ev.uiType === "pass_complete" && ev.receiverId && state.possession === ev.team) {
          state.ballCarrierId = ev.receiverId;
        }
        if (ev.uiType === "interception" && ev.interceptorId && state.possession === ev.team) {
          state.ballCarrierId = ev.interceptorId;
        }
        if (ev.uiType === "interception_pick6" && ev.interceptorId) {
          state.ballCarrierId = ev.interceptorId;
        }
        const firstDownAwarded = (ev.type === "gain" || ev.type === "penalty") && Number(ev.toGoBefore) > 0 && state.down === 1 && state.toGo === 10 && state.possession === ev.possessionBefore;
        const possessionSwitched = state.possession !== ev.possessionBefore;
        this.events[i] = {
          ...ev,
          firstDownAwarded,
          possessionSwitched,
          quarterAfter: state.quarter,
          downAfter: state.down,
          toGoAfter: state.toGo,
          ballOnAfter: state.ballOn,
          possessionAfter: state.possession,
          ballCarrierIdAfter: state.ballCarrierId,
          scoreAfter: { home: state.homeScore, away: state.awayScore },
          seriesStartBallOnAfter: state.seriesStartBallOn,
          driveAfter: state.drive ? { ...state.drive, plays: [...state.drive.plays || []] } : null
        };
      }
      this.homeScore = state.homeScore;
      this.awayScore = state.awayScore;
      this.quarter = state.quarter;
      this.timeLeft = state.timeLeft;
      this.down = state.down;
      this.toGo = state.toGo;
      this.ballOn = state.ballOn;
      this.possession = state.possession;
      this.seriesStartBallOn = state.seriesStartBallOn;
      this.lastPlayFromBallOn = state.lastPlayFromBallOn;
      this.lastPlayToBallOn = state.lastPlayToBallOn;
      this.lastPlayYards = state.lastPlayYards;
      this.drive = state.drive ? { ...state.drive, plays: [...state.drive.plays || []] } : null;
      this.drives = Array.isArray(state.drives) ? state.drives.map((d) => ({ ...d, plays: [...d.plays || []] })) : [];
      this.ballCarrierId = state.ballCarrierId || (state.possession === "home" ? "qb" : "cb1");
    },
    soft() {
      try {
        common_vendor.index.vibrateShort({ type: "light" });
      } catch {
      }
    },
    heavy() {
      try {
        common_vendor.index.vibrateShort({ type: "heavy" });
      } catch {
      }
    },
    notifySyncError(message, error) {
      const now = Date.now();
      if (now - this.lastSyncToastAt < 2e3)
        return;
      this.lastSyncToastAt = now;
      common_vendor.index.showToast({ title: (error == null ? void 0 : error.message) || message, icon: "none" });
    },
    pushHistory() {
      const snap = {
        homeScore: this.homeScore,
        awayScore: this.awayScore,
        quarter: this.quarter,
        timeLeft: this.timeLeft,
        down: this.down,
        toGo: this.toGo,
        ballOn: this.ballOn,
        possession: this.possession,
        ballCarrierId: this.ballCarrierId,
        drive: this.drive ? { ...this.drive, plays: [...this.drive.plays || []] } : null,
        drives: this.drives.map((d) => ({ ...d, plays: [...d.plays || []] })),
        players: this.players.map((p) => ({ ...p })),
        events: this.events.map((e) => ({ ...e }))
      };
      this.history.unshift(snap);
      this.history = this.history.slice(0, 20);
    },
    undo() {
      if (!this.history.length) {
        common_vendor.index.showToast({ title: "暂无可撤销操作", icon: "none" });
        return;
      }
      const s = this.history.shift();
      this.homeScore = s.homeScore;
      this.awayScore = s.awayScore;
      this.quarter = s.quarter;
      this.timeLeft = s.timeLeft;
      this.down = s.down;
      this.toGo = s.toGo;
      this.ballOn = s.ballOn;
      this.possession = s.possession;
      this.ballCarrierId = s.ballCarrierId;
      this.drive = s.drive || null;
      this.drives = s.drives || [];
      this.players = s.players;
      this.events = s.events || [];
      this.selectedId = "";
      this.soft();
      common_vendor.index.showToast({ title: "已撤销", icon: "none" });
    },
    openMenu() {
      this.menuOpen = true;
      this.soft();
    },
    closeMenu() {
      this.menuOpen = false;
    },
    pickMenu(key) {
      this.menuOpen = false;
      if (key === "bind")
        this.openBind();
      if (key === "starters")
        this.openStarters();
      if (key === "resetScore")
        this.resetScoreboard();
      if (key === "resetFormation")
        this.resetPlayers();
    },
    openBind() {
      var _a, _b;
      this.bindOpen = true;
      this.bindErr = "";
      const link = common_vendor.index.getStorageSync("ff_record_teamlink_v1") || {};
      this.bindHomeId = link.homeId || ((_a = this.homeTeam) == null ? void 0 : _a.id) || "";
      this.bindAwayId = link.awayId || ((_b = this.awayTeam) == null ? void 0 : _b.id) || "";
    },
    closeBind() {
      this.bindOpen = false;
    },
    async saveBind() {
      const homeId = String(this.bindHomeId || "").trim();
      const awayId = String(this.bindAwayId || "").trim();
      this.bindErr = "";
      const home = utils_teamStore.findTeamById(homeId);
      const away = utils_teamStore.findTeamById(awayId);
      if (!homeId || !awayId) {
        this.bindErr = "请填写主队和客队的球队ID";
        this.heavy();
        return;
      }
      if (!home || !away) {
        this.bindErr = "未找到对应球队ID（请先在球队页生成/确认ID）";
        this.heavy();
        return;
      }
      if (home.id === away.id) {
        this.bindErr = "主队和客队不能是同一个ID";
        this.heavy();
        return;
      }
      common_vendor.index.setStorageSync("ff_record_teamlink_v1", { homeId, awayId });
      this.homeTeam = home;
      this.awayTeam = away;
      await this.ensureRemoteMatch();
      if (this.activeMatchId) {
        try {
          await api_match.apiBindMatchTeams(this.activeMatchId, { homeTeamId: homeId, awayTeamId: awayId });
        } catch (error) {
          this.notifySyncError("绑定主客队失败", error);
        }
      }
      this.syncFormationFromTeams();
      this.bindOpen = false;
      this.soft();
      common_vendor.index.showToast({ title: "已绑定球队", icon: "none" });
    },
    openStarters() {
      this.startersOpen = true;
      this.soft();
    },
    closeStarters() {
      this.startersOpen = false;
    },
    async toggleStarter(side, playerId) {
      var _a, _b;
      const team = side === "away" ? this.awayTeam : this.homeTeam;
      if (!team)
        return;
      const list = team.players || [];
      const idx = list.findIndex((p) => p.id === playerId);
      if (idx < 0)
        return;
      list[idx].active = !list[idx].active;
      const updated = { ...team, players: list };
      if (side === "away")
        this.awayTeam = updated;
      else
        this.homeTeam = updated;
      utils_teamStore.setTeam(side, updated);
      if (this.activeMatchId) {
        try {
          await api_match.apiSetStarters(this.activeMatchId, {
            homeStarterPlayerIds: (((_a = this.homeTeam) == null ? void 0 : _a.players) || []).filter((p) => p.active).map((p) => p.id),
            awayStarterPlayerIds: (((_b = this.awayTeam) == null ? void 0 : _b.players) || []).filter((p) => p.active).map((p) => p.id)
          });
        } catch (error) {
          this.notifySyncError("首发同步失败", error);
        }
      }
      this.syncFormationFromTeams();
      this.soft();
    },
    toggleTheme() {
      this.theme = this.theme === "dark" ? "light" : "dark";
      common_vendor.index.setStorageSync("proto_theme", this.theme);
      this.soft();
    },
    setClockRunning(running) {
      if (running) {
        if (this.timeLeft <= 0) {
          this.clockRunning = false;
          this.stopTicker();
          return false;
        }
        this.clockRunning = true;
        this.startTicker();
        return true;
      }
      this.clockRunning = false;
      this.stopTicker();
      return true;
    },
    async applyKickoffReset() {
      this.pushHistory();
      this.homeScore = 0;
      this.awayScore = 0;
      this.quarter = 1;
      this.timeLeft = 12 * 60;
      this.setClockRunning(false);
      this.events = [this.makeEvent({ type: "kickoff", team: "home", note: "开局" })];
      this.pendingPlay = null;
      this.replayFrom(0);
      await this.persistEvents();
      if (this.activeMatchId) {
        try {
          await api_match.apiResetMatch(this.activeMatchId);
        } catch (error) {
          this.notifySyncError("比赛重置失败", error);
        }
      }
    },
    async resetScoreboard() {
      await this.applyKickoffReset();
      this.soft();
      common_vendor.index.showToast({ title: "已重置", icon: "none" });
    },
    resetPlayers() {
      this.pushHistory();
      this.players = [
        { id: "wr1", side: "off", code: "WR1", name: "外接手1", x: 40, y: 22 },
        { id: "wr3", side: "off", code: "WR3", name: "外接手3", x: 40, y: 34 },
        { id: "qb", side: "off", code: "QB", name: "四分卫", x: 40, y: 46 },
        { id: "c", side: "off", code: "C", name: "中锋", x: 40, y: 58 },
        { id: "wr2", side: "off", code: "WR2", name: "外接手2", x: 40, y: 70 },
        { id: "cb1", side: "def", code: "CB1", name: "角卫1", x: 60, y: 22 },
        { id: "s1", side: "def", code: "S1", name: "安全卫1", x: 60, y: 34 },
        { id: "dl", side: "def", code: "DL", name: "中线防守线", x: 60, y: 46 },
        { id: "s2", side: "def", code: "S2", name: "安全卫2", x: 60, y: 58 },
        { id: "cb2", side: "def", code: "CB2", name: "角卫2", x: 60, y: 70 }
      ];
      this.ballCarrierId = "qb";
      this.selectedId = "";
      this.soft();
      common_vendor.index.showToast({ title: "站位已恢复", icon: "none" });
    },
    cycleQuarter() {
      this.pushHistory();
      this.quarter = this.quarter >= 4 ? 1 : this.quarter + 1;
      this.soft();
    },
    toggleClock() {
      if (this.clockRunning) {
        this.setClockRunning(false);
        this.soft();
        return;
      }
      if (!this.setClockRunning(true)) {
        common_vendor.index.showToast({ title: "本节已结束", icon: "none" });
        return;
      }
      this.soft();
    },
    togglePauseClock() {
      this.pausePulse = true;
      setTimeout(() => this.pausePulse = false, 220);
      const isRunning = this.clockRunning || !!this.ticker;
      if (isRunning) {
        this.setClockRunning(false);
        this.soft();
        common_vendor.index.showToast({ title: "比赛暂停", icon: "none" });
        return;
      }
      if (this.timeLeft <= 0) {
        common_vendor.index.showToast({ title: "本节已结束", icon: "none" });
        return;
      }
      this.setClockRunning(true);
      if (!this.ticker)
        this.startTicker();
      this.tickerLastAt = Date.now();
      this.soft();
      common_vendor.index.showToast({ title: "比赛继续", icon: "none" });
    },
    quickFlipPossession() {
      this.swapPulse = true;
      setTimeout(() => this.swapPulse = false, 240);
      this.pushHistory();
      const next = this.possession === "home" ? "away" : "home";
      const carrier = next === "home" ? "qb" : "cb1";
      const ev = this.makeEvent({
        type: "possession",
        team: next,
        yards: 0,
        note: `顶部切换球权 → ${this.teamLabel(next)}`,
        manualState: {
          possession: next,
          ballCarrierId: carrier
        }
      });
      this.events.push(ev);
      this.possession = next;
      this.ballCarrierId = carrier;
      this.persistEvents();
      this.replayFrom(0);
      this.soft();
      common_vendor.index.showToast({ title: `球权：${this.teamLabel(next)}`, icon: "none" });
    },
    quickPenalty() {
      common_vendor.index.showActionSheet({
        itemList: ["进攻犯规", "防守犯规", "其他犯规"],
        success: (res) => {
          const map = ["offense", "defense", "other"];
          const key = map[res.tapIndex];
          if (!key)
            return;
          this.pickPenaltyName(key);
        }
      });
    },
    pickPenaltyName(category) {
      var _a;
      const dict = {
        offense: { title: "进攻犯规", team: this.possession },
        defense: { title: "防守犯规", team: this.possession === "home" ? "away" : "home" },
        other: { title: "其他犯规", team: this.possession }
      };
      const cfg = dict[category];
      if (!cfg)
        return;
      const options = Array.isArray((_a = this.penaltyCatalog) == null ? void 0 : _a[category]) ? this.penaltyCatalog[category] : [];
      if (!options.length) {
        this.askPenaltyNameInput(cfg.title, cfg.team);
        return;
      }
      common_vendor.index.showActionSheet({
        itemList: [...options.map((x) => (x == null ? void 0 : x.name) || String(x)), "自定义输入…"],
        success: (res) => {
          if (res.tapIndex === options.length) {
            this.askPenaltyNameInput(cfg.title, cfg.team);
            return;
          }
          const picked = options[res.tapIndex];
          if (!picked)
            return;
          this.submitPenaltyRecord(cfg.title, picked, cfg.team, category);
        }
      });
    },
    askPenaltyNameInput(categoryTitle, team) {
      common_vendor.index.showModal({
        title: categoryTitle,
        editable: true,
        placeholderText: "输入具体犯规名称",
        confirmText: "确定",
        cancelText: "取消",
        success: (r) => {
          if (!r.confirm)
            return;
          const name = String(r.content || "").trim();
          if (!name) {
            common_vendor.index.showToast({ title: "请先输入犯规名称", icon: "none" });
            return;
          }
          this.submitPenaltyRecord(categoryTitle, name, team);
        }
      });
    },
    openPenaltyOffenderPanel(ctx, candidates) {
      this.pendingPenaltyCtx = ctx;
      this.penaltyOffenderCandidates = candidates;
      this.penaltyOffenderOpen = true;
      this.soft();
    },
    closePenaltyOffenderPanel() {
      this.penaltyOffenderOpen = false;
      this.penaltyOffenderCandidates = [];
      this.pendingPenaltyCtx = null;
    },
    submitPenaltyOffender(player) {
      if (!player)
        return;
      const ctx = this.pendingPenaltyCtx;
      this.closePenaltyOffenderPanel();
      if (!ctx)
        return;
      this.commitPenaltyRecord({ ...ctx, offenderCode: player.code });
    },
    submitPenaltyRecord(categoryTitle, pickedRuleOrName, team, category) {
      const rule = typeof pickedRuleOrName === "string" ? { name: pickedRuleOrName } : pickedRuleOrName;
      const name = (rule == null ? void 0 : rule.name) || "犯规";
      const offenseTeam = this.possession;
      const offenseSide = offenseTeam === "home" ? "off" : "def";
      const defenseSide = offenseTeam === "home" ? "def" : "off";
      const offenderCandidates = category === "defense" ? this.players.filter((p) => p.side === defenseSide).slice(0, 5) : this.players.filter((p) => p.side === offenseSide).slice(0, 5);
      const baseCtx = {
        categoryTitle,
        foulName: name,
        team,
        category,
        rule,
        offenderCode: ""
      };
      if (rule == null ? void 0 : rule.spotFoulFirstDown) {
        common_vendor.index.showModal({
          title: `${categoryTitle}：${name}`,
          content: "请输入犯规点码线（0-50），将自动首攻",
          editable: true,
          placeholderText: "例如 32",
          confirmText: "确定",
          cancelText: "取消",
          success: (r) => {
            if (!r.confirm)
              return;
            const val = Number(String(r.content || "").trim());
            if (!Number.isFinite(val)) {
              common_vendor.index.showToast({ title: "输入无效", icon: "none" });
              return;
            }
            const spot = Math.max(0, Math.min(50, Math.round(val)));
            const nextCtx = {
              ...baseCtx,
              yards: 0,
              manualState: { down: 1, toGo: 10, ballOn: spot, possession: this.possession, ballCarrierId: this.ballCarrierId },
              detail: `犯规点 ${spot}码线 · 自动首攻`
            };
            if (rule.needsOffender) {
              this.openPenaltyOffenderPanel(nextCtx, offenderCandidates);
              return;
            }
            this.commitPenaltyRecord(nextCtx);
          }
        });
        return;
      }
      const askYardsAndGo = (yards) => {
        const y = Number(yards) || 0;
        const detailParts = [];
        if (y === 0)
          detailParts.push("罚0码");
        else
          detailParts.push(`${y > 0 ? "进" : "退"}${Math.abs(y)}码`);
        if (rule == null ? void 0 : rule.loseDown)
          detailParts.push(`丢${rule.loseDown}档`);
        if (rule == null ? void 0 : rule.autoFirstDown)
          detailParts.push("自动首攻");
        const nextCtx = {
          ...baseCtx,
          yards: y,
          manualState: this.penaltyManualStateFromRule(rule, y),
          detail: detailParts.join(" · ")
        };
        if (rule == null ? void 0 : rule.needsOffender) {
          this.openPenaltyOffenderPanel(nextCtx, offenderCandidates);
          return;
        }
        this.commitPenaltyRecord(nextCtx);
      };
      if (Array.isArray(rule == null ? void 0 : rule.yardsRange)) {
        const [a, b] = rule.yardsRange;
        const opts = [a, b].filter((x) => Number.isFinite(Number(x)));
        common_vendor.index.showActionSheet({
          itemList: [...opts.map((n) => `${n > 0 ? "进" : "退"}${Math.abs(n)}码`), "自定义输入…"],
          success: (res) => {
            if (res.tapIndex === opts.length) {
              common_vendor.index.showModal({
                title: `${categoryTitle}：${name}`,
                editable: true,
                placeholderText: "输入罚码（整数）",
                confirmText: "确定",
                cancelText: "取消",
                success: (r) => {
                  if (!r.confirm)
                    return;
                  const v = Number(String(r.content || "").trim());
                  if (!Number.isFinite(v)) {
                    common_vendor.index.showToast({ title: "输入无效", icon: "none" });
                    return;
                  }
                  askYardsAndGo(Math.round(v));
                }
              });
              return;
            }
            askYardsAndGo(opts[res.tapIndex] ?? 0);
          }
        });
        return;
      }
      askYardsAndGo(Number(rule == null ? void 0 : rule.yards) || 0);
    },
    penaltyManualStateFromRule(rule, yards) {
      const ms = {
        down: this.down,
        toGo: this.toGo,
        ballOn: this.ballOn,
        possession: this.possession,
        ballCarrierId: this.ballCarrierId
      };
      if (rule == null ? void 0 : rule.loseDown)
        ms.down = Math.max(1, Math.min(3, (Number(this.down) || 1) + Number(rule.loseDown)));
      if (rule == null ? void 0 : rule.autoFirstDown) {
        const nextBallOn = Math.max(0, Math.min(50, Math.round((Number(this.ballOn) || 0) - (Number(yards) || 0))));
        ms.down = 1;
        ms.toGo = 10;
        ms.ballOn = nextBallOn;
      }
      return ms;
    },
    commitPenaltyRecord(ctx) {
      const offenderPart = ctx.offenderCode ? ` · 犯规人：${ctx.offenderCode}` : "";
      const detailPart = ctx.detail ? `（${ctx.detail}）` : "";
      this.queuePendingPlay(
        this.makeEvent({
          type: "penalty",
          team: ctx.team,
          yards: Number(ctx.yards) || 0,
          note: `${ctx.categoryTitle}：${ctx.foulName}${detailPart}${offenderPart}`,
          manualState: ctx.manualState || null
        })
      );
    },
    quickDeadBall() {
      const offenseSide = this.possession === "home" ? "off" : "def";
      const candidates = this.players.filter((p) => p.side === offenseSide).slice(0, 5);
      if (!candidates.length) {
        common_vendor.index.showToast({ title: "未找到进攻方球员", icon: "none" });
        return;
      }
      this.deadBallCandidates = candidates;
      this.deadBallOpen = true;
      this.soft();
    },
    closeDeadBallPanel() {
      this.deadBallOpen = false;
      this.deadBallCandidates = [];
    },
    async submitDeadBall(player) {
      if (!player)
        return;
      try {
        await this.addEvent(
          this.makeEvent({
            type: "run",
            uiType: "dead_ball",
            team: this.possession,
            yards: 0,
            note: `失误人员：${player.code}`
          })
        );
        this.closeDeadBallPanel();
        common_vendor.index.showToast({ title: "死球已记录", icon: "none" });
      } catch (e) {
        common_vendor.index.showToast({ title: "记录失败，请重试", icon: "none" });
      }
    },
    quickInterception() {
      const defenseTeam = this.possession === "home" ? "away" : "home";
      this.queuePendingPlay(
        this.makeEvent({
          type: "interception_return",
          team: defenseTeam,
          yards: 0,
          returned: false,
          note: "抄截回攻（可后续拔旗/达阵）"
        })
      );
    },
    quickFlagPull() {
      this.flagPullOpen = true;
      this.flagPullDefenderId = "";
      this.flagPullCarrierId = this.ballCarrierId || "";
      this.soft();
    },
    closeFlagPullPicker() {
      this.flagPullOpen = false;
      this.flagPullDefenderId = "";
      this.flagPullCarrierId = "";
    },
    pickFlagDefender(playerId) {
      this.flagPullDefenderId = playerId;
      this.soft();
    },
    pickFlagCarrier(playerId) {
      if (!this.flagPullDefenderId) {
        common_vendor.index.showToast({ title: "请先选择防守方球员", icon: "none" });
        return;
      }
      this.flagPullCarrierId = playerId;
      this.soft();
    },
    confirmFlagPull() {
      if (!this.flagPullDefenderId) {
        common_vendor.index.showToast({ title: "请先选择防守方球员", icon: "none" });
        return;
      }
      if (!this.flagPullCarrierId) {
        common_vendor.index.showToast({ title: "请选择进攻方球员", icon: "none" });
        return;
      }
      const defender = this.players.find((p) => p.id === this.flagPullDefenderId);
      const carrier = this.players.find((p) => p.id === this.flagPullCarrierId);
      const defenderCode = (defender == null ? void 0 : defender.code) || "防守队员";
      const carrierCode = (carrier == null ? void 0 : carrier.code) || "进攻队员";
      this.flagPullOpen = false;
      this.queuePendingPlay(
        this.makeEvent({
          type: "run",
          uiType: "flag_pull",
          team: this.possession,
          yards: 0,
          note: `${defenderCode} 拔旗 ${carrierCode}`
        })
      );
      this.flagPullDefenderId = "";
      this.flagPullCarrierId = "";
    },
    quickFumble() {
      this.queuePendingPlay(
        this.makeEvent({
          type: "fumble",
          team: this.possession,
          yards: 0,
          returned: false,
          note: "掉球（可编辑是否回攻/码数）"
        })
      );
    },
    promptConversionAfterTouchdown(scoringTeam) {
      const defenseTeam = scoringTeam === "home" ? "away" : "home";
      common_vendor.index.showActionSheet({
        itemList: ["1分（5码线，仅传球）", "2分（10码线，可传可跑）"],
        success: (pick) => {
          if (pick.tapIndex === 0) {
            common_vendor.index.showActionSheet({
              itemList: ["1分成功（+1）", "1分失败（+0）"],
              success: async (r) => {
                if (r.tapIndex === 0) {
                  await this.addEvent(
                    this.makeEvent({
                      type: "xp1",
                      team: scoringTeam,
                      yards: 0,
                      note: "附加分：1分成功（5码线，仅传球）"
                    })
                  );
                  return;
                }
                await this.addEvent(
                  this.makeEvent({
                    type: "try_fail",
                    team: scoringTeam,
                    yards: 0,
                    note: "附加分：1分失败（5码线，仅传球）"
                  })
                );
              }
            });
            return;
          }
          if (pick.tapIndex === 1) {
            common_vendor.index.showActionSheet({
              itemList: ["2分成功（+2）", "2分失败（+0）", "防守抄截/掉球回攻达阵（防守+2）"],
              success: async (r) => {
                if (r.tapIndex === 0) {
                  await this.addEvent(
                    this.makeEvent({
                      type: "xp2",
                      team: scoringTeam,
                      yards: 0,
                      note: "附加分：2分成功（10码线，可传可跑）"
                    })
                  );
                  return;
                }
                if (r.tapIndex === 1) {
                  await this.addEvent(
                    this.makeEvent({
                      type: "try_fail",
                      team: scoringTeam,
                      yards: 0,
                      note: "附加分：2分失败（10码线，可传可跑）"
                    })
                  );
                  return;
                }
                await this.addEvent(
                  this.makeEvent({
                    type: "defense_try_return",
                    team: defenseTeam,
                    yards: 0,
                    note: "附加分：防守抄截/掉球回攻达阵，防守+2"
                  })
                );
              }
            });
          }
        }
      });
    },
    async quickTouchdown() {
      const scoringTeam = this.possession;
      let isPickSixFromInterception = false;
      for (let i = this.events.length - 1; i >= 0; i--) {
        const ev = this.events[i];
        if (!ev)
          continue;
        if (ev.type === "turnover")
          break;
        if (ev.type === "interception_return" && ev.team === scoringTeam) {
          isPickSixFromInterception = true;
          break;
        }
      }
      const uiType = isPickSixFromInterception ? "interception_pick6" : "touchdown";
      await this.addEvent(
        this.makeEvent({
          type: "touchdown",
          team: scoringTeam,
          yards: 0,
          uiType,
          note: isPickSixFromInterception ? "抄截达阵" : "达阵（+6）"
        })
      );
      this.pendingStatusText = "最近操作：达阵，等待附加分选择";
      this.soft();
      this.promptConversionAfterTouchdown(scoringTeam);
    },
    openDownRecordPanel() {
      this.soft();
      this.downPanelOpen = true;
    },
    closeDownRecordPanel() {
      this.downPanelOpen = false;
    },
    onDownPanelAction(action) {
      this.closeDownRecordPanel();
      if (action === "manual") {
        this.promptManualDownDistance();
        return;
      }
      if (action === "firstdown") {
        this.recordManualDownEvent({
          type: "end_of_drive",
          note: "首攻达成，重置为 1st & 10",
          manualState: {
            down: 1,
            toGo: 10,
            ballOn: this.ballOn,
            possession: this.possession,
            ballCarrierId: this.ballCarrierId || (this.possession === "home" ? "qb" : "cb1")
          }
        });
        return;
      }
      if (action === "turnover") {
        const next = this.possession === "home" ? "away" : "home";
        this.recordManualDownEvent({
          type: "turnover_on_downs",
          team: this.possession,
          note: "3档失败，球权转换",
          manualState: {
            down: 1,
            toGo: 10,
            ballOn: this.ballOn,
            possession: next,
            ballCarrierId: next === "home" ? "qb" : "cb1"
          }
        });
        return;
      }
      if (action === "offensePenalty") {
        this.recordManualDownEvent({
          type: "penalty",
          team: this.possession,
          yards: -5,
          note: "进攻犯规：退5码，丢一档",
          manualState: {
            down: Math.min(3, (Number(this.down) || 1) + 1),
            toGo: Math.max(0, (Number(this.toGo) || 10) + 5),
            ballOn: Math.max(0, Math.min(50, (Number(this.ballOn) || 0) - 5)),
            possession: this.possession,
            ballCarrierId: this.ballCarrierId
          }
        });
        return;
      }
      if (action === "defensePenalty") {
        this.recordManualDownEvent({
          type: "penalty",
          team: this.possession === "home" ? "away" : "home",
          yards: 5,
          note: "防守犯规：进5码，自动首攻",
          manualState: {
            down: 1,
            toGo: 10,
            ballOn: Math.max(0, Math.min(50, (Number(this.ballOn) || 0) + 5)),
            possession: this.possession,
            ballCarrierId: this.ballCarrierId
          }
        });
      }
    },
    promptManualDownDistance() {
      common_vendor.index.showModal({
        title: "手动调整",
        editable: true,
        placeholderText: "输入格式：DOWN,TOGO,LINE 例如 2,4,32",
        confirmText: "保存",
        cancelText: "取消",
        success: (r) => {
          if (!r.confirm)
            return;
          const raw = String(r.content || "").trim();
          const [d, tg, line] = raw.split(",").map((x) => Number(String(x || "").trim()));
          if (![d, tg, line].every((x) => Number.isFinite(x))) {
            common_vendor.index.showToast({ title: "格式不正确，请用 2,4,32", icon: "none" });
            return;
          }
          this.recordManualDownEvent({
            type: "end_of_drive",
            note: `手动修正：DOWN ${Math.round(d)} / TOGO ${Math.round(tg)} / LINE ${Math.round(line)}`,
            manualState: {
              down: Math.max(1, Math.min(3, Math.round(d))),
              toGo: Math.max(0, Math.round(tg)),
              ballOn: Math.max(0, Math.min(50, Math.round(line))),
              possession: this.possession,
              ballCarrierId: this.ballCarrierId
            }
          });
        }
      });
    },
    recordManualDownEvent({ type = "end_of_drive", team = this.possession, yards = 0, note = "", manualState = null }) {
      this.queuePendingPlay(
        this.makeEvent({
          type,
          team,
          yards,
          note,
          manualState
        })
      );
    },
    startTicker() {
      this.stopTicker();
      this.clockRunning = true;
      this.tickerLastAt = Date.now();
      this.ticker = setInterval(() => {
        if (this.timeLeft <= 0) {
          this.clockRunning = false;
          this.stopTicker();
          this.heavy();
          common_vendor.index.showToast({ title: "本节结束", icon: "none" });
          return;
        }
        const now = Date.now();
        const diffSec = Math.floor((now - this.tickerLastAt) / 1e3);
        if (diffSec <= 0)
          return;
        this.tickerLastAt += diffSec * 1e3;
        this.timeLeft = Math.max(0, Number(this.timeLeft) - diffSec);
        if (this.timeLeft <= 0) {
          this.clockRunning = false;
          this.stopTicker();
          this.heavy();
          common_vendor.index.showToast({ title: "本节结束", icon: "none" });
        }
      }, 250);
    },
    stopTicker() {
      if (this.ticker) {
        clearInterval(this.ticker);
        this.ticker = null;
      }
    },
    ensureClockWatchdog() {
      if (this.clockWatchdog)
        return;
      this.clockWatchdog = setInterval(() => {
        if (this.clockRunning && this.timeLeft > 0 && !this.ticker) {
          this.startTicker();
          return;
        }
        if (!this.clockRunning && this.ticker) {
          this.stopTicker();
        }
      }, 1e3);
    },
    stopClockWatchdog() {
      if (!this.clockWatchdog)
        return;
      clearInterval(this.clockWatchdog);
      this.clockWatchdog = null;
    },
    editScore(side) {
      this.soft();
      this.scoreSheetSide = side;
      this.scoreSheetOpen = true;
    },
    closeScoreSheet() {
      this.scoreSheetOpen = false;
    },
    applyScoreDelta(delta) {
      const side = this.scoreSheetSide;
      if (side !== "home" && side !== "away")
        return;
      this.pushHistory();
      const val = side === "home" ? this.homeScore : this.awayScore;
      const next = Math.max(0, val + delta);
      if (side === "home")
        this.homeScore = next;
      else
        this.awayScore = next;
      this.scoreSheetOpen = false;
      this.soft();
    },
    clearScore() {
      const side = this.scoreSheetSide;
      if (side !== "home" && side !== "away")
        return;
      this.pushHistory();
      if (side === "home")
        this.homeScore = 0;
      else
        this.awayScore = 0;
      this.scoreSheetOpen = false;
      this.soft();
    },
    selectPlayer(p) {
      if (!this.clockRunning) {
        this.handleMultiTap(p);
        return;
      }
      this.selectedId = p.id;
      const playerTeam = p.side === "off" ? "home" : "away";
      const offenseTeam = this.possession;
      const defenseTeam = offenseTeam === "home" ? "away" : "home";
      const prevCarrier = this.players.find((x) => x.id === this.ballCarrierId);
      const fromCode = (prevCarrier == null ? void 0 : prevCarrier.code) || "QB";
      if (playerTeam === offenseTeam) {
        this.queuePendingPlay(
          this.makeEvent({
            type: "pass_complete",
            team: offenseTeam,
            yards: 0,
            receiverId: p.id,
            note: `${fromCode} 传球给 ${p.code}`
          })
        );
        common_vendor.index.showToast({ title: `传球目标：${p.code}（待确认）`, icon: "none" });
      } else {
        common_vendor.index.showModal({
          title: "抄截",
          content: `${p.code} 抄截成功，是否抄截达阵？`,
          confirmText: "是",
          cancelText: "否",
          success: (r) => {
            if (r.confirm) {
              this.queuePendingPlay(
                this.makeEvent({
                  type: "touchdown",
                  team: defenseTeam,
                  yards: 0,
                  interceptorId: p.id,
                  note: `${p.code} 抄截达阵`,
                  uiType: "interception_pick6"
                })
              );
              return;
            }
            this.queuePendingPlay(
              this.makeEvent({
                type: "interception",
                team: defenseTeam,
                yards: 0,
                returned: false,
                interceptorId: p.id,
                note: `${p.code} 抄截`
              })
            );
          }
        });
      }
      this.soft();
    },
    handleMultiTap(p) {
      const id = p.id;
      const now = Date.now();
      const prev = this.tapState[id] || { count: 0, at: 0, timer: null };
      const within = now - prev.at < 420;
      const nextCount = within ? prev.count + 1 : 1;
      if (prev.timer)
        clearTimeout(prev.timer);
      const timer = setTimeout(() => {
        this.tapState[id] = { count: 0, at: 0, timer: null };
      }, 520);
      this.tapState[id] = { count: nextCount, at: now, timer };
      this.selectedId = id;
      if (nextCount === 2) {
        this.dragModeId = this.dragModeId === id ? "" : id;
        this.soft();
        common_vendor.index.showToast({ title: this.dragModeId ? "拖拽模式：按住球员拖动" : "已退出拖拽模式", icon: "none" });
        this.tapState[id] = { count: 0, at: 0, timer: null };
        return;
      }
    },
    openSubstitute(p) {
      this.soft();
      const bench = [
        { code: "WR4", name: "外接手4" },
        { code: "RB1", name: "跑卫1" },
        { code: "TE1", name: "近端锋1" },
        { code: "LB1", name: "线卫1" },
        { code: "CB3", name: "角卫3" },
        { code: "S3", name: "安全卫3" }
      ];
      common_vendor.index.showActionSheet({
        itemList: bench.map((b) => `${b.code} ${b.name}`),
        success: (res) => {
          const pick = bench[res.tapIndex];
          if (!pick)
            return;
          this.pushHistory();
          const idx = this.players.findIndex((x) => x.id === p.id);
          if (idx < 0)
            return;
          this.players.splice(idx, 1, { ...this.players[idx], code: pick.code, name: pick.name });
          this.soft();
          common_vendor.index.showToast({ title: `换人：${pick.code}`, icon: "none" });
        }
      });
    },
    substituteSelected() {
      if (!this.selectedId) {
        common_vendor.index.showToast({ title: "请先选中球员", icon: "none" });
        return;
      }
      const p = this.players.find((x) => x.id === this.selectedId);
      if (!p)
        return;
      this.openSubstitute(p);
    },
    onFieldTap(e) {
      if (!e)
        return;
    },
    onPlayerTouchStart(p, e) {
      var _a, _b;
      if (this.clockRunning)
        return;
      if (this.dragModeId !== p.id)
        return;
      const touch = e && (((_a = e.changedTouches) == null ? void 0 : _a[0]) || ((_b = e.touches) == null ? void 0 : _b[0])) || null;
      if (!touch)
        return;
      const rect = this.fieldRect;
      if (!rect) {
        this.refreshFieldRect();
        return;
      }
      this.dragCtx = {
        id: p.id,
        rect,
        startX: touch.clientX,
        startY: touch.clientY,
        baseX: p.x,
        baseY: p.y,
        moved: false
      };
    },
    onPlayerTouchMove(p, e) {
      var _a, _b;
      if (this.clockRunning)
        return;
      if (!this.dragCtx || this.dragCtx.id !== p.id)
        return;
      const touch = e && (((_a = e.changedTouches) == null ? void 0 : _a[0]) || ((_b = e.touches) == null ? void 0 : _b[0])) || null;
      if (!touch)
        return;
      const { rect, startX, startY, baseX, baseY } = this.dragCtx;
      const dx = (touch.clientX - startX) / rect.width * 100;
      const dy = (touch.clientY - startY) / rect.height * 100;
      const nx = Math.max(6, Math.min(94, baseX + dx));
      const ny = Math.max(6, Math.min(94, baseY + dy));
      const idx = this.players.findIndex((x) => x.id === p.id);
      if (idx < 0)
        return;
      this.dragCtx.moved = true;
      this.players.splice(idx, 1, { ...this.players[idx], x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 });
    },
    onPlayerTouchEnd(p, e) {
      if (this.clockRunning)
        return;
      if (!this.dragCtx || this.dragCtx.id !== p.id)
        return;
      const moved = !!this.dragCtx.moved;
      this.dragCtx = null;
      if (moved) {
        this.pushHistory();
        this.soft();
        common_vendor.index.showToast({ title: "已移动", icon: "none" });
      }
      if (!e)
        return;
    },
    exit() {
      this.soft();
      common_vendor.index.showModal({
        title: "退出",
        content: "返回登录页？",
        confirmText: "返回",
        cancelText: "取消",
        success: (res) => {
          if (!res.confirm)
            return;
          common_vendor.index.reLaunch({ url: "/pages/login/login" });
        }
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
  return common_vendor.e({
    a: common_vendor.t($options.timeText),
    b: common_vendor.o((...args) => $options.toggleClock && $options.toggleClock(...args), "6e"),
    c: $data.clockRunning
  }, $data.clockRunning ? {} : {}, {
    d: $data.pausePulse ? 1 : "",
    e: common_vendor.o((...args) => $options.togglePauseClock && $options.togglePauseClock(...args), "58"),
    f: $data.clockRunning ? "暂停计时" : "继续计时",
    g: common_vendor.t($options.possessionOffenseText),
    h: $data.swapPulse ? 1 : "",
    i: common_vendor.o((...args) => $options.quickFlipPossession && $options.quickFlipPossession(...args), "53"),
    j: $data.topSafePad,
    k: common_vendor.o((...args) => $options.openMenu && $options.openMenu(...args), "15"),
    l: common_vendor.t(((_a = $data.homeTeam) == null ? void 0 : _a.name) || "主队"),
    m: common_vendor.t($data.homeScore),
    n: common_vendor.o(($event) => $options.editScore("home"), "d0"),
    o: common_vendor.t($data.quarter),
    p: common_vendor.o((...args) => $options.cycleQuarter && $options.cycleQuarter(...args), "b5"),
    q: common_vendor.t(((_b = $data.awayTeam) == null ? void 0 : _b.name) || "客队"),
    r: common_vendor.t($data.awayScore),
    s: common_vendor.o(($event) => $options.editScore("away"), "6f"),
    t: common_vendor.o((...args) => $options.exit && $options.exit(...args), "f3"),
    v: common_vendor.t($options.downDisplayText),
    w: common_vendor.t($options.toGoDisplay),
    x: common_vendor.t($options.lineDisplay),
    y: common_vendor.o((...args) => $options.openDownRecordPanel && $options.openDownRecordPanel(...args), "cb"),
    z: common_vendor.f(9, (n, k0, i0) => {
      return {
        a: n
      };
    }),
    A: common_vendor.f($data.yardNums, (n, k0, i0) => {
      return {
        a: common_vendor.t(n),
        b: "t" + n
      };
    }),
    B: common_vendor.f($data.yardNums, (n, k0, i0) => {
      return {
        a: common_vendor.t(n),
        b: "b" + n
      };
    }),
    C: $data.lastPlayYards !== null
  }, $data.lastPlayYards !== null ? {
    D: common_vendor.t($data.lastPlayYards > 0 ? "+" : ""),
    E: common_vendor.t($data.lastPlayYards),
    F: $options.gainTop + "%",
    G: $options.gainHeight + "%"
  } : {}, {
    H: common_vendor.f($data.players, (p, k0, i0) => {
      return common_vendor.e({
        a: common_vendor.t(p.code),
        b: $data.ballCarrierId === p.id
      }, $data.ballCarrierId === p.id ? {} : {}, {
        c: common_vendor.t(p.name),
        d: p.id,
        e: common_vendor.n(p.side),
        f: common_vendor.n({
          selected: $data.selectedId === p.id,
          moving: $data.dragModeId === p.id
        }),
        g: p.x + "%",
        h: p.y + "%",
        i: common_vendor.o(($event) => $options.selectPlayer(p), p.id),
        j: common_vendor.o(($event) => $options.onPlayerTouchStart(p, $event), p.id),
        k: common_vendor.o(($event) => $options.onPlayerTouchMove(p, $event), p.id),
        l: common_vendor.o(($event) => $options.onPlayerTouchEnd(p, $event), p.id)
      });
    }),
    I: common_vendor.o((...args) => $options.onFieldTap && $options.onFieldTap(...args), "c9"),
    J: common_vendor.o((...args) => $options.noop && $options.noop(...args), "ad"),
    K: !$data.selectedId ? 1 : "",
    L: common_vendor.o((...args) => $options.substituteSelected && $options.substituteSelected(...args), "c4"),
    M: common_vendor.o((...args) => $options.undo && $options.undo(...args), "0a"),
    N: common_vendor.o((...args) => $options.quickDeadBall && $options.quickDeadBall(...args), "0d"),
    O: common_vendor.o((...args) => $options.quickFlagPull && $options.quickFlagPull(...args), "6f"),
    P: common_vendor.o((...args) => $options.quickFumble && $options.quickFumble(...args), "17"),
    Q: common_vendor.o((...args) => $options.quickTouchdown && $options.quickTouchdown(...args), "ed"),
    R: common_vendor.o((...args) => $options.quickInterception && $options.quickInterception(...args), "51"),
    S: common_vendor.o((...args) => $options.quickPenalty && $options.quickPenalty(...args), "80"),
    T: $data.selectedId
  }, $data.selectedId ? {
    U: common_vendor.t($options.selectedLabel)
  } : {}, {
    V: $data.scoreSheetOpen
  }, $data.scoreSheetOpen ? {
    W: common_vendor.o((...args) => $options.closeScoreSheet && $options.closeScoreSheet(...args), "c9"),
    X: common_vendor.t($data.scoreSheetSide === "home" ? "主队" : "客队"),
    Y: common_vendor.o((...args) => $options.closeScoreSheet && $options.closeScoreSheet(...args), "5d"),
    Z: common_vendor.o(($event) => $options.applyScoreDelta(1), "48"),
    aa: common_vendor.o(($event) => $options.applyScoreDelta(2), "12"),
    ab: common_vendor.o(($event) => $options.applyScoreDelta(6), "b9"),
    ac: common_vendor.o(($event) => $options.applyScoreDelta(-1), "de"),
    ad: common_vendor.o((...args) => $options.clearScore && $options.clearScore(...args), "83")
  } : {}, {
    ae: $data.menuOpen
  }, $data.menuOpen ? {
    af: common_vendor.o((...args) => $options.closeMenu && $options.closeMenu(...args), "55"),
    ag: common_vendor.o((...args) => $options.closeMenu && $options.closeMenu(...args), "a6"),
    ah: common_vendor.o(($event) => $options.pickMenu("bind"), "e9"),
    ai: common_vendor.o(($event) => $options.pickMenu("starters"), "63"),
    aj: common_vendor.o(($event) => $options.pickMenu("resetScore"), "df"),
    ak: common_vendor.o(($event) => $options.pickMenu("resetFormation"), "be")
  } : {}, {
    al: $data.downPanelOpen
  }, $data.downPanelOpen ? {
    am: common_vendor.o((...args) => $options.closeDownRecordPanel && $options.closeDownRecordPanel(...args), "44"),
    an: common_vendor.o((...args) => $options.closeDownRecordPanel && $options.closeDownRecordPanel(...args), "bf"),
    ao: common_vendor.t($options.downDisplayText),
    ap: common_vendor.t($options.toGoDisplay),
    aq: common_vendor.t($options.lineDisplay),
    ar: common_vendor.o(($event) => $options.onDownPanelAction("manual"), "81"),
    as: common_vendor.o(($event) => $options.onDownPanelAction("firstdown"), "4a"),
    at: common_vendor.o(($event) => $options.onDownPanelAction("turnover"), "74"),
    av: common_vendor.o(($event) => $options.onDownPanelAction("offensePenalty"), "a3"),
    aw: common_vendor.o(($event) => $options.onDownPanelAction("defensePenalty"), "ed")
  } : {}, {
    ax: $data.deadBallOpen
  }, $data.deadBallOpen ? {
    ay: common_vendor.o((...args) => $options.closeDeadBallPanel && $options.closeDeadBallPanel(...args), "22"),
    az: common_vendor.o((...args) => $options.closeDeadBallPanel && $options.closeDeadBallPanel(...args), "14"),
    aA: common_vendor.f($data.deadBallCandidates, (p, k0, i0) => {
      return {
        a: common_vendor.t(p.code),
        b: common_vendor.t(p.name),
        c: p.id,
        d: common_vendor.o(($event) => $options.submitDeadBall(p), p.id)
      };
    }),
    aB: common_vendor.o(() => {
    }, "11"),
    aC: common_vendor.o(() => {
    }, "ff")
  } : {}, {
    aD: $data.penaltyOffenderOpen
  }, $data.penaltyOffenderOpen ? {
    aE: common_vendor.o((...args) => $options.closePenaltyOffenderPanel && $options.closePenaltyOffenderPanel(...args), "82"),
    aF: common_vendor.o((...args) => $options.closePenaltyOffenderPanel && $options.closePenaltyOffenderPanel(...args), "2e"),
    aG: common_vendor.f($data.penaltyOffenderCandidates, (p, k0, i0) => {
      return {
        a: common_vendor.t(p.code),
        b: common_vendor.t(p.name),
        c: p.id,
        d: common_vendor.o(($event) => $options.submitPenaltyOffender(p), p.id)
      };
    }),
    aH: common_vendor.o(() => {
    }, "1b"),
    aI: common_vendor.o(() => {
    }, "a4")
  } : {}, {
    aJ: $data.bindOpen
  }, $data.bindOpen ? common_vendor.e({
    aK: common_vendor.o((...args) => $options.closeBind && $options.closeBind(...args), "c9"),
    aL: common_vendor.o((...args) => $options.closeBind && $options.closeBind(...args), "f6"),
    aM: $data.bindHomeId,
    aN: common_vendor.o(($event) => $data.bindHomeId = $event.detail.value, "d2"),
    aO: $data.bindAwayId,
    aP: common_vendor.o(($event) => $data.bindAwayId = $event.detail.value, "7b"),
    aQ: common_vendor.t($options.bindHomeTeam ? $options.bindHomeTeam.name : $data.bindHomeId ? "未匹配到队伍" : "—"),
    aR: !!$options.bindHomeTeam ? 1 : "",
    aS: $data.bindHomeId && !$options.bindHomeTeam ? 1 : "",
    aT: common_vendor.t($options.bindAwayTeam ? $options.bindAwayTeam.name : $data.bindAwayId ? "未匹配到队伍" : "—"),
    aU: !!$options.bindAwayTeam ? 1 : "",
    aV: $data.bindAwayId && !$options.bindAwayTeam ? 1 : "",
    aW: $data.bindErr
  }, $data.bindErr ? {
    aX: common_vendor.t($data.bindErr)
  } : {}, {
    aY: common_vendor.o((...args) => $options.closeBind && $options.closeBind(...args), "88"),
    aZ: common_vendor.o((...args) => $options.saveBind && $options.saveBind(...args), "64")
  }) : {}, {
    ba: $data.startersOpen
  }, $data.startersOpen ? {
    bb: common_vendor.o((...args) => $options.closeStarters && $options.closeStarters(...args), "24"),
    bc: common_vendor.o((...args) => $options.closeStarters && $options.closeStarters(...args), "ba"),
    bd: common_vendor.t(((_c = $data.homeTeam) == null ? void 0 : _c.name) || "主队"),
    be: common_vendor.t(((_e = (_d = $data.homeTeam) == null ? void 0 : _d.coach) == null ? void 0 : _e.name) || "—"),
    bf: common_vendor.f(((_f = $data.homeTeam) == null ? void 0 : _f.players) || [], (p, k0, i0) => {
      return {
        a: common_vendor.t(p.no),
        b: common_vendor.t(p.name),
        c: common_vendor.t(p.pos || "—"),
        d: common_vendor.t(p.active ? "首发" : "替补"),
        e: !!p.active ? 1 : "",
        f: p.id,
        g: common_vendor.o(($event) => $options.toggleStarter("home", p.id), p.id)
      };
    }),
    bg: common_vendor.t(((_g = $data.awayTeam) == null ? void 0 : _g.name) || "客队"),
    bh: common_vendor.t(((_i = (_h = $data.awayTeam) == null ? void 0 : _h.coach) == null ? void 0 : _i.name) || "—"),
    bi: common_vendor.f(((_j = $data.awayTeam) == null ? void 0 : _j.players) || [], (p, k0, i0) => {
      return {
        a: common_vendor.t(p.no),
        b: common_vendor.t(p.name),
        c: common_vendor.t(p.pos || "—"),
        d: common_vendor.t(p.active ? "首发" : "替补"),
        e: !!p.active ? 1 : "",
        f: p.id,
        g: common_vendor.o(($event) => $options.toggleStarter("away", p.id), p.id)
      };
    })
  } : {}, {
    bj: common_vendor.t($data.events.length),
    bk: common_vendor.o((...args) => $options.toggleDrawer && $options.toggleDrawer(...args), "06"),
    bl: $data.pendingStatusText
  }, $data.pendingStatusText ? {
    bm: common_vendor.t($data.pendingStatusText)
  } : {}, {
    bn: common_vendor.o((...args) => $options.openEventCreator && $options.openEventCreator(...args), "c1"),
    bo: common_vendor.o((...args) => $options.toggleDrawer && $options.toggleDrawer(...args), "5f"),
    bp: common_vendor.o((...args) => $options.openFullTimeline && $options.openFullTimeline(...args), "0f"),
    bq: $data.events.length === 0
  }, $data.events.length === 0 ? {} : {}, {
    br: common_vendor.f($data.events.slice().reverse(), (e, idx, i0) => {
      return common_vendor.e({
        a: common_vendor.t($options.eventClockText(e)),
        b: common_vendor.t($options.eventTitle(e)),
        c: common_vendor.t($options.eventSubtitle(e)),
        d: common_vendor.t($options.teamLabel(e.team)),
        e: common_vendor.n(e.team),
        f: typeof e.yards === "number"
      }, typeof e.yards === "number" ? {
        g: common_vendor.t(e.yards > 0 ? "+" : ""),
        h: common_vendor.t(e.yards)
      } : {}, {
        i: e.id,
        j: common_vendor.o(($event) => $options.editEvent($data.events.length - 1 - idx), e.id)
      });
    }),
    bs: $data.drawerOpen ? 1 : "",
    bt: $data.fullTimelineOpen
  }, $data.fullTimelineOpen ? {
    bv: common_vendor.o(($event) => $data.fullTimelineOpen = false, "5b"),
    bw: common_vendor.o(($event) => $data.fullTimelineOpen = false, "bd"),
    bx: common_vendor.f($data.events.slice().reverse(), (e, idx, i0) => {
      return common_vendor.e({
        a: common_vendor.t($options.eventClockText(e)),
        b: common_vendor.t($options.eventTitle(e)),
        c: common_vendor.t($options.eventSubtitle(e)),
        d: common_vendor.t($options.teamLabel(e.team)),
        e: common_vendor.n(e.team),
        f: typeof e.yards === "number"
      }, typeof e.yards === "number" ? {
        g: common_vendor.t(e.yards > 0 ? "+" : ""),
        h: common_vendor.t(e.yards)
      } : {}, {
        i: e.id,
        j: common_vendor.o(($event) => $options.editEvent($data.events.length - 1 - idx), e.id)
      });
    }),
    by: common_vendor.o((...args) => $options.openEventCreator && $options.openEventCreator(...args), "fa"),
    bz: common_vendor.o((...args) => $options.resetToKickoff && $options.resetToKickoff(...args), "82")
  } : {}, {
    bA: $data.flagPullOpen
  }, $data.flagPullOpen ? {
    bB: common_vendor.o((...args) => $options.closeFlagPullPicker && $options.closeFlagPullPicker(...args), "8d"),
    bC: common_vendor.o((...args) => $options.closeFlagPullPicker && $options.closeFlagPullPicker(...args), "e9"),
    bD: common_vendor.f($options.defensePlayersOnField, (p, k0, i0) => {
      return {
        a: common_vendor.t(p.code),
        b: common_vendor.t(p.name),
        c: "def_" + p.id,
        d: $data.flagPullDefenderId === p.id ? 1 : "",
        e: common_vendor.o(($event) => $options.pickFlagDefender(p.id), "def_" + p.id)
      };
    }),
    bE: common_vendor.f($options.offensePlayersOnField, (p, k0, i0) => {
      return {
        a: common_vendor.t(p.code),
        b: common_vendor.t(p.name),
        c: "off_" + p.id,
        d: $data.flagPullCarrierId === p.id ? 1 : "",
        e: common_vendor.o(($event) => $options.pickFlagCarrier(p.id), "off_" + p.id)
      };
    }),
    bF: common_vendor.o((...args) => $options.closeFlagPullPicker && $options.closeFlagPullPicker(...args), "12"),
    bG: common_vendor.o((...args) => $options.confirmFlagPull && $options.confirmFlagPull(...args), "13")
  } : {}, {
    bH: common_vendor.n($options.themeClass)
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-94229b97"]]);
wx.createPage(MiniProgramPage);
