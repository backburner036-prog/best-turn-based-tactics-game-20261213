// classes.js — the 12 unit classes of Gong Tempo (stats, silhouettes, colors).
"use strict";
window.GT = window.GT || {};

// shape: silhouette drawn on canvas; icon: weapon glyph; spd: turn-order speed.
GT.CLASSES = [
  { id:"kris",    name:"Kris Duelist",    icon:"⚔", shape:"diamond", color:"#e8b13c", hp:26, atk:11, def:3, move:5, range:1, spd:9,
    desc:"Wavy-blade duelist. Crits stunned foes." },
  { id:"tombak",  name:"Tombak Spearman", icon:"♆", shape:"triangle",color:"#4fae62", hp:32, atk:9,  def:5, move:4, range:2, spd:6,
    desc:"Long spear. Holds bridges and chokepoints." },
  { id:"panah",   name:"Panah Archer",    icon:"➶", shape:"circle",  color:"#57b7e6", hp:22, atk:10, def:2, move:4, range:3, spd:7,
    desc:"Bow hunter. Bonus vs marked targets." },
  { id:"gamelan", name:"Gamelan Bard",    icon:"♪", shape:"hex",     color:"#c97fe0", hp:24, atk:7,  def:3, move:4, range:2, spd:8,
    desc:"Bronze-key musician. Feeds the Gong." },
  { id:"dukun",   name:"Dukun Healer",    icon:"✚", shape:"circle",  color:"#7fe0a8", hp:24, atk:6,  def:3, move:4, range:2, spd:6,
    desc:"Herb healer. Cleanses and shields allies." },
  { id:"dalang",  name:"Dalang Shadow",   icon:"☾", shape:"diamond", color:"#8d7fe0", hp:23, atk:10, def:2, move:6, range:1, spd:10,
    desc:"Wayang puppeteer. Blinds and roots." },
  { id:"barong",  name:"Barong Guardian", icon:"♛", shape:"square",  color:"#e05a4e", hp:40, atk:9,  def:7, move:3, range:1, spd:4,
    desc:"Masked guardian. A walking fortress." },
  { id:"prau",    name:"Prau Sailor",     icon:"⚓", shape:"triangle",color:"#3ec6c6", hp:28, atk:9,  def:4, move:5, range:1, spd:7,
    desc:"Outrigger sailor. Pushes foes into danger." },
  { id:"meriam",  name:"Meriam Cannon",   icon:"✸", shape:"square",  color:"#e07b39", hp:24, atk:13, def:2, move:3, range:4, spd:3,
    desc:"Bronze cannon. Splash fire, slow feet." },
  { id:"kuda",    name:"Kuda Rider",      icon:"♞", shape:"hex",     color:"#d6c24a", hp:30, atk:10, def:4, move:7, range:1, spd:9,
    desc:"Horse rider. Charge damage by distance." },
  { id:"silat",   name:"Silat Monk",      icon:"☯", shape:"circle",  color:"#e6e2d4", hp:28, atk:10, def:4, move:6, range:1, spd:10,
    desc:"Martial monk. Counters and stuns." },
  { id:"garuda",  name:"Garuda Sky-Rider",icon:"🪶", shape:"star",    color:"#f0d060", hp:25, atk:11, def:3, move:7, range:2, spd:11,
    desc:"Winged rider. Flies over rivers." },
];
GT.classById = function (id) { return GT.CLASSES.find(function (c) { return c.id === id; }); };
GT.FLYING = { garuda: true };
