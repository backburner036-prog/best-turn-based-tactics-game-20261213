// terrain.js — 8 terrain types, each with a real mechanical effect.
"use strict";
window.GT = window.GT || {};

// cost: move points to enter (99 = blocked). evade: -hit% for attackers.
// def: damage soaked. rangeBonus/hitBonus: for a unit standing here.
GT.TERRAIN = {
  plain:  { id:"plain",  ch:".", name:"Plain",        cost:1,  evade:0,  def:0, rangeBonus:0, hitBonus:0,  color:"#3d5a34", edge:"#2c4426" },
  jungle: { id:"jungle", ch:"J", name:"Jungle",       cost:2,  evade:20, def:1, rangeBonus:0, hitBonus:0,  color:"#1f4d2a", edge:"#14351c" },
  hill:   { id:"hill",   ch:"H", name:"Hill",         cost:2,  evade:0,  def:1, rangeBonus:1, hitBonus:10, color:"#7a6a42", edge:"#5c502f" },
  rice:   { id:"rice",   ch:"R", name:"Rice Terrace", cost:2,  evade:10, def:0, rangeBonus:0, hitBonus:0,  color:"#5d8f3e", edge:"#40662a" },
  river:  { id:"river",  ch:"~", name:"River",        cost:99, evade:0,  def:0, rangeBonus:0, hitBonus:0,  color:"#24507e", edge:"#173a5e" },
  bridge: { id:"bridge", ch:"=", name:"Bridge",       cost:1,  evade:0,  def:0, rangeBonus:0, hitBonus:0,  color:"#8a6a45", edge:"#654c2f" },
  ash:    { id:"ash",    ch:"A", name:"Volcanic Ash", cost:1,  evade:0,  def:0, rangeBonus:0, hitBonus:0,  color:"#5a5450", edge:"#403b38", burn:3 },
  temple: { id:"temple", ch:"T", name:"Temple Stone", cost:1,  evade:0,  def:3, rangeBonus:0, hitBonus:5,  color:"#9a8f7a", edge:"#71674f" },
};
GT.TERRAIN_BY_CHAR = {};
Object.keys(GT.TERRAIN).forEach(function (k) { GT.TERRAIN_BY_CHAR[GT.TERRAIN[k].ch] = GT.TERRAIN[k]; });
GT.terrainAt = function (map, x, y) {
  if (y < 0 || y >= map.grid.length || x < 0 || x >= map.grid[0].length) return null;
  return GT.TERRAIN_BY_CHAR[map.grid[y][x]] || GT.TERRAIN.plain;
};
