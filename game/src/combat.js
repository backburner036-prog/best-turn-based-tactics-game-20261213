// combat.js — move range (BFS terrain cost), damage preview, attack & ability resolution.
"use strict";
window.GT = window.GT || {};

GT.dist = function (a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); };
GT.key = function (x, y) { return x + "," + y; };
GT.unitAt = function (state, x, y) {
  return state.units.find(function (u) { return u.hp > 0 && u.x === x && u.y === y; }) || null;
};
GT.effMove = function (unit) {
  var m = unit.cls.move + (unit.bonusMove || 0);
  if (unit.status.root) return 0;
  if (unit.status.slow) m -= 2;
  if (unit.status.haste) m += 2;
  return Math.max(0, m);
};
GT.effRange = function (state, unit) {
  var t = GT.terrainAt(state.map, unit.x, unit.y);
  var r = unit.cls.range + (t ? t.rangeBonus : 0);
  if (unit.side === "player" && unit.cls.range > 1) r += GT.upgradeSum(state, "range");
  return r;
};
GT.upgradeSum = function (state, stat) {
  if (!state.save) return 0;
  var sum = 0;
  GT.UPGRADES.forEach(function (u) {
    if (u.stat === stat && state.save.upgrades[u.id]) sum += u.amt;
  });
  return sum;
};

// BFS over terrain costs; returns { "x,y": cost } of reachable tiles.
GT.computeMoveRange = function (state, unit) {
  var budget = GT.effMove(unit), seen = {}, queue = [{ x: unit.x, y: unit.y, c: 0 }];
  seen[GT.key(unit.x, unit.y)] = 0;
  var flying = !!GT.FLYING[unit.cls.id], swimmer = unit.cls.id === "prau";
  while (queue.length) {
    queue.sort(function (a, b) { return a.c - b.c; });
    var cur = queue.shift();
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {
      var nx = cur.x + d[0], ny = cur.y + d[1];
      var t = GT.terrainAt(state.map, nx, ny);
      if (!t) return;
      var cost = t.cost;
      if (cost >= 99) { if (flying) cost = 1; else if (swimmer) cost = 2; else return; }
      var occ = GT.unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) return; // cannot pass through foes
      var nc = cur.c + cost;
      if (nc > budget) return;
      var k = GT.key(nx, ny);
      if (seen[k] === undefined || nc < seen[k]) { seen[k] = nc; queue.push({ x: nx, y: ny, c: nc }); }
    });
  }
  // Cannot stop on an occupied tile (except own start).
  Object.keys(seen).forEach(function (k) {
    var p = k.split(","), occ = GT.unitAt(state, +p[0], +p[1]);
    if (occ && occ !== unit) delete seen[k];
  });
  return seen;
};

// Tiles a unit could attack from where it stands (for the red overlay).
GT.computeAttackRange = function (state, unit) {
  var r = GT.effRange(state, unit), out = [];
  for (var y = 0; y < state.map.grid.length; y++)
    for (var x = 0; x < state.map.grid[0].length; x++) {
      var d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= 1 && d <= r) out.push({ x: x, y: y });
    }
  return out;
};

GT.passivePow = function (unit, effect) {
  var ab = GT.abilitiesOf(unit.cls.id).find(function (a) { return a.kind === "passive" && a.effect === effect; });
  return ab ? ab.pow : 0;
};

// Full damage preview with reasons — shown BEFORE the player confirms.
GT.previewDamage = function (state, attacker, defender, ability) {
  var reasons = [];
  var atk = attacker.cls.atk + (attacker.bonusAtk || 0);
  if (attacker.side === "player") atk += GT.upgradeSum(state, "atk");
  if (attacker.status.haste) { atk += 2; reasons.push("Haste +2 atk"); }
  if (ability) {
    atk += ability.pow;
    if (ability.effect === "charge") atk += (attacker.movedTiles || 0);
    if (ability.id === "kris1" && defender.status.stun) { atk += 8; reasons.push("Stunned foe +8 (combo)"); }
  }
  if (defender.marked) {
    var mb = GT.passivePow(attacker, "markbonus");
    atk += 4 + mb; reasons.push("Marked +" + (4 + mb) + " (combo)");
  }
  var def = defender.cls.def + (defender.bonusDef || 0);
  if (defender.side === "player") def += GT.upgradeSum(state, "def");
  def += GT.passivePow(defender, "def");
  var dt = GT.terrainAt(state.map, defender.x, defender.y);
  if (dt && dt.def) { def += dt.def; reasons.push(dt.name + " +" + dt.def + " def"); }
  if (ability && ability.id === "mer2") { def = Math.max(0, def - 3); reasons.push("Piercing -3 def"); }
  var dmg = Math.max(1, atk - def);

  var hit = 85;
  var at = GT.terrainAt(state.map, attacker.x, attacker.y);
  if (at && at.hitBonus) { hit += at.hitBonus; reasons.push(at.name + " +" + at.hitBonus + " hit"); }
  if (attacker.side === "player") hit += GT.upgradeSum(state, "hit");
  if (dt && dt.evade) { hit -= dt.evade; reasons.push(dt.name + " +" + dt.evade + " evade"); }
  if (attacker.status.blind) { hit -= 30; reasons.push("Blind -30 hit"); }
  var ev = GT.passivePow(defender, "evade");
  if (ev && GT.dist(attacker, defender) <= 1) { hit -= ev; reasons.push("Reflex +" + ev + " evade"); }
  if (defender.cls.id === "dalang" && dt && dt.id === "jungle") { hit -= 20; reasons.push("Night Veil +20 evade"); }
  hit = Math.max(5, Math.min(100, hit));

  var crit = 10 + (attacker.side === "player" ? GT.upgradeSum(state, "crit") : 0);
  if (defender.status.stun) { crit += 40; reasons.push("Stunned: crit +40"); }
  return { dmg: dmg, hit: hit, crit: crit, reasons: reasons };
};

GT.applyDamage = function (state, target, amount, source) {
  var left = amount;
  if (target.shield > 0) {
    var absorbed = Math.min(target.shield, left);
    target.shield -= absorbed; left -= absorbed;
    if (absorbed) GT.log(state, target.name + " shield absorbs " + absorbed + ".");
  }
  target.hp = Math.max(0, target.hp - left);
  GT.popup(state, target.x, target.y, "-" + amount, "#ff6b5e");
  if (target.hp <= 0) GT.log(state, target.name + " is defeated!");
  return left;
};

GT.applyStatus = function (state, target, statusId, turns) {
  target.status[statusId] = Math.max(target.status[statusId] || 0, turns || 2);
  var s = GT.statusById(statusId);
  GT.popup(state, target.x, target.y, s ? s.icon + " " + s.name : statusId, "#ffd76a");
  GT.log(state, target.name + " gains " + (s ? s.name : statusId) + ".");
};

// Resolve one attack (basic or ability). Returns result summary.
GT.resolveAttack = function (state, attacker, defender, ability) {
  var pv = GT.previewDamage(state, attacker, defender, ability);
  var roll = state.rng() * 100;
  if (roll > pv.hit) {
    GT.popup(state, defender.x, defender.y, "MISS", "#cfd8dc");
    GT.log(state, attacker.name + " misses " + defender.name + " (" + pv.hit + "% hit).");
    if (attacker.side === "player") GT.sfxMiss();
    return { hit: false, dmg: 0, killed: false };
  }
  var crit = state.rng() * 100 < pv.crit;
  var dmg = crit ? Math.round(pv.dmg * 1.6) : pv.dmg;
  GT.applyDamage(state, defender, dmg, attacker);
  GT.log(state, attacker.name + (ability ? " uses " + ability.name : " attacks") +
    " -> " + defender.name + " for " + dmg + (crit ? " CRIT!" : "") + ".");
  if (attacker.side === "player") GT.sfxHit();
  if (ability) GT.applyAbilityEffect(state, attacker, defender, ability, dmg);
  // Silat counter passive.
  if (defender.hp > 0 && GT.dist(attacker, defender) <= 1) {
    var cp = GT.passivePow(defender, "counter");
    if (cp) { GT.applyDamage(state, attacker, cp, defender); GT.log(state, defender.name + " counters for " + cp + "."); }
  }
  return { hit: true, dmg: dmg, crit: crit, killed: defender.hp <= 0 };
};

GT.applyAbilityEffect = function (state, attacker, defender, ability, dmgDealt) {
  var e = ability.effect;
  if (e === "stun" || e === "burn" || e === "poison" || e === "slow" || e === "blind" || e === "root") {
    if (defender.hp > 0) GT.applyStatus(state, defender, e, e === "poison" ? 3 : 2);
  } else if (e === "mark") {
    defender.marked = true; GT.popup(state, defender.x, defender.y, "◎ MARKED", "#ffd76a");
    GT.log(state, defender.name + " is marked: allies deal bonus damage.");
  } else if (e === "push" && defender.hp > 0) {
    var dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
    if (dx && dy) dy = 0;
    var nx = defender.x + dx, ny = defender.y + dy;
    var t = GT.terrainAt(state.map, nx, ny);
    if (t && t.cost < 99 && !GT.unitAt(state, nx, ny)) {
      defender.x = nx; defender.y = ny;
      GT.log(state, defender.name + " is pushed onto " + t.name + ".");
      if (t.burn) { GT.applyDamage(state, defender, t.burn, attacker); GT.applyStatus(state, defender, "burn", 2); }
    }
  } else if (e === "drain") {
    var heal = Math.floor(dmgDealt / 2);
    attacker.hp = Math.min(attacker.maxhp, attacker.hp + heal);
    GT.popup(state, attacker.x, attacker.y, "+" + heal, "#7fe0a8");
  }
};

// Support ability on an ally/self (heal, shield, haste).
GT.resolveSupport = function (state, caster, target, ability) {
  if (ability.effect === "heal") {
    var amt = ability.pow + GT.upgradeSum(state, "heal");
    target.hp = Math.min(target.maxhp, target.hp + amt);
    GT.popup(state, target.x, target.y, "+" + amt, "#7fe0a8");
    GT.log(state, caster.name + " heals " + target.name + " for " + amt + ".");
    GT.sfxHeal();
  } else if (ability.effect === "shield") {
    target.shield += ability.pow;
    GT.applyStatus(state, target, "shield", 3);
    GT.log(state, caster.name + " shields " + target.name + " (" + ability.pow + ").");
  } else if (ability.effect === "haste") {
    GT.applyStatus(state, target, "haste", 2);
    GT.log(state, caster.name + " hastens " + target.name + ".");
    GT.sfxHeal();
  }
};

// Start-of-phase status ticks for one side.
GT.tickStatuses = function (state, side) {
  state.units.filter(function (u) { return u.side === side && u.hp > 0; }).forEach(function (u) {
    ["burn", "poison"].forEach(function (s) {
      if (u.status[s] && u.hp > 0) {
        GT.applyDamage(state, u, 3, null);
        GT.log(state, u.name + " suffers 3 " + s + " damage.");
      }
    });
    var t = GT.terrainAt(state.map, u.x, u.y);
    if (t && t.burn && u.hp > 0 && !GT.FLYING[u.cls.id]) {
      GT.applyDamage(state, u, t.burn, null);
      GT.log(state, u.name + " stands in volcanic ash: " + t.burn + " damage.");
    }
    // Dukun cleanse aura.
    var nearDukun = state.units.some(function (o) {
      return o.hp > 0 && o.side === u.side && o.cls.id === "dukun" && GT.dist(o, u) <= 1;
    });
    if (nearDukun) { delete u.status.burn; delete u.status.poison; }
    Object.keys(u.status).forEach(function (s) {
      u.status[s] -= 1;
      if (u.status[s] <= 0) delete u.status[s];
    });
    if (u.shield <= 0) delete u.status.shield;
  });
};
