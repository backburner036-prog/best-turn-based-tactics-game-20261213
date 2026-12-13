// screens.js — title, archipelago campaign map (6 missions + 18 upgrades),
// codex of 12 classes, and the battle result screen with medals.
"use strict";
window.GT = window.GT || {};

GT.drawTitle = function (state, ctx) {
  GT.drawBackground(ctx);
  GT.batikTrim(ctx, 40, 30, 1200, "#5e7fb8");
  GT.batikTrim(ctx, 40, 660, 1200, "#5e7fb8");
  // Gunungan (wayang mountain) silhouette.
  ctx.fillStyle = "#3a2c14"; ctx.strokeStyle = "#c9a24a"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(640, 90); ctx.quadraticCurveTo(760, 300, 830, 520);
  ctx.lineTo(450, 520); ctx.quadraticCurveTo(520, 300, 640, 90);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e8b13c"; ctx.beginPath(); ctx.arc(640, 240, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 84px Georgia,serif"; ctx.textAlign = "center";
  ctx.fillText("GONG TEMPO", 640, 130);
  ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 27px Georgia,serif";
  ctx.fillText("12 Unit Classes · 6 Maps · 36 Abilities · One Archipelago Campaign", 640, 196);
  ctx.font = "19px Georgia,serif"; ctx.fillStyle = "#cbbf9f";
  GT.wrapText(ctx, "Turn-based tactics across Borobudur, Bromo, Bali, Toba, Komodo and the Batik Gate. " +
    "Every action fills the Resonance meter — the 4th action strikes the great Gong. " +
    "Delay your units to land that strike at the perfect moment.",
    290, 540, 700, 26, 3);
  GT.button(state, ctx, 490, 626, 300, 52, "▶  PLAY CAMPAIGN", "campaign", null, true);
};

GT.drawCampaign = function (state, ctx) {
  GT.drawBackground(ctx);
  GT.batikTrim(ctx, 24, 8, 1232, "#5e7fb8");
  ctx.textBaseline = "top";
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 34px Georgia,serif"; ctx.textAlign = "left";
  ctx.fillText("🗺 ARCHIPELAGO CAMPAIGN — 6 MISSIONS", 24, 34);
  ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 18px Georgia,serif";
  ctx.fillText("Campaign points: " + state.save.points + "   ·   Upgrades owned: " +
    Object.keys(state.save.upgrades).length + " / 18   ·   Click a mission to play", 24, 80);
  // Stylised island chain.
  ctx.strokeStyle = "rgba(120,180,255,0.5)"; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
  ctx.beginPath();
  var nodes = [[130, 300], [320, 240], [500, 320], [680, 235], [855, 315], [1045, 240]];
  nodes.forEach(function (n, i) { if (i === 0) ctx.moveTo(n[0], n[1]); else ctx.lineTo(n[0], n[1]); });
  ctx.stroke(); ctx.setLineDash([]);
  GT.MAPS.forEach(function (m, i) {
    var n = nodes[i], unlocked = i <= state.save.unlocked;
    var medal = state.save.medals[m.id];
    ctx.fillStyle = unlocked ? "#33291f" : "#1c1826";
    GT.roundRect(ctx, n[0] - 84, n[1] - 62, 168, 124, 12); ctx.fill();
    ctx.strokeStyle = medal ? "#ffd76a" : unlocked ? "#c9a24a" : "#444";
    ctx.lineWidth = medal ? 4 : 2; ctx.stroke();
    ctx.fillStyle = unlocked ? "#ffd76a" : "#777";
    ctx.font = "bold 30px Georgia,serif"; ctx.textAlign = "center";
    ctx.fillText(unlocked ? String(i + 1) : "🔒", n[0], n[1] - 52);
    ctx.fillStyle = unlocked ? "#f5ecd7" : "#888"; ctx.font = "bold 15px Georgia,serif";
    GT.wrapText(ctx, m.name, n[0], n[1] - 14, 156, 17, 2);
    ctx.fillStyle = "#cbbf9f"; ctx.font = "12.5px Georgia,serif";
    ctx.fillText(m.place + " · " + m.enemies.length + " foes", n[0], n[1] + 24);
    if (medal) { ctx.font = "20px sans-serif"; ctx.fillText(medal, n[0], n[1] + 42); }
    if (unlocked) state.buttons.push({ x: n[0] - 84, y: n[1] - 62, w: 168, h: 124, action: "mission", arg: i });
  });
  // 18 upgrades grid.
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 22px Georgia,serif"; ctx.textAlign = "left";
  ctx.fillText("⬆ 18 CAMPAIGN UPGRADES (click to buy with points)", 24, 408);
  GT.UPGRADES.forEach(function (u, i) {
    var col = i % 6, row = Math.floor(i / 6);
    var x = 24 + col * 206, y = 442 + row * 72;
    var owned = !!state.save.upgrades[u.id];
    ctx.fillStyle = owned ? "#2a4a2a" : "#241f30";
    GT.roundRect(ctx, x, y, 196, 62, 8); ctx.fill();
    ctx.strokeStyle = owned ? "#69d97a" : "#8a7a55"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 14px Georgia,serif"; ctx.textAlign = "left";
    ctx.fillText((owned ? "✔ " : "") + u.name, x + 8, y + 6);
    ctx.fillStyle = "#ffd76a"; ctx.font = "bold 13px Georgia,serif";
    ctx.fillText(owned ? "OWNED" : u.cost + " pts", x + 8, y + 26);
    ctx.fillStyle = "#cbbf9f"; ctx.font = "11.5px Georgia,serif";
    GT.wrapText(ctx, u.desc, x + 8, y + 42, 182, 13, 1);
    if (!owned) state.buttons.push({ x: x, y: y, w: 196, h: 62, action: "buy", arg: u.id });
  });
  GT.button(state, ctx, 24, 664, 200, 42, "📖 CODEX (12)", "codex", null, false);
  GT.button(state, ctx, 1056, 664, 200, 42, "↺ RESET SAVE", "resetSave", null, false);
};

GT.drawCodex = function (state, ctx) {
  GT.drawBackground(ctx);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 34px Georgia,serif"; ctx.textAlign = "left";
  ctx.fillText("📖 CODEX — 12 UNIT CLASSES · 36 ABILITIES", 24, 22);
  ctx.fillStyle = "#cbbf9f"; ctx.font = "16px Georgia,serif";
  ctx.fillText("8 terrains · 8 status effects · 3 enemy behaviours (charger / skirmisher / boss) · Gong Tempo on every 4th action", 24, 62);
  GT.CLASSES.forEach(function (c, i) {
    var col = i % 4, row = Math.floor(i / 4);
    var x = 24 + col * 308, y = 92 + row * 176, w = 296, h = 164;
    ctx.fillStyle = "rgba(24,20,32,0.94)"; GT.roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = c.color; ctx.lineWidth = 2.5; ctx.stroke();
    GT.drawUnitShape(ctx, { cls: c, side: "player" }, x + 36, y + 40, 22);
    ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 18px Georgia,serif"; ctx.textAlign = "left";
    ctx.fillText(c.name, x + 70, y + 12);
    ctx.font = "bold 13.5px Georgia,serif"; ctx.fillStyle = "#ffd76a";
    ctx.fillText("HP " + c.hp + " ATK " + c.atk + " DEF " + c.def + " MOV " + c.move + " RNG " + c.range, x + 70, y + 36);
    ctx.fillStyle = "#cbbf9f"; ctx.font = "12.5px Georgia,serif";
    GT.wrapText(ctx, c.desc, x + 70, y + 54, w - 80, 15, 1);
    GT.abilitiesOf(c.id).forEach(function (ab, j) {
      ctx.fillStyle = ab.kind === "passive" ? "#a8d8ff" : "#f5ecd7";
      ctx.font = "bold 13px Georgia,serif";
      ctx.fillText((j + 1) + ". " + ab.name + (ab.kind === "passive" ? " (passive)" : ""), x + 12, y + 76 + j * 28);
      ctx.fillStyle = "#cbbf9f"; ctx.font = "11.5px Georgia,serif";
      GT.wrapText(ctx, ab.desc, x + 12, y + 92 + j * 28, w - 24, 13, 1);
    });
  });
  GT.button(state, ctx, 490, 630, 300, 48, "◀ BACK", "back", null, true);
};

GT.drawResult = function (state, ctx) {
  GT.drawBackground(ctx);
  GT.batikTrim(ctx, 40, 40, 1200, "#5e7fb8");
  var r = state.result;
  ctx.textAlign = "center";
  ctx.fillStyle = r.win ? "#ffd76a" : "#ff9d8a";
  ctx.font = "bold 72px Georgia,serif";
  ctx.fillText(r.win ? "🏆 VICTORY!" : "💀 DEFEAT", 640, 110);
  ctx.fillStyle = "#f5ecd7"; ctx.font = "bold 28px Georgia,serif";
  ctx.fillText(state.map.name + " — finished in round " + state.round + " / " + state.map.rounds, 640, 210);
  if (r.win) {
    ctx.font = "64px sans-serif"; ctx.fillText(r.medal, 640, 262);
    ctx.font = "bold 24px Georgia,serif"; ctx.fillStyle = "#ffd76a";
    ctx.fillText(r.medalName + " medal · +" + r.points + " campaign points · +" + r.xp + " XP", 640, 350);
  } else {
    ctx.font = "21px Georgia,serif"; ctx.fillStyle = "#cbbf9f";
    ctx.fillText(r.reason, 640, 280);
  }
  ctx.font = "18px Georgia,serif"; ctx.fillStyle = "#cbbf9f";
  GT.wrapText(ctx, "Survivors: " + state.units.filter(function (u) { return u.side === "player" && u.hp > 0; })
    .map(function (u) { return u.name + " Lv" + u.level; }).join(", ") || "none", 340, 410, 600, 24, 3);
  if (r.win && state.missionIndex < GT.MAPS.length - 1)
    GT.button(state, ctx, 340, 520, 280, 54, "▶ NEXT MISSION", "nextMission", null, true);
  GT.button(state, ctx, 660, 520, 280, 54, "🗺 CAMPAIGN MAP", "campaign", null, !r.win);
  GT.button(state, ctx, 490, 592, 300, 48, "↺ REPLAY MISSION", "replay", null, false);
};
