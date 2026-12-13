// ai.js — 3 enemy behaviours: charger, skirmisher (keeps range), boss (2 phases).
"use strict";
window.GT = window.GT || {};

GT.nearestPlayer = function (state, unit) {
  var best = null, bd = 1e9;
  state.units.forEach(function (u) {
    if (u.side === "player" && u.hp > 0) {
      var d = GT.dist(unit, u);
      if (d < bd) { bd = d; best = u; }
    }
  });
  return best;
};

// Pick a reachable tile: chargers close in, skirmishers keep firing distance,
// the boss advances and, below half HP (phase 2), gains speed and fury.
GT.aiChooseTile = function (state, unit, target) {
  var range = GT.computeMoveRange(state, unit);
  var ideal = unit.ai === "skirmisher" ? Math.max(2, unit.cls.range) : 1;
  var bestKey = GT.key(unit.x, unit.y), bestScore = -1e9;
  Object.keys(range).forEach(function (k) {
    var p = k.split(","), x = +p[0], y = +p[1];
    var d = Math.abs(x - target.x) + Math.abs(y - target.y);
    var t = GT.terrainAt(state.map, x, y);
    var score = -Math.abs(d - ideal) * 10 - range[k] * 0.1;
    if (t) score += t.def * 2 + t.evade * 0.05 + t.hitBonus * 0.1 - (t.burn ? 6 : 0);
    if (d <= GT.effRange(state, unit)) score += 25; // can attack from here
    if (score > bestScore) { bestScore = score; bestKey = k; }
  });
  var p = bestKey.split(",");
  return { x: +p[0], y: +p[1] };
};

GT.aiUseAbility = function (state, unit, target) {
  var ready = GT.abilitiesOf(unit.cls.id).filter(function (a) {
    return a.kind === "active" && !(unit.cooldowns[a.id] > 0) &&
      (a.target === "enemy" || a.target === "aoe") &&
      GT.dist(unit, target) <= a.range;
  });
  if (!ready.length || state.rng() < 0.45) return false;
  var ab = ready[0];
  unit.cooldowns[ab.id] = ab.cd;
  GT.resolveAttack(state, unit, target, ab);
  if (ab.target === "aoe") GT.splash(state, unit, target, ab);
  return true;
};

GT.splash = function (state, attacker, center, ability) {
  state.units.slice().forEach(function (u) {
    if (u.hp > 0 && u.side !== attacker.side && u !== center && GT.dist(u, center) <= 1) {
      GT.applyDamage(state, u, Math.max(1, Math.floor(ability.pow / 2) + 2), attacker);
      GT.log(state, "Splash hits " + u.name + ".");
      if (ability.effect === "burn") GT.applyStatus(state, u, "burn", 2);
      if (ability.effect === "stun") GT.applyStatus(state, u, "stun", 1);
      if (ability.effect === "slow") GT.applyStatus(state, u, "slow", 2);
    }
  });
};

// One enemy unit takes its whole turn. Returns true if it moved or attacked.
GT.enemyTakeTurn = function (state, unit) {
  if (unit.hp <= 0) return false;
  if (unit.status.stun) {
    GT.log(state, unit.name + " is stunned and skips its turn.");
    GT.popup(state, unit.x, unit.y, "✦ STUNNED", "#ffd76a");
    return false;
  }
  var target = GT.nearestPlayer(state, unit);
  if (!target) return false;
  // Boss phase 2: below half HP the Gate Warden enrages.
  if (unit.ai === "boss" && !unit.phase2 && unit.hp <= unit.maxhp / 2) {
    unit.phase2 = true;
    unit.bonusAtk = (unit.bonusAtk || 0) + 4;
    unit.bonusMove = (unit.bonusMove || 0) + 2;
    GT.applyStatus(state, unit, "haste", 3);
    GT.log(state, "PHASE 2! The Gate Warden enrages: +4 atk, +2 move!");
    GT.popup(state, unit.x, unit.y, "PHASE 2!", "#ff6b5e");
  }
  var from = { x: unit.x, y: unit.y };
  var tile = GT.aiChooseTile(state, unit, target);
  unit.movedTiles = Math.abs(tile.x - unit.x) + Math.abs(tile.y - unit.y);
  unit.x = tile.x; unit.y = tile.y;
  var acted = unit.x !== from.x || unit.y !== from.y;
  if (acted) GT.log(state, unit.name + " (" + unit.ai + ") moves to " + tile.x + "," + tile.y + ".");
  target = GT.nearestPlayer(state, unit);
  if (target && GT.dist(unit, target) <= GT.effRange(state, unit)) {
    if (!GT.aiUseAbility(state, unit, target)) GT.resolveAttack(state, unit, target, null);
    acted = true;
  }
  return acted;
};

// Whole enemy phase, in speed order.
GT.runEnemyPhase = function (state) {
  GT.tickStatuses(state, "enemy");
  var foes = state.units.filter(function (u) { return u.side === "enemy" && u.hp > 0; })
    .sort(function (a, b) { return b.cls.spd - a.cls.spd; });
  var anyActed = false;
  foes.forEach(function (u) { if (GT.enemyTakeTurn(state, u)) anyActed = true; });
  foes.forEach(function (u) {
    Object.keys(u.cooldowns).forEach(function (k) { if (u.cooldowns[k] > 0) u.cooldowns[k] -= 1; });
  });
  return anyActed;
};
