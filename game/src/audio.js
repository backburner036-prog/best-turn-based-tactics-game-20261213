// audio.js — synthesized gamelan audio (WebAudio, starts after user gesture).
"use strict";
window.GT = window.GT || {};

GT.audio = { ctx: null, enabled: true };
GT.audioInit = function () {
  if (GT.audio.ctx || !window.AudioContext) return;
  try { GT.audio.ctx = new window.AudioContext(); } catch (e) { GT.audio.ctx = null; }
};
// Pelog-ish pentatonic scale, bronze-key timbre: sine + detuned partial, fast decay.
GT.PELOG = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
GT.playTone = function (freq, dur, gain, type) {
  var ctx = GT.audio.ctx;
  if (!ctx || !GT.audio.enabled) return;
  var t = ctx.currentTime;
  var osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type || "sine"; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
};
GT.sfxSelect = function () { GT.playTone(GT.PELOG[4], 0.18, 0.08); };
GT.sfxMove = function () { GT.playTone(GT.PELOG[2], 0.14, 0.06); GT.playTone(GT.PELOG[3], 0.16, 0.05); };
GT.sfxHit = function () { GT.playTone(140, 0.22, 0.16, "triangle"); GT.playTone(GT.PELOG[1], 0.2, 0.07); };
GT.sfxMiss = function () { GT.playTone(880, 0.12, 0.04, "sine"); };
GT.sfxHeal = function () { GT.playTone(GT.PELOG[5], 0.35, 0.07); GT.playTone(GT.PELOG[7], 0.4, 0.05); };
GT.sfxGong = function () {
  // The great gong: low fundamental + shimmering partials, long decay.
  GT.playTone(98, 2.4, 0.30); GT.playTone(147, 1.9, 0.16);
  GT.playTone(196, 1.5, 0.10); GT.playTone(294, 1.1, 0.06);
};
GT.sfxWin = function () {
  [0, 2, 4, 5, 7].forEach(function (n, i) {
    setTimeout(function () { GT.playTone(GT.PELOG[n], 0.5, 0.09); }, i * 130);
  });
};
GT.sfxLose = function () { GT.playTone(196, 0.8, 0.12); GT.playTone(147, 1.1, 0.12); };
