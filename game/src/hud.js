// hud.js — HUD panels: turn-order ribbon, Gong Tempo meter, objective,
// damage preview, battle log, buttons. Batik mega-mendung scallop trim.
"use strict";
window.GT = window.GT || {};

GT.LAYOUT = { W: 1280, H: 720, boardX: 24, boardY: 108, tile: 56, cols: 12, rows: 9,
              panelX: 716, panelW: 540 };
GT.tilePx = function (x, y) {
  return { x: GT.LAYOUT.boardX + x * GT.LAYOUT.tile, y: GT.LAYOUT.boardY + y * GT.LAYOUT.tile };
};

GT.roundRect = function (ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};
// Mega mendung: rows of overlapping scallop arcs (batik cloud motif).
GT.batikTrim = function (ctx, x, y, w, color) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.globalAlpha = 0.55;
  for (var i = 0; i < w / 26; i++) {
    ctx.beginPath(); ctx.arc(x + 13 + i * 26, y + 8, 12, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 13 + i * 26, y + 8, 7, Math.PI, 0); ctx.stroke();
  }
  ctx.restore();
};
GT.panel = function (ctx, x, y, w, h, title) {
  ctx.fillStyle = "rgba(24,20,32,0.92)"; GT.roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "#c9a24a"; ctx.lineWidth = 2; ctx.stroke();
  GT.batikTrim(ctx, x + 8, y + 2, w - 16, "#5e7fb8");
  if (title) {
    ctx.fillStyle = "#ffd76a"; ctx.font = "bold 17px Georgia, serif";
    ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText(title, x + 14, y + 16);
  }
};
GT.button = function (state, ctx, x, y, w, h, label, action, arg, hot) {
  ctx.fillStyle = hot ? "#8a5a1e" : "#33291f";
  GT.roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = hot ? "#ffd76a" : "#8a7a55"; ctx.lineWidth = hot ? 3 : 2; ctx.stroke();
  ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 16px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  state.buttons.push({ x: x, y: y, w: w, h: h, action: action, arg: arg });
};
GT.wrapText = function (ctx, text, x, y, maxW, lineH, maxLines) {
  var words = String(text).split(" "), line = "", lines = 0;
  for (var i = 0; i < words.length; i++) {
    var test = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++; line = words[i];
      if (maxLines && lines >= maxLines) return lines;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
};

// Turn-order ribbon across the top: every living unit by speed, active highlighted.
GT.drawTurnRibbon = function (state, ctx) {
  ctx.fillStyle = "rgba(18,15,26,0.95)"; ctx.fillRect(0, 0, GT.LAYOUT.W, 92);
  GT.batikTrim(ctx, 8, 74, GT.LAYOUT.W - 16, "#5e7fb8");
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 20px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("GONG TEMPO", 18, 30);
  ctx.fillStyle = "#cbbf9f"; ctx.font = "13px Georgia, serif";
  ctx.fillText(state.map ? state.map.name + " · " + state.map.place : "Archipelago Campaign", 18, 56);
  var order = GT.turnOrder(state);
  var x = 300;
  ctx.font = "bold 12px Georgia, serif"; ctx.fillStyle = "#cbbf9f";
  ctx.fillText("TURN ORDER →", x, 16);
  order.slice(0, 14).forEach(function (u) {
    var active = state.selected === u;
    ctx.fillStyle = u.side === "player" ? "#1d3a5f" : "#5f1d1d";
    GT.roundRect(ctx, x, 26, 52, 44, 7); ctx.fill();
    ctx.strokeStyle = active ? "#ffd76a" : (u.acted ? "#555" : "#c9a24a");
    ctx.lineWidth = active ? 4 : 2; ctx.stroke();
    ctx.fillStyle = u.cls.color; ctx.font = "20px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(u.cls.icon, x + 26, 44);
    ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 10px Georgia, serif";
    ctx.fillText(u.name.split(" ")[0].toUpperCase().slice(0, 7), x + 26, 62);
    if (u.acted) { ctx.fillStyle = "rgba(0,0,0,0.55)"; GT.roundRect(ctx, x, 26, 52, 44, 7); ctx.fill(); }
    x += 58;
  });
  ctx.textAlign = "left";
};
GT.turnOrder = function (state) {
  if (!state.units) return [];
  return state.units.filter(function (u) { return u.hp > 0; })
    .slice().sort(function (a, b) {
      var sa = a.cls.spd - (a.delayed ? 20 : 0), sb = b.cls.spd - (b.delayed ? 20 : 0);
      return sb - sa || (a.side === b.side ? 0 : a.side === "player" ? -1 : 1);
    });
};

// Gong Tempo meter: resonance pips; the next action at full pips strikes the Gong.
GT.drawGongMeter = function (state, ctx, x, y, w) {
  var need = GT.gongNeed(state);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText("🔔 GONG TEMPO — Resonance " + state.resonance + "/" + need, x, y);
  for (var i = 0; i < need; i++) {
    var cx = x + 24 + i * 46, cy = y + 44;
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fillStyle = i < state.resonance ? "#e8b13c" : "#3a3348"; ctx.fill();
    ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = i < state.resonance ? "#3a2a08" : "#8a7a55";
    ctx.font = "bold 15px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), cx, cy + 1);
  }
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillStyle = "#cbbf9f"; ctx.font = "14px Georgia, serif";
  var msg = state.resonance >= need - 1
    ? "NEXT ACTION STRIKES THE GONG: allies heal + haste, nearest foe stunned!"
    : "Every action fills Resonance. Action " + need + " strikes the Gong. Delay to time it!";
  GT.wrapText(ctx, msg, x + need * 46 + 16, y + 26, w - need * 46 - 20, 18, 3);
};
GT.gongNeed = function (state) { return GT.upgradeSum(state, "gong2") ? 3 : 4; };

GT.drawObjective = function (state, ctx, x, y, w) {
  var foes = state.units.filter(function (u) { return u.side === "enemy" && u.hp > 0; }).length;
  var text = state.map.objectiveText.replace("{n}", String(foes));
  ctx.fillStyle = "#ff9d8a"; ctx.font = "bold 26px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText("⚑ " + text, x, y);
  ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("Round " + state.round + " / " + state.map.rounds +
    "   ·   Foes left: " + foes +
    "   ·   " + (state.phase === "player" ? "YOUR TURN" : "ENEMY TURN"), x, y + 34);
};

GT.drawPreview = function (state, ctx, x, y, w) {
  var pv = state.preview;
  if (!pv) return;
  ctx.fillStyle = "rgba(70,26,20,0.95)"; GT.roundRect(ctx, x, y, w, 118, 10); ctx.fill();
  ctx.strokeStyle = "#ff9d8a"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 18px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText("⚔ DAMAGE PREVIEW — click foe again to strike", x + 14, y + 10);
  ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 21px Georgia, serif";
  ctx.fillText(pv.attacker.name + " → " + pv.defender.name +
    (pv.ability ? " · " + pv.ability.name : ""), x + 14, y + 38);
  ctx.font = "bold 20px Georgia, serif"; ctx.fillStyle = "#ff9d8a";
  ctx.fillText("DMG " + pv.data.dmg, x + 14, y + 66);
  ctx.fillStyle = "#a8d8ff"; ctx.fillText("HIT " + pv.data.hit + "%", x + 130, y + 66);
  ctx.fillStyle = "#ffd76a"; ctx.fillText("CRIT " + pv.data.crit + "%", x + 250, y + 66);
  ctx.fillStyle = "#cbbf9f"; ctx.font = "14px Georgia, serif";
  ctx.fillText(pv.data.reasons.join(" · ") || "No terrain modifiers.", x + 14, y + 92);
};

GT.drawLog = function (state, ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(18,15,26,0.9)"; GT.roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = "#5e5340"; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = "#cbbf9f"; ctx.font = "13px Georgia, serif";
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  var lines = state.log.slice(-Math.floor(h / 17));
  lines.forEach(function (line, i) { ctx.fillText(line.slice(0, 86), x + 10, y + 6 + i * 17); });
};
GT.log = function (state, msg) { state.log.push(msg); if (state.log.length > 80) state.log.shift(); };
GT.popup = function (state, gx, gy, text, color) {
  state.popups.push({ x: gx, y: gy, text: text, color: color, t: state.shotMode ? 30 : 0 });
};
