// main.js — game state, campaign save, turn flow, Gong Tempo, input,
// deterministic ?shot=1..4 screenshot hooks and ?autotest=1 play-test.
"use strict";
window.GT = window.GT || {};

GT.mulberry32 = function (seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

GT.defaultSave = function () {
  return { unlocked: 0, medals: {}, points: 3, upgrades: {}, xp: {}, bestRounds: {} };
};
GT.loadSave = function () {
  try {
    var raw = window.localStorage.getItem("gongtempo-save-v1");
    if (raw) return Object.assign(GT.defaultSave(), JSON.parse(raw));
  } catch (e) { /* storage unavailable: play unsaved */ }
  return GT.defaultSave();
};
GT.storeSave = function (state) {
  try { window.localStorage.setItem("gongtempo-save-v1", JSON.stringify(state.save)); } catch (e) {}
};

GT.makeUnit = function (state, clsId, x, y, side, ai) {
  var cls = GT.classById(clsId);
  var xp = side === "player" ? (state.save.xp[clsId] || 0) : 0;
  var level = 1 + Math.floor(xp / 100);
  var maxhp = cls.hp + (level - 1) * 4;
  if (side === "player") maxhp += GT.upgradeSum(state, "hp");
  if (ai === "boss") maxhp = 95;
  return {
    cls: cls, name: ai === "boss" ? "Gate Warden" : cls.name, x: x, y: y,
    side: side, ai: ai || null, hp: maxhp, maxhp: maxhp, level: level, xp: xp,
    status: {}, shield: side === "player" ? GT.upgradeSum(state, "shield") : 0,
    acted: false, moved: false, movedTiles: 0, delayed: false, marked: false,
    cooldowns: {}, bonusAtk: ai === "boss" ? 3 : (level - 1), bonusDef: 0,
    bonusMove: 0, phase2: false,
  };
};

GT.startMission = function (state, index) {
  state.missionIndex = index;
  state.map = GT.MAPS[index];
  state.screen = "battle";
  state.round = 1; state.phase = "player"; state.resonance = 0;
  state.selected = null; state.preview = null; state.armedAbility = null;
  state.popups = []; state.log = []; state.banner = null; state.result = null;
  state.cursor = { x: 1, y: 4 };
  state.units = [];
  state.map.players.forEach(function (p) { state.units.push(GT.makeUnit(state, p[0], p[1], p[2], "player")); });
  state.map.enemies.forEach(function (e) { state.units.push(GT.makeUnit(state, e[0], e[1], e[2], "enemy", e[3])); });
  GT.log(state, state.map.name + ": " + state.map.brief);
  GT.log(state, "Objective: " + state.map.objectiveText.replace("{n}", String(state.map.enemies.length)) +
    " within " + state.map.rounds + " rounds.");
  GT.selectNextUnit(state);
};

GT.refreshRanges = function (state) {
  if (state.selected && !state.selected.acted) {
    state.moveRange = state.selected.moved ? {} : GT.computeMoveRange(state, state.selected);
    state.attackRange = GT.computeAttackRange(state, state.selected);
  } else { state.moveRange = {}; state.attackRange = []; }
};
GT.selectUnit = function (state, unit) {
  state.selected = unit; state.preview = null; state.armedAbility = null;
  if (unit) state.cursor = { x: unit.x, y: unit.y };
  GT.refreshRanges(state);
};
GT.selectNextUnit = function (state) {
  var ready = state.units.filter(function (u) {
    return u.side === "player" && u.hp > 0 && !u.acted;
  }).sort(function (a, b) { return (b.cls.spd - (b.delayed ? 20 : 0)) - (a.cls.spd - (a.delayed ? 20 : 0)); });
  GT.selectUnit(state, ready[0] || null);
};

// --- Gong Tempo: every player action fills Resonance; at full, strike! ---
GT.registerAction = function (state, unit) {
  state.resonance += 1 + (unit.cls.id === "gamelan" ? GT.passivePow(unit, "gong") : 0);
  if (state.resonance >= GT.gongNeed(state)) GT.strikeGong(state, unit);
};
GT.strikeGong = function (state, striker) {
  state.resonance = 0;
  var heal = 4 + GT.upgradeSum(state, "gong");
  state.units.forEach(function (u) {
    if (u.side === "player" && u.hp > 0) {
      u.hp = Math.min(u.maxhp, u.hp + heal);
      GT.applyStatus(state, u, "haste", 2);
    }
  });
  var foes = state.units.filter(function (u) { return u.side === "enemy" && u.hp > 0; })
    .sort(function (a, b) { return GT.dist(striker, a) - GT.dist(striker, b); });
  if (foes[0]) GT.applyStatus(state, foes[0], "stun", 2);
  GT.log(state, "🔔 GONG STRIKE! Allies heal " + heal + " + haste; " +
    (foes[0] ? foes[0].name + " is stunned!" : "no foe to stun."));
  GT.popup(state, striker.x, striker.y, "🔔 GONG!", "#ffd76a");
  state.banner = "🔔 GONG TEMPO STRIKES!";
  if (!state.shotMode) setTimeout(function () { state.banner = null; }, 1600);
  GT.sfxGong();
};

GT.finishUnitAction = function (state, unit) {
  unit.acted = true;
  GT.registerAction(state, unit);
  state.preview = null; state.armedAbility = null;
  if (GT.checkBattleEnd(state)) return;
  GT.selectNextUnit(state);
};

GT.moveSelectedTo = function (state, x, y) {
  var u = state.selected;
  if (!u || u.moved || u.acted) return false;
  if (state.moveRange[GT.key(x, y)] === undefined) return false;
  u.movedTiles = Math.abs(x - u.x) + Math.abs(y - u.y);
  u.x = x; u.y = y; u.moved = true;
  GT.log(state, u.name + " moves to " + x + "," + y + " (" +
    GT.terrainAt(state.map, x, y).name + ").");
  GT.sfxMove();
  GT.refreshRanges(state);
  GT.checkBattleEnd(state);
  return true;
};

GT.confirmAttack = function (state) {
  var pv = state.preview;
  if (!pv) return false;
  var attacker = pv.attacker, defender = pv.defender, ability = pv.ability;
  if (ability) attacker.cooldowns[ability.id] = ability.cd;
  var res = GT.resolveAttack(state, attacker, defender, ability);
  if (ability && ability.target === "aoe" && res.hit) GT.splash(state, attacker, defender, ability);
  if (res.killed) attacker.xp += 30;
  GT.finishUnitAction(state, attacker);
  return true;
};

GT.useAbilityOn = function (state, ability, target) {
  var u = state.selected;
  if (!u || u.acted || (u.cooldowns[ability.id] > 0)) return false;
  if (ability.target === "self") {
    u.cooldowns[ability.id] = ability.cd;
    GT.resolveSupport(state, u, u, ability);
    GT.finishUnitAction(state, u);
    return true;
  }
  if (!target || GT.dist(u, target) > ability.range) return false;
  if (ability.target === "ally") {
    if (target.side !== "player") return false;
    u.cooldowns[ability.id] = ability.cd;
    GT.resolveSupport(state, u, target, ability);
    GT.finishUnitAction(state, u);
    return true;
  }
  if (target.side !== "enemy") return false;
  state.preview = { attacker: u, defender: target, ability: ability,
    data: GT.previewDamage(state, u, target, ability) };
  return true;
};

GT.delaySelected = function (state) {
  var u = state.selected;
  if (!u || u.acted || u.delayed) return;
  u.delayed = true;
  GT.log(state, u.name + " delays — turn order reshuffled to time the Gong.");
  GT.sfxSelect();
  GT.selectNextUnit(state);
  if (state.selected === u) GT.selectUnit(state, u);
};

GT.endPlayerTurn = function (state, instant) {
  if (state.phase !== "player" || state.screen !== "battle") return;
  state.phase = "enemy"; state.preview = null; state.armedAbility = null;
  GT.log(state, "— Enemy turn (round " + state.round + ") —");
  var finish = function () {
    if (GT.checkBattleEnd(state)) return;
    state.round += 1;
    if (state.round > state.map.rounds) {
      GT.endBattle(state, false, "Out of rounds: the map ends and the foe holds the field.");
      return;
    }
    state.phase = "player";
    state.units.forEach(function (u) {
      u.acted = false; u.moved = false; u.movedTiles = 0; u.delayed = false;
      Object.keys(u.cooldowns).forEach(function (k) { if (u.cooldowns[k] > 0) u.cooldowns[k] -= 1; });
    });
    GT.tickStatuses(state, "player");
    if (GT.checkBattleEnd(state)) return;
    GT.log(state, "— Round " + state.round + ": your turn —");
    GT.selectNextUnit(state);
  };
  if (instant || state.shotMode) { GT.runEnemyPhase(state); finish(); return; }
  // Animated enemy phase: one foe every 480 ms.
  GT.tickStatuses(state, "enemy");
  var foes = state.units.filter(function (u) { return u.side === "enemy" && u.hp > 0; })
    .sort(function (a, b) { return b.cls.spd - a.cls.spd; });
  var i = 0;
  var step = function () {
    if (state.screen !== "battle") return;
    if (i < foes.length) { GT.enemyTakeTurn(state, foes[i]); i++; setTimeout(step, 480); }
    else finish();
  };
  setTimeout(step, 420);
};

GT.checkBattleEnd = function (state) {
  if (state.screen !== "battle" || state.result) return !!state.result;
  var players = state.units.filter(function (u) { return u.side === "player" && u.hp > 0; });
  var foes = state.units.filter(function (u) { return u.side === "enemy" && u.hp > 0; });
  if (!players.length) { GT.endBattle(state, false, "Your whole war-band has fallen."); return true; }
  if (state.map.objective === "defeatAll" && !foes.length) { GT.endBattle(state, true); return true; }
  if (state.map.objective === "boss" &&
      !state.units.some(function (u) { return u.ai === "boss" && u.hp > 0; })) {
    GT.endBattle(state, true); return true;
  }
  if (state.map.objective === "reach" && players.some(function (u) {
    var t = GT.terrainAt(state.map, u.x, u.y); return t && t.id === "temple";
  })) { GT.endBattle(state, true); return true; }
  return false;
};

GT.endBattle = function (state, win, reason) {
  var medal = null, medalName = "", points = 0, xpGain = 0;
  if (win) {
    var frac = state.round / state.map.rounds;
    medal = frac <= 0.45 ? "🥇" : frac <= 0.75 ? "🥈" : "🥉";
    medalName = frac <= 0.45 ? "Gold" : frac <= 0.75 ? "Silver" : "Bronze";
    points = 3 + (medal === "🥇" ? 2 : medal === "🥈" ? 1 : 0);
    xpGain = Math.round(60 * (1 + GT.upgradeSum(state, "xp") / 100));
    state.save.points += points;
    if (!state.save.medals[state.map.id] || medal < state.save.medals[state.map.id])
      state.save.medals[state.map.id] = medal;
    state.save.unlocked = Math.max(state.save.unlocked,
      Math.min(GT.MAPS.length - 1, state.missionIndex + 1));
    var best = state.save.bestRounds[state.map.id];
    if (!best || state.round < best) state.save.bestRounds[state.map.id] = state.round;
    state.units.forEach(function (u) {
      if (u.side === "player") {
        state.save.xp[u.cls.id] = (state.save.xp[u.cls.id] || 0) + xpGain + (u.xp || 0);
      }
    });
    GT.storeSave(state);
    GT.sfxWin();
  } else GT.sfxLose();
  state.result = { win: win, medal: medal, medalName: medalName,
    points: points, xp: xpGain, reason: reason || "" };
  state.screen = "result";
};

// --- Input ---
GT.handleButton = function (state, btn) {
  GT.audioInit();
  var a = btn.action;
  if (a === "campaign") { state.screen = "campaign"; state.prevScreen = "campaign"; }
  else if (a === "codex") { state.prevScreen = state.screen; state.screen = "codex"; }
  else if (a === "back") { state.screen = state.prevScreen === "codex" ? "campaign" : (state.prevScreen || "campaign"); }
  else if (a === "mission") GT.startMission(state, btn.arg);
  else if (a === "nextMission") GT.startMission(state, state.missionIndex + 1);
  else if (a === "replay") GT.startMission(state, state.missionIndex);
  else if (a === "buy") {
    var u = GT.UPGRADES.find(function (x) { return x.id === btn.arg; });
    if (u && state.save.points >= u.cost && !state.save.upgrades[u.id]) {
      state.save.points -= u.cost; state.save.upgrades[u.id] = true; GT.storeSave(state);
    }
  } else if (a === "resetSave") { state.save = GT.defaultSave(); GT.storeSave(state); }
  else if (a === "sound") { state.audioOn = !state.audioOn; GT.audio.enabled = state.audioOn; }
  else if (a === "endTurn") GT.endPlayerTurn(state, false);
  else if (a === "delay") GT.delaySelected(state);
  else if (a === "wait" && state.selected) {
    GT.log(state, state.selected.name + " waits, holding the tempo.");
    GT.finishUnitAction(state, state.selected);
  } else if (a === "ability") {
    var ab = GT.abilityById(btn.arg);
    if (ab.kind === "passive") { GT.log(state, ab.name + " is passive: " + ab.desc); return; }
    if (ab.target === "self") GT.useAbilityOn(state, ab, state.selected);
    else {
      state.armedAbility = state.armedAbility === ab.id ? null : ab.id;
      state.preview = null;
      GT.log(state, "Armed " + ab.name + " — click a target in range " + ab.range + ".");
    }
  }
};

GT.clickTile = function (state, x, y) {
  if (state.screen !== "battle" || state.phase !== "player") return;
  state.cursor = { x: x, y: y };
  var clicked = GT.unitAt(state, x, y);
  // Confirm a previewed attack by clicking the same foe again.
  if (state.preview && clicked === state.preview.defender) { GT.confirmAttack(state); return; }
  if (state.armedAbility && clicked) {
    var ab = GT.abilityById(state.armedAbility);
    if (GT.useAbilityOn(state, ab, clicked)) return;
  }
  if (clicked && clicked.side === "player" && !clicked.acted) {
    GT.selectUnit(state, clicked); GT.sfxSelect(); return;
  }
  if (clicked && clicked.side === "enemy" && state.selected && !state.selected.acted) {
    if (GT.dist(state.selected, clicked) <= GT.effRange(state, state.selected)) {
      state.preview = { attacker: state.selected, defender: clicked, ability: null,
        data: GT.previewDamage(state, state.selected, clicked, null) };
      GT.sfxSelect(); return;
    }
    GT.log(state, clicked.name + " is out of range " + GT.effRange(state, state.selected) + ".");
    return;
  }
  state.preview = null;
  if (state.selected && !state.selected.moved) GT.moveSelectedTo(state, x, y);
};

GT.handleKey = function (state, ev) {
  GT.audioInit();
  var k = ev.key;
  if (state.screen === "codex" && (k === "Escape" || k === "Enter")) {
    state.screen = state.prevScreen || "campaign"; return;
  }
  if (state.screen !== "battle") return;
  if (k === "Tab") { ev.preventDefault(); GT.delayCycle(state); }
  else if (k === " ") { ev.preventDefault(); GT.endPlayerTurn(state, false); }
  else if (k === "Escape") { state.preview = null; state.armedAbility = null; }
  else if (k === "1" || k === "2" || k === "3") {
    if (state.selected) {
      var ab = GT.abilitiesOf(state.selected.cls.id)[+k - 1];
      if (ab) GT.handleButton(state, { action: "ability", arg: ab.id });
    }
  } else if (k === "Enter") {
    if (state.preview) GT.confirmAttack(state);
    else if (state.cursor) GT.clickTile(state, state.cursor.x, state.cursor.y);
  } else {
    var dx = 0, dy = 0;
    if (k === "ArrowLeft" || k === "a" || k === "A") dx = -1;
    if (k === "ArrowRight" || k === "d" || k === "D") dx = 1;
    if (k === "ArrowUp" || k === "w" || k === "W") dy = -1;
    if (k === "ArrowDown" || k === "s" || k === "S") dy = 1;
    if (dx || dy) {
      ev.preventDefault();
      state.cursor = {
        x: Math.max(0, Math.min(11, (state.cursor ? state.cursor.x : 0) + dx)),
        y: Math.max(0, Math.min(8, (state.cursor ? state.cursor.y : 0) + dy)),
      };
    }
  }
};
GT.delayCycle = function (state) {
  var ready = state.units.filter(function (u) {
    return u.side === "player" && u.hp > 0 && !u.acted && u !== state.selected;
  });
  if (ready.length) { GT.selectUnit(state, ready[0]); GT.sfxSelect(); }
};

// --- Deterministic screenshot states ---
GT.setupShot = function (state, n) {
  state.shotMode = true;
  state.rng = GT.mulberry32(20261213);
  if (n === 2) {
    state.save.unlocked = 3; state.save.points = 7;
    state.save.medals = { borobudur: "🥇", bromo: "🥈" };
    state.save.upgrades = { u01: true, u03: true, u05: true, u07: true };
    state.screen = "campaign"; return;
  }
  if (n === 3) { state.screen = "codex"; state.prevScreen = "campaign"; return; }
  if (n === 4) {
    GT.startMission(state, 5);
    state.round = 6; state.resonance = 2;
    var boss = state.units.find(function (u) { return u.ai === "boss"; });
    boss.x = 6; boss.y = 4; boss.hp = 44; boss.phase2 = true;
    boss.bonusAtk += 4; boss.marked = true;
    boss.status = { burn: 2, haste: 2 };
    var kris = state.units.find(function (u) { return u.side === "player" && u.cls.id === "kris"; });
    kris.x = 5; kris.y = 4; kris.hp = 19; kris.shield = 8; kris.status = { shield: 2 };
    var garuda = state.units.find(function (u) { return u.side === "player" && u.cls.id === "garuda"; });
    garuda.x = 4; garuda.y = 3; garuda.status = { haste: 2 };
    var foe = state.units.filter(function (u) { return u.side === "enemy" && u.ai !== "boss"; })[0];
    foe.status = { stun: 1, poison: 2 };
    state.units.forEach(function (u) { if (u.side === "enemy" && u !== boss) u.hp = Math.min(u.hp, u.maxhp - 5); });
    GT.selectUnit(state, kris);
    state.preview = { attacker: kris, defender: boss, ability: GT.abilityById("kris1"),
      data: GT.previewDamage(state, kris, boss, GT.abilityById("kris1")) };
    state.cursor = { x: boss.x, y: boss.y };
    state.log = ["🔔 GONG STRIKE! Allies heal 4 + haste; Dalang Shadow is stunned!",
      "PHASE 2! The Gate Warden enrages: +4 atk, +2 move!",
      "Kris Duelist marks the Gate Warden: allies deal bonus damage.",
      "Round 6: your turn — stun opens crits, strike on the Gong!"];
    return;
  }
  // Shot 1 (cover): mid-battle, archer on a hill, preview vs a foe, Gong at 3/4.
  GT.startMission(state, 0);
  state.round = 3; state.resonance = 3;
  var panah = state.units.find(function (u) { return u.side === "player" && u.cls.id === "panah"; });
  panah.x = 7; panah.y = 2; panah.hp = 18;
  var spot = { kris: [4, 5], tombak: [5, 6], gamelan: [3, 4], dukun: [3, 6], barong: [5, 4] };
  state.units.forEach(function (u) {
    if (u.side === "player" && spot[u.cls.id]) { u.x = spot[u.cls.id][0]; u.y = spot[u.cls.id][1]; }
  });
  var foes = state.units.filter(function (u) { return u.side === "enemy"; });
  foes[1].x = 9; foes[1].y = 3; foes[1].hp = 24; foes[1].marked = true; // tombak target
  foes[0].hp = 17; foes[0].status = { poison: 2 };
  foes[3].status = { slow: 1 };
  GT.selectUnit(state, panah);
  state.preview = { attacker: panah, defender: foes[1], ability: null,
    data: GT.previewDamage(state, panah, foes[1], null) };
  state.cursor = { x: foes[1].x, y: foes[1].y };
  state.log = ["Serpent Mark: Tombak Spearman is marked — allies deal +4.",
    "Gamelan Bard hastens Barong Guardian.",
    "Kris Duelist poisons the enemy Kris Duelist.",
    "Round 3: Panah Archer on the hill — next action strikes the Gong!"];
};

// --- Automated play-test: select -> move -> attack (HP drops) -> end turn -> AI acts ---
GT.runAutotest = function (state) {
  var checks = {};
  try {
    state.shotMode = true;
    var rolls = [0.05, 0.99, 0.05, 0.99, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
    var ri = 0;
    state.rng = function () { return rolls[ri++ % rolls.length]; };
    GT.startMission(state, 0);
    checks.classes12 = GT.CLASSES.length === 12;
    checks.abilities36 = GT.ABILITIES.length === 36;
    checks.terrain8 = Object.keys(GT.TERRAIN).length === 8;
    checks.maps6 = GT.MAPS.length === 6;
    checks.statuses8 = GT.STATUSES.length === 8;
    checks.upgrades18 = GT.UPGRADES.length === 18;
    var panah = state.units.find(function (u) { return u.side === "player" && u.cls.id === "panah"; });
    GT.selectUnit(state, panah);
    checks.selected = state.selected === panah;
    // Advance over real rounds (AI chargers close in) until a firing tile exists.
    var dest = null, target = null;
    for (var roundTry = 0; roundTry < 5 && !dest; roundTry++) {
      GT.selectUnit(state, panah);
      Object.keys(state.moveRange).forEach(function (k) {
        if (dest) return;
        var p = k.split(","), tx = +p[0], ty = +p[1];
        state.units.forEach(function (e) {
          if (!dest && e.side === "enemy" && e.hp > 0 &&
              Math.abs(tx - e.x) + Math.abs(ty - e.y) <= panah.cls.range &&
              Math.abs(tx - e.x) + Math.abs(ty - e.y) >= 1) {
            dest = { x: tx, y: ty }; target = e;
          }
        });
      });
      if (!dest) {
        // Move as far east as reachable, then hand the turn to the AI.
        var east = null;
        Object.keys(state.moveRange).forEach(function (k) {
          var p = k.split(",");
          if (!east || +p[0] > east.x) east = { x: +p[0], y: +p[1] };
        });
        if (east) GT.moveSelectedTo(state, east.x, east.y);
        panah.acted = true;
        GT.endPlayerTurn(state, true);
        if (state.screen !== "battle") break;
      }
    }
    checks.foundFiringTile = !!dest;
    if (dest) {
      var before = { x: panah.x, y: panah.y };
      checks.moved = GT.moveSelectedTo(state, dest.x, dest.y) &&
        (panah.x !== before.x || panah.y !== before.y || dest.x === before.x);
      var hpBefore = target.hp;
      state.preview = { attacker: panah, defender: target, ability: null,
        data: GT.previewDamage(state, panah, target, null) };
      checks.preview = state.preview.data.dmg > 0 && state.preview.data.hit > 0;
      GT.confirmAttack(state);
      checks.enemyHpDropped = target.hp < hpBefore;
    }
    // Gong: prime resonance, then a Wait action must strike it.
    state.resonance = GT.gongNeed(state) - 1;
    var waiter = state.units.find(function (u) { return u.side === "player" && u.hp > 0 && !u.acted; });
    var logBefore = state.log.length;
    if (waiter) { GT.selectUnit(state, waiter); GT.finishUnitAction(state, waiter); }
    checks.gongStruck = state.log.slice(logBefore).some(function (l) { return l.indexOf("GONG STRIKE") >= 0; });
    // End turn: enemy AI must move or attack.
    var enemyBefore = state.units.filter(function (u) { return u.side === "enemy"; })
      .map(function (u) { return u.x + "," + u.y + "," + u.hp; }).join("|");
    var playerHpBefore = state.units.filter(function (u) { return u.side === "player"; })
      .reduce(function (s, u) { return s + u.hp; }, 0);
    GT.endPlayerTurn(state, true);
    var enemyAfter = state.units.filter(function (u) { return u.side === "enemy"; })
      .map(function (u) { return u.x + "," + u.y + "," + u.hp; }).join("|");
    var playerHpAfter = state.units.filter(function (u) { return u.side === "player"; })
      .reduce(function (s, u) { return s + u.hp; }, 0);
    checks.aiActed = enemyBefore !== enemyAfter || playerHpAfter < playerHpBefore;
    checks.roundAdvanced = state.round >= 2 && state.phase === "player";
    checks.objective = state.map.objectiveText.indexOf("DEFEAT") >= 0;
  } catch (err) {
    checks.error = String(err && err.stack || err);
  }
  var ok = Object.keys(checks).every(function (k) { return checks[k] === true; });
  var result = { ok: ok, checks: checks };
  document.title = "AUTOTEST " + JSON.stringify(result);
  var el = document.getElementById("autotest-result");
  if (el) el.textContent = JSON.stringify(result);
  return result;
};

// --- Boot ---
GT.boot = function () {
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var params = new URLSearchParams(window.location.search);
  var state = {
    screen: "title", prevScreen: "campaign", save: GT.loadSave(),
    units: [], buttons: [], popups: [], log: [], map: null, missionIndex: 0,
    round: 1, phase: "player", resonance: 0, selected: null, preview: null,
    armedAbility: null, moveRange: {}, attackRange: [], cursor: null,
    banner: null, result: null, audioOn: true, shotMode: false,
    rng: GT.mulberry32(20261213),
  };
  GT.state = state;
  if (params.has("shot")) {
    // Screenshot state: canvas fills the 1280x720 frame exactly.
    var howto = document.querySelector(".howto");
    if (howto) howto.style.display = "none";
    var wrap = document.getElementById("wrap");
    if (wrap) { wrap.style.padding = "0"; wrap.style.maxWidth = "1280px"; }
    canvas.style.border = "none"; canvas.style.borderRadius = "0";
    GT.setupShot(state, parseInt(params.get("shot"), 10) || 1);
  }
  else if (params.has("autotest")) GT.runAutotest(state);

  canvas.addEventListener("pointerdown", function (ev) {
    GT.audioInit();
    var rect = canvas.getBoundingClientRect();
    var x = (ev.clientX - rect.left) * (GT.LAYOUT.W / rect.width);
    var y = (ev.clientY - rect.top) * (GT.LAYOUT.H / rect.height);
    for (var i = state.buttons.length - 1; i >= 0; i--) {
      var b = state.buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        GT.handleButton(state, b); return;
      }
    }
    var L = GT.LAYOUT;
    var gx = Math.floor((x - L.boardX) / L.tile), gy = Math.floor((y - L.boardY) / L.tile);
    if (gx >= 0 && gx < L.cols && gy >= 0 && gy < L.rows) GT.clickTile(state, gx, gy);
  });
  window.addEventListener("keydown", function (ev) { GT.handleKey(state, ev); });

  var draw = function () {
    state.buttons = [];
    if (state.screen === "title") GT.drawTitle(state, ctx);
    else if (state.screen === "campaign") GT.drawCampaign(state, ctx);
    else if (state.screen === "codex") GT.drawCodex(state, ctx);
    else if (state.screen === "result") GT.drawResult(state, ctx);
    else GT.drawBattle(state, ctx);
    if (!state.shotMode) {
      state.popups.forEach(function (p) { p.t += 1; });
      state.popups = state.popups.filter(function (p) { return p.t < 55; });
    }
    window.requestAnimationFrame(draw);
  };
  draw();
};
document.addEventListener("DOMContentLoaded", GT.boot);
