"use strict";
function createDrive(offense, startYard) {
  return {
    offense,
    startYard,
    plays: [],
    result: "ongoing"
  };
}
function oppositeTeam(team) {
  return team === "away" ? "home" : "away";
}
function normalizeDriveResult(result) {
  return result === "touchdown" || result === "turnover" || result === "fail" ? result : "fail";
}
function ensureDrive(s) {
  if (!s.drive)
    s.drive = createDrive(s.possession, s.ballOn);
  if (!Array.isArray(s.drives))
    s.drives = [];
}
function flipPossessionState(s) {
  s.possession = s.possession === "home" ? "away" : "home";
  s.down = 1;
  s.toGo = 10;
  s.seriesStartBallOn = s.ballOn;
  s.lastPlayFromBallOn = null;
  s.lastPlayToBallOn = null;
  s.lastPlayYards = null;
}
function startNewDrive(s) {
  s.drive = createDrive(s.possession, s.ballOn);
}
function finishDrive(s, result) {
  ensureDrive(s);
  s.drive.result = result;
  s.drives.push({
    offense: s.drive.offense,
    startYard: s.drive.startYard,
    plays: [...s.drive.plays],
    result: s.drive.result
  });
}
function appendDrivePlay(s, ev, standardEvent) {
  ensureDrive(s);
  s.drive.plays.push({
    type: standardEvent,
    team: ev.team || s.possession,
    yards: Number(ev.yards) || 0,
    clock: typeof ev.clock === "number" ? ev.clock : null,
    note: ev.note || ""
  });
}
function handleStandardGain(s, ev, ctx) {
  const y = Number(ev.yards) || 0;
  if (ctx.isOffense)
    s.ballOn = Math.max(0, s.ballOn - y);
  else
    s.ballOn = Math.min(50, s.ballOn + y);
  if (ctx.isOffense) {
    s.toGo = Math.max(0, s.toGo - y);
    s.lastPlayFromBallOn = ctx.beforeBallOn;
    s.lastPlayToBallOn = s.ballOn;
    s.lastPlayYards = y;
    if (s.toGo === 0) {
      s.down = 1;
      s.toGo = 10;
      s.seriesStartBallOn = s.ballOn;
    } else {
      s.down = s.down + 1;
    }
  }
  return s;
}
function handleStandardIncomplete(s) {
  s.down = s.down + 1;
  s.lastPlayFromBallOn = null;
  s.lastPlayToBallOn = null;
  s.lastPlayYards = 0;
  return s;
}
function handleStandardPenalty(s, ev, ctx) {
  return handleStandardGain(s, ev, ctx);
}
function handleStandardDeadBall(s) {
  s.lastPlayFromBallOn = null;
  s.lastPlayToBallOn = null;
  s.lastPlayYards = 0;
  return s;
}
function handleStandardTryStart(s, ev) {
  const tryTeam = s.pendingTryTeam || ev.team || s.possession;
  const t = ev.tryType === "xp2" ? "xp2" : "xp1";
  const spot = t === "xp2" ? 10 : 5;
  s.pendingTryTeam = tryTeam;
  s.pendingTryType = t;
  s.possession = tryTeam;
  s.down = 1;
  s.toGo = spot;
  s.ballOn = spot;
  s.seriesStartBallOn = spot;
  s.lastPlayFromBallOn = null;
  s.lastPlayToBallOn = null;
  s.lastPlayYards = 0;
  return s;
}
function finalizeTurnover(s) {
  finishDrive(s, "turnover");
  flipPossessionState(s);
  startNewDrive(s);
}
function finalizeFail(s) {
  finishDrive(s, "fail");
  flipPossessionState(s);
  startNewDrive(s);
}
function finalizeTouchdown(s, team) {
  if (team === "home")
    s.homeScore += 6;
  else
    s.awayScore += 6;
  finishDrive(s, "touchdown");
  flipPossessionState(s);
  s.ballOn = 25;
  s.seriesStartBallOn = s.ballOn;
  startNewDrive(s);
}
function handleStandardTurnover(s) {
  finalizeTurnover(s);
  return s;
}
function handleStandardInterceptionReturn(s, ev) {
  finishDrive(s, "turnover");
  s.possession = ev.team || s.possession;
  s.down = 1;
  s.toGo = 10;
  s.seriesStartBallOn = s.ballOn;
  s.lastPlayFromBallOn = null;
  s.lastPlayToBallOn = null;
  s.lastPlayYards = null;
  startNewDrive(s);
  const y = Number(ev.yards) || 0;
  if (y !== 0) {
    const beforeBallOn = s.ballOn;
    s.ballOn = Math.max(0, s.ballOn - y);
    s.toGo = Math.max(0, s.toGo - y);
    s.lastPlayFromBallOn = beforeBallOn;
    s.lastPlayToBallOn = s.ballOn;
    s.lastPlayYards = y;
    if (s.toGo === 0) {
      s.down = 1;
      s.toGo = 10;
      s.seriesStartBallOn = s.ballOn;
    } else {
      s.down = s.down + 1;
    }
  }
  return s;
}
function handleStandardTouchdown(s, ctx) {
  const team = ctx.team;
  if (team === "home")
    s.homeScore += 6;
  else
    s.awayScore += 6;
  finishDrive(s, "touchdown");
  s.pendingTryTeam = team;
  s.pendingTryType = "";
  s.possession = team;
  s.down = 1;
  s.toGo = 5;
  s.ballOn = 5;
  s.seriesStartBallOn = 5;
  s.lastPlayFromBallOn = null;
  s.lastPlayToBallOn = null;
  s.lastPlayYards = 0;
  return s;
}
function resolveTryAndKickoff(s, tryTeam) {
  const nextOffense = oppositeTeam(tryTeam);
  s.pendingTryTeam = null;
  s.pendingTryType = "";
  s.possession = nextOffense;
  s.down = 1;
  s.toGo = 10;
  s.ballOn = 5;
  s.seriesStartBallOn = 5;
  s.lastPlayFromBallOn = null;
  s.lastPlayToBallOn = null;
  s.lastPlayYards = 0;
  startNewDrive(s);
}
function handleStandardXp1(s, ev) {
  const tryTeam = s.pendingTryTeam || ev.team || s.possession;
  if (tryTeam === "home")
    s.homeScore += 1;
  else
    s.awayScore += 1;
  resolveTryAndKickoff(s, tryTeam);
  return s;
}
function handleStandardXp2(s, ev) {
  const tryTeam = s.pendingTryTeam || ev.team || s.possession;
  if (tryTeam === "home")
    s.homeScore += 2;
  else
    s.awayScore += 2;
  resolveTryAndKickoff(s, tryTeam);
  return s;
}
function handleStandardTryFail(s, ev) {
  const tryTeam = s.pendingTryTeam || ev.team || s.possession;
  resolveTryAndKickoff(s, tryTeam);
  return s;
}
function handleStandardDefenseTryReturn(s, ev) {
  const tryTeam = s.pendingTryTeam || ev.team || s.possession;
  const defense = oppositeTeam(tryTeam);
  if (defense === "home")
    s.homeScore += 2;
  else
    s.awayScore += 2;
  resolveTryAndKickoff(s, tryTeam);
  return s;
}
function handleStandardEndOfDrive(s, ev) {
  const r = normalizeDriveResult(ev.result);
  if (r === "touchdown")
    finalizeTouchdown(s, ev.team || s.possession);
  else if (r === "turnover")
    finalizeTurnover(s);
  else
    finalizeFail(s);
  return s;
}
function applyPlayEvent(state, ev, toStandardEvent) {
  const s = state;
  ensureDrive(s);
  const standardEvent = ev.type && ["gain", "incomplete", "turnover", "touchdown", "penalty", "end_of_drive", "dead_ball", "xp1", "xp2", "try_start", "try_fail", "defense_try_return", "interception_return"].includes(ev.type) ? ev.type : typeof toStandardEvent === "function" ? toStandardEvent(ev.type) : "end_of_drive";
  const ctx = {
    team: ev.team || s.possession,
    isOffense: (ev.team || s.possession) === s.possession,
    beforeBallOn: s.ballOn
  };
  if (typeof ev.clock === "number")
    s.timeLeft = ev.clock;
  appendDrivePlay(s, ev, standardEvent);
  if (standardEvent === "gain")
    handleStandardGain(s, ev, ctx);
  else if (standardEvent === "incomplete")
    handleStandardIncomplete(s);
  else if (standardEvent === "turnover")
    handleStandardTurnover(s);
  else if (standardEvent === "touchdown")
    handleStandardTouchdown(s, ctx);
  else if (standardEvent === "penalty")
    handleStandardPenalty(s, ev, ctx);
  else if (standardEvent === "dead_ball")
    handleStandardDeadBall(s);
  else if (standardEvent === "try_start")
    handleStandardTryStart(s, ev);
  else if (standardEvent === "xp1")
    handleStandardXp1(s, ev);
  else if (standardEvent === "xp2")
    handleStandardXp2(s, ev);
  else if (standardEvent === "try_fail")
    handleStandardTryFail(s, ev);
  else if (standardEvent === "defense_try_return")
    handleStandardDefenseTryReturn(s, ev);
  else if (standardEvent === "interception_return")
    handleStandardInterceptionReturn(s, ev);
  else
    handleStandardEndOfDrive(s, ev);
  if (standardEvent !== "touchdown" && standardEvent !== "turnover" && standardEvent !== "end_of_drive" && standardEvent !== "try_start" && standardEvent !== "interception_return" && standardEvent !== "xp1" && standardEvent !== "xp2" && standardEvent !== "try_fail" && standardEvent !== "defense_try_return") {
    if (s.ballOn <= 0) {
      finalizeTouchdown(s, ctx.team);
      return s;
    }
    if (s.down > 4) {
      finalizeFail(s);
      return s;
    }
  }
  return s;
}
exports.applyPlayEvent = applyPlayEvent;
