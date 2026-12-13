// abilities.js — 36 named abilities, 3 per class (actives + passives, combos).
// kind: "active" (button 1-3) or "passive" (always on).
// target: "enemy" | "ally" | "self" | "aoe" (enemy + neighbours).
// effect: damage|heal|shield|stun|burn|poison|slow|blind|root|haste|push|mark|drain
"use strict";
window.GT = window.GT || {};

GT.ABILITIES = [
  // Kris Duelist
  { id:"kris1", cls:"kris", name:"Wave Cut",       kind:"active",  target:"enemy", pow:6,  range:1, cd:2, effect:"damage", desc:"+6 damage; +8 more vs stunned (combo)." },
  { id:"kris2", cls:"kris", name:"Serpent Mark",   kind:"active",  target:"enemy", pow:2,  range:2, cd:3, effect:"mark",   desc:"Mark: allies deal +4 to this foe." },
  { id:"kris3", cls:"kris", name:"Duelist Reflex", kind:"passive", target:"self",  pow:15, range:0, cd:0, effect:"evade",  desc:"+15 evade vs melee." },
  // Tombak Spearman
  { id:"tom1", cls:"tombak", name:"Piercing Thrust", kind:"active",  target:"enemy", pow:5, range:2, cd:2, effect:"damage", desc:"+5 damage at spear reach." },
  { id:"tom2", cls:"tombak", name:"Rooting Pin",     kind:"active",  target:"enemy", pow:3, range:2, cd:3, effect:"root",   desc:"Damage + root 1 turn." },
  { id:"tom3", cls:"tombak", name:"Bridge Warden",   kind:"passive", target:"self",  pow:3, range:0, cd:0, effect:"def",    desc:"+3 def on bridge/temple." },
  // Panah Archer
  { id:"pan1", cls:"panah", name:"Rain of Arrows", kind:"active",  target:"aoe",   pow:5, range:3, cd:3, effect:"damage", desc:"Splash damage around target." },
  { id:"pan2", cls:"panah", name:"Blinding Shot",  kind:"active",  target:"enemy", pow:3, range:3, cd:3, effect:"blind",  desc:"Damage + blind (-30 hit)." },
  { id:"pan3", cls:"panah", name:"Marked Prey",    kind:"passive", target:"self",  pow:5, range:0, cd:0, effect:"markbonus", desc:"+5 damage vs marked foes (combo)." },
  // Gamelan Bard
  { id:"gam1", cls:"gamelan", name:"Bronze Chorus", kind:"active",  target:"ally",  pow:0, range:3, cd:3, effect:"haste", desc:"Ally gains haste (+move, +atk)." },
  { id:"gam2", cls:"gamelan", name:"Dissonant Gong",kind:"active",  target:"enemy", pow:4, range:3, cd:3, effect:"slow",  desc:"Damage + slow." },
  { id:"gam3", cls:"gamelan", name:"Tempo Keeper",  kind:"passive", target:"self",  pow:1, range:0, cd:0, effect:"gong",  desc:"Actions add +1 extra Resonance." },
  // Dukun Healer
  { id:"duk1", cls:"dukun", name:"Herb Poultice", kind:"active",  target:"ally",  pow:12, range:2, cd:2, effect:"heal",   desc:"Heal ally 12 HP." },
  { id:"duk2", cls:"dukun", name:"Spirit Shield", kind:"active",  target:"ally",  pow:10, range:2, cd:3, effect:"shield", desc:"Shield ally for 10 (combo: heal+shield)." },
  { id:"duk3", cls:"dukun", name:"Cleanse Aura",  kind:"passive", target:"self",  pow:1,  range:0, cd:0, effect:"cleanse",desc:"Adjacent allies shed poison/burn." },
  // Dalang Shadow
  { id:"dal1", cls:"dalang", name:"Shadow Puppet", kind:"active",  target:"enemy", pow:4, range:3, cd:3, effect:"blind", desc:"Blind a foe from afar." },
  { id:"dal2", cls:"dalang", name:"String Snare",  kind:"active",  target:"enemy", pow:3, range:3, cd:3, effect:"root",  desc:"Root a foe in puppet strings." },
  { id:"dal3", cls:"dalang", name:"Night Veil",    kind:"passive", target:"self",  pow:20,range:0, cd:0, effect:"evade", desc:"+20 evade in jungle." },
  // Barong Guardian
  { id:"bar1", cls:"barong", name:"Mask Roar",    kind:"active",  target:"aoe",   pow:4, range:1, cd:3, effect:"stun",   desc:"Stun adjacent foes (opens crits)." },
  { id:"bar2", cls:"barong", name:"Stone Skin",   kind:"active",  target:"self",  pow:12,range:0, cd:3, effect:"shield", desc:"Shield self for 12." },
  { id:"bar3", cls:"barong", name:"Guardian Bulk",kind:"passive", target:"self",  pow:2, range:0, cd:0, effect:"def",    desc:"+2 def always." },
  // Prau Sailor
  { id:"pra1", cls:"prau", name:"Oar Shove",     kind:"active",  target:"enemy", pow:4, range:1, cd:2, effect:"push",   desc:"Damage + push 1 tile (into ash/river edge)." },
  { id:"pra2", cls:"prau", name:"Harpoon Drag",  kind:"active",  target:"enemy", pow:4, range:3, cd:3, effect:"slow",   desc:"Damage + slow at range." },
  { id:"pra3", cls:"prau", name:"River Born",    kind:"passive", target:"self",  pow:1, range:0, cd:0, effect:"swim",   desc:"Crosses rivers at cost 2." },
  // Meriam Cannon
  { id:"mer1", cls:"meriam", name:"Fire Shell",   kind:"active",  target:"aoe",   pow:7, range:4, cd:3, effect:"burn",   desc:"Splash + burn." },
  { id:"mer2", cls:"meriam", name:"Piercing Shot",kind:"active",  target:"enemy", pow:8, range:4, cd:3, effect:"damage", desc:"+8 damage, ignores 3 def." },
  { id:"mer3", cls:"meriam", name:"Braced Wheels",kind:"passive", target:"self",  pow:10,range:0, cd:0, effect:"hit",    desc:"+10 hit if it did not move." },
  // Kuda Rider
  { id:"kud1", cls:"kuda", name:"Gallop Charge", kind:"active",  target:"enemy", pow:4, range:1, cd:2, effect:"charge", desc:"+4 damage, +1 per tile moved." },
  { id:"kud2", cls:"kuda", name:"Trample",       kind:"active",  target:"aoe",   pow:4, range:1, cd:3, effect:"slow",   desc:"Splash slow around rider." },
  { id:"kud3", cls:"kuda", name:"Swift Hooves",  kind:"passive", target:"self",  pow:1, range:0, cd:0, effect:"move",   desc:"+1 move on plain/rice." },
  // Silat Monk
  { id:"sil1", cls:"silat", name:"Palm Strike",  kind:"active",  target:"enemy", pow:4, range:1, cd:2, effect:"stun",   desc:"Damage + stun (opens crits)." },
  { id:"sil2", cls:"silat", name:"Poison Touch", kind:"active",  target:"enemy", pow:3, range:1, cd:3, effect:"poison", desc:"Damage + poison 3/turn." },
  { id:"sil3", cls:"silat", name:"Flowing Counter",kind:"passive",target:"self", pow:5, range:0, cd:0, effect:"counter",desc:"Counters melee for 5." },
  // Garuda Sky-Rider
  { id:"gar1", cls:"garuda", name:"Dive Talon",   kind:"active",  target:"enemy", pow:6, range:2, cd:2, effect:"damage", desc:"+6 damage from the sky." },
  { id:"gar2", cls:"garuda", name:"Wing Buffet",  kind:"active",  target:"aoe",   pow:3, range:1, cd:3, effect:"push",   desc:"Push adjacent foes away." },
  { id:"gar3", cls:"garuda", name:"Sky Drain",    kind:"active",  target:"enemy", pow:5, range:2, cd:3, effect:"drain",  desc:"Damage and heal self half." },
];
GT.abilitiesOf = function (clsId) {
  return GT.ABILITIES.filter(function (a) { return a.cls === clsId; });
};
GT.abilityById = function (id) { return GT.ABILITIES.find(function (a) { return a.id === id; }); };

// 8 status effects.
GT.STATUSES = [
  { id:"burn",   name:"Burn",   icon:"🔥", desc:"3 damage at turn start." },
  { id:"poison", name:"Poison", icon:"☠",  desc:"3 damage at turn start, longer." },
  { id:"stun",   name:"Stun",   icon:"✦",  desc:"Skips its turn; crits against it soar." },
  { id:"slow",   name:"Slow",   icon:"🐌", desc:"-2 move." },
  { id:"shield", name:"Shield", icon:"🛡", desc:"Absorbs damage first." },
  { id:"haste",  name:"Haste",  icon:"➤",  desc:"+2 move, +2 attack." },
  { id:"blind",  name:"Blind",  icon:"◐",  desc:"-30 hit chance." },
  { id:"root",   name:"Root",   icon:"⚓", desc:"Cannot move." },
];
GT.statusById = function (id) { return GT.STATUSES.find(function (s) { return s.id === id; }); };
