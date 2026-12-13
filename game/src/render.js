// render.js — canvas drawing: board, terrain patterns, unit silhouettes,
// move/attack overlays, and the campaign / codex / title / result screens.
"use strict";
window.GT = window.GT || {};

GT.drawBackground = function (ctx) {
  var g = ctx.createLinearGradient(0, 0, 0, GT.LAYOUT.H);
  g.addColorStop(0, "#241d33"); g.addColorStop(1, "#14101e");
  ctx.fillStyle = g; ctx.fillRect(0, 0, GT.LAYOUT.W, GT.LAYOUT.H);
};

GT.drawTerrainTile = function (ctx, t, px, py, s, gx, gy) {
  ctx.fillStyle = t.color; ctx.fillRect(px, py, s, s);
  ctx.strokeStyle = t.edge; ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
  ctx.save(); ctx.beginPath(); ctx.rect(px, py, s, s); ctx.clip();
  var cx = px + s / 2, cy = py + s / 2, seed = (gx * 7 + gy * 13) % 5;
  if (t.id === "jungle") {
    ctx.fillStyle = "#2e7d43";
    [[-14, 6], [2, -8], [14, 8]].forEach(function (o) {
      ctx.beginPath(); ctx.moveTo(cx + o[0], cy + o[1] - 16);
      ctx.lineTo(cx + o[0] - 10, cy + o[1] + 8); ctx.lineTo(cx + o[0] + 10, cy + o[1] + 8);
      ctx.closePath(); ctx.fill();
    });
  } else if (t.id === "hill") {
    ctx.strokeStyle = "#a68f57"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy + 14, 18, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + 14, 10, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#ffd76a"; ctx.font = "bold 13px Georgia,serif"; ctx.textAlign = "center";
    ctx.fillText("▲+RNG", cx, cy + 20);
  } else if (t.id === "rice") {
    ctx.strokeStyle = "rgba(190,230,160,0.75)"; ctx.lineWidth = 2;
    for (var i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(px + 3, py + 10 + i * 13);
      ctx.quadraticCurveTo(cx, py + 4 + i * 13, px + s - 3, py + 10 + i * 13); ctx.stroke();
    }
  } else if (t.id === "river") {
    ctx.strokeStyle = "rgba(150,210,255,0.8)"; ctx.lineWidth = 2.5;
    for (var j = 0; j < 3; j++) {
      ctx.beginPath();
      for (var x = 0; x <= s; x += 8)
        ctx.lineTo(px + x, py + 12 + j * 16 + Math.sin((x + seed * 9) / 9) * 3);
      ctx.stroke();
    }
  } else if (t.id === "bridge") {
    ctx.fillStyle = "#a3805a";
    for (var b = 0; b < 4; b++) ctx.fillRect(px + 4, py + 5 + b * 13, s - 8, 8);
    ctx.strokeStyle = "#654c2f"; ctx.lineWidth = 2;
    ctx.strokeRect(px + 4, py + 3, s - 8, s - 6);
  } else if (t.id === "ash") {
    ctx.fillStyle = "rgba(255,120,60,0.85)";
    [[-12, -8], [8, 2], [-2, 14], [15, -14]].forEach(function (o) {
      ctx.beginPath(); ctx.arc(cx + o[0], cy + o[1], 3.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#ffb08a"; ctx.font = "bold 12px Georgia,serif"; ctx.textAlign = "center";
    ctx.fillText("🔥3", cx, cy + 22);
  } else if (t.id === "temple") {
    ctx.strokeStyle = "#cabd9d"; ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 7, py + 7, s - 14, s - 14);
    ctx.strokeRect(px + 15, py + 15, s - 30, s - 30);
    ctx.fillStyle = "#5c502f"; ctx.font = "bold 14px Georgia,serif"; ctx.textAlign = "center";
    ctx.fillText("🛕", cx, cy + 5);
  } else {
    ctx.strokeStyle = "rgba(140,190,110,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 12 + seed * 6, py + s - 8);
    ctx.lineTo(px + 16 + seed * 6, py + s - 20); ctx.stroke();
  }
  ctx.restore();
};

GT.drawUnitShape = function (ctx, unit, cx, cy, r) {
  var c = unit.cls;
  ctx.fillStyle = c.color; ctx.strokeStyle = unit.side === "player" ? "#7fc4ff" : "#ff7a6b";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (c.shape === "circle") ctx.arc(cx, cy, r, 0, Math.PI * 2);
  else if (c.shape === "square") ctx.rect(cx - r, cy - r, r * 2, r * 2);
  else if (c.shape === "diamond") {
    ctx.moveTo(cx, cy - r - 3); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r + 3); ctx.lineTo(cx - r, cy);
    ctx.closePath();
  } else if (c.shape === "triangle") {
    ctx.moveTo(cx, cy - r - 4); ctx.lineTo(cx + r + 2, cy + r); ctx.lineTo(cx - r - 2, cy + r);
    ctx.closePath();
  } else if (c.shape === "hex") {
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 3 * i - Math.PI / 2;
      var px = cx + Math.cos(a) * (r + 2), py = cy + Math.sin(a) * (r + 2);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else { // star (garuda)
    for (var j = 0; j < 10; j++) {
      var a2 = Math.PI / 5 * j - Math.PI / 2, rr = j % 2 ? r * 0.55 : r + 5;
      var qx = cx + Math.cos(a2) * rr, qy = cy + Math.sin(a2) * rr;
      if (j === 0) ctx.moveTo(qx, qy); else ctx.lineTo(qx, qy);
    }
    ctx.closePath();
  }
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#1c1626"; ctx.font = "bold 19px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(c.icon, cx, cy + 1);
  ctx.textBaseline = "top";
};

GT.drawUnit = function (state, ctx, unit) {
  var p = GT.tilePx(unit.x, unit.y), s = GT.LAYOUT.tile;
  var cx = p.x + s / 2, cy = p.y + s / 2 - 3;
  if (state.selected === unit) {
    ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 4;
    ctx.strokeRect(p.x + 2, p.y + 2, s - 4, s - 4);
  }
  if (unit.acted && unit.side === "player") ctx.globalAlpha = 0.45;
  GT.drawUnitShape(ctx, unit, cx, cy, 17);
  ctx.globalAlpha = 1;
  // HP bar
  var w = s - 10, frac = Math.max(0, unit.hp / unit.maxhp);
  ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(p.x + 5, p.y + s - 11, w, 8);
  ctx.fillStyle = frac > 0.5 ? "#69d97a" : frac > 0.25 ? "#e8b13c" : "#e05a4e";
  ctx.fillRect(p.x + 6, p.y + s - 10, (w - 2) * frac, 6);
  ctx.fillStyle = "#fff"; ctx.font = "bold 10px Georgia,serif"; ctx.textAlign = "center";
  ctx.fillText(unit.hp + "/" + unit.maxhp, cx, p.y + s - 12);
  // Status + mark + boss pips
  var pips = Object.keys(unit.status).map(function (k) {
    var st = GT.statusById(k); return st ? st.icon : "";
  }).join("");
  if (unit.marked) pips += "◎";
  if (pips) { ctx.font = "13px sans-serif"; ctx.fillText(pips, cx, p.y + 1); }
  if (unit.ai === "boss") {
    ctx.fillStyle = "rgba(60,10,8,0.9)"; ctx.fillRect(p.x + 2, p.y + 1, s - 4, 15);
    ctx.fillStyle = "#ffb08a"; ctx.font = "bold 11px Georgia,serif";
    ctx.fillText(unit.phase2 ? "PHASE 2!" : "👹 BOSS", cx, p.y + 3);
  }
};

GT.drawBoard = function (state, ctx) {
  var L = GT.LAYOUT;
  ctx.fillStyle = "#0f0c16";
  ctx.fillRect(L.boardX - 6, L.boardY - 6, L.cols * L.tile + 12, L.rows * L.tile + 12);
  for (var y = 0; y < L.rows; y++) for (var x = 0; x < L.cols; x++) {
    var p = GT.tilePx(x, y);
    GT.drawTerrainTile(ctx, GT.terrainAt(state.map, x, y), p.x, p.y, L.tile, x, y);
  }
  // Move overlay (blue) then attack overlay (red rim), translucent so board shows.
  if (state.selected && state.phase === "player" && !state.selected.acted) {
    Object.keys(state.moveRange || {}).forEach(function (k) {
      var q = k.split(","), p = GT.tilePx(+q[0], +q[1]);
      ctx.fillStyle = "rgba(70,150,255,0.22)"; ctx.fillRect(p.x + 2, p.y + 2, L.tile - 4, L.tile - 4);
      ctx.strokeStyle = "rgba(150,205,255,0.95)"; ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 2, p.y + 2, L.tile - 4, L.tile - 4);
    });
    (state.attackRange || []).forEach(function (t) {
      var p = GT.tilePx(t.x, t.y);
      ctx.fillStyle = "rgba(255,70,50,0.13)"; ctx.fillRect(p.x + 2, p.y + 2, L.tile - 4, L.tile - 4);
      ctx.strokeStyle = "rgba(255,110,90,0.9)"; ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]); ctx.strokeRect(p.x + 4, p.y + 4, L.tile - 8, L.tile - 8); ctx.setLineDash([]);
    });
  }
  if (state.cursor) {
    var cp = GT.tilePx(state.cursor.x, state.cursor.y);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    ctx.strokeRect(cp.x + 1, cp.y + 1, L.tile - 2, L.tile - 2);
  }
  state.units.filter(function (u) { return u.hp > 0; })
    .sort(function (a, b) { return a.y - b.y; })
    .forEach(function (u) { GT.drawUnit(state, ctx, u); });
  // Floating popups
  state.popups.forEach(function (pop) {
    var p = GT.tilePx(pop.x, pop.y);
    ctx.fillStyle = pop.color; ctx.font = "bold 19px Georgia,serif"; ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(0,0,0,0.8)"; ctx.lineWidth = 4;
    var yy = p.y - 6 - (state.shotMode ? 0 : pop.t * 0.7);
    ctx.strokeText(pop.text, p.x + L.tile / 2, yy);
    ctx.fillText(pop.text, p.x + L.tile / 2, yy);
  });
  // Legend
  ctx.fillStyle = "#cbbf9f"; ctx.font = "bold 13px Georgia,serif"; ctx.textAlign = "left";
  ctx.fillText("■ move range   ", L.boardX, L.boardY + L.rows * L.tile + 16);
  ctx.fillStyle = "#7fc4ff"; ctx.fillText("blue = move", L.boardX + 118, L.boardY + L.rows * L.tile + 16);
  ctx.fillStyle = "#ff9d8a"; ctx.fillText("red dashed = attack range", L.boardX + 220, L.boardY + L.rows * L.tile + 16);
  ctx.fillStyle = "#cbbf9f";
  ctx.fillText("Jungle +evade · Hill +range · Rice slow · River blocks · Ash burns · Temple +def",
    L.boardX, L.boardY + L.rows * L.tile + 38);
};

GT.drawSelectedPanel = function (state, ctx, x, y, w) {
  var u = state.selected;
  GT.panel(ctx, x, y, w, 196, u ? "SELECTED UNIT" : "SELECT A UNIT");
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  if (!u) {
    ctx.fillStyle = "#f5ecd7"; ctx.font = "16px Georgia,serif";
    GT.wrapText(ctx, "Click a blue-ringed unit (or press Tab). Blue tiles = move, red dashed = attack range. Click a foe to preview damage, click again to strike.",
      x + 14, y + 48, w - 28, 21, 5);
    return;
  }
  GT.drawUnitShape(ctx, u, x + 44, y + 74, 24);
  ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 23px Georgia,serif";
  ctx.fillText(u.name, x + 84, y + 44);
  ctx.font = "15px Georgia,serif"; ctx.fillStyle = "#cbbf9f";
  ctx.fillText(u.cls.desc, x + 84, y + 74);
  ctx.font = "bold 16px Georgia,serif"; ctx.fillStyle = "#f5ecd7";
  var t = GT.terrainAt(state.map, u.x, u.y);
  ctx.fillText("HP " + u.hp + "/" + u.maxhp + "   ATK " + u.cls.atk + "   DEF " + u.cls.def +
    "   MOVE " + GT.effMove(u) + "   RANGE " + GT.effRange(state, u) +
    "   Lv " + u.level + "   on " + (t ? t.name : ""), x + 14, y + 104);
  // Ability buttons 1-3
  var abs = GT.abilitiesOf(u.cls.id);
  abs.forEach(function (ab, i) {
    var bx = x + 14 + i * ((w - 28) / 3), bw = (w - 28) / 3 - 8;
    var cd = u.cooldowns[ab.id] || 0;
    var label = (i + 1) + " " + ab.name + (ab.kind === "passive" ? " (passive)" : cd ? " cd" + cd : "");
    GT.button(state, ctx, bx, y + 132, bw, 34, label, "ability", ab.id,
      state.armedAbility === ab.id);
    ctx.fillStyle = "#cbbf9f"; ctx.font = "11.5px Georgia,serif"; ctx.textAlign = "left";
    GT.wrapText(ctx, ab.desc, bx + 2, y + 170, bw - 2, 13, 2);
  });
};

GT.drawBattle = function (state, ctx) {
  GT.drawBackground(ctx);
  GT.drawTurnRibbon(state, ctx);
  GT.drawBoard(state, ctx);
  var x = GT.LAYOUT.panelX, w = GT.LAYOUT.panelW;
  GT.drawObjective(state, ctx, x, 100, w);
  GT.drawGongMeter(state, ctx, x, 168, w);
  if (state.preview) GT.drawPreview(state, ctx, x, 248, w);
  else GT.drawSelectedPanel(state, ctx, x, 248, w);
  // Action buttons
  GT.button(state, ctx, x, 456, 168, 42, "⏳ DELAY UNIT", "delay", null, false);
  GT.button(state, ctx, x + 180, 456, 168, 42, "✔ WAIT / DONE", "wait", null, false);
  GT.button(state, ctx, x + 360, 456, 180, 42, "▶ END TURN (Space)", "endTurn", null, true);
  GT.drawLog(state, ctx, x, 510, w, 104);
  ctx.fillStyle = "#8a7a55"; ctx.font = "13px Georgia,serif"; ctx.textAlign = "left";
  ctx.fillText("Keys: Tab next unit · 1-3 ability · Space end turn · Esc cancel · WASD/arrows + Enter",
    x, 624);
  GT.button(state, ctx, x, 648, 168, 40, "🗺 CAMPAIGN", "campaign", null, false);
  GT.button(state, ctx, x + 180, 648, 168, 40, "📖 CODEX (12)", "codex", null, false);
  GT.button(state, ctx, x + 360, 648, 180, 40, state.audioOn ? "🔊 SOUND ON" : "🔇 SOUND OFF", "sound", null, false);
  if (state.banner) {
    ctx.fillStyle = "rgba(20,14,8,0.88)";
    GT.roundRect(ctx, 240, 300, 800, 92, 14); ctx.fill();
    ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#ffd76a"; ctx.font = "bold 40px Georgia,serif"; ctx.textAlign = "center";
    ctx.fillText(state.banner, 640, 326);
  }
};
