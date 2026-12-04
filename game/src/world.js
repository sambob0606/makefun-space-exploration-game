// world.js — generates the Driftward Reach: planets, depots, derelicts,
// anomalies and asteroid belts worth flying to, each with a finding to log.

export const WORLD_WIDTH = 6400;
export const WORLD_HEIGHT = 4200;

export function makeRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLANET_BLUEPRINTS = [
  { name: "Threnos", hue: 205, radius: 92, ring: false, data: 14, alloy: 3, finding: "glass oceans under a two-moon sky" },
  { name: "Vaylune", hue: 150, radius: 76, ring: true, data: 16, alloy: 2, finding: "spore forests breathing in slow green tides" },
  { name: "Cinderveil", hue: 18, radius: 68, ring: false, data: 12, alloy: 6, finding: "ash plains still warm from a young volcano" },
  { name: "Mirelune", hue: 265, radius: 84, ring: true, data: 18, alloy: 2, finding: "violet lakes that mirror no known star" },
  { name: "Ostara Reach", hue: 42, radius: 64, ring: false, data: 11, alloy: 5, finding: "amber dunes carved by a wind that never rests" },
  { name: "Korrath", hue: 350, radius: 98, ring: false, data: 15, alloy: 4, finding: "iron cliffs humming with buried magnets" },
  { name: "Sable Verge", hue: 190, radius: 58, ring: true, data: 13, alloy: 3, finding: "a night side lit by phosphor rivers" },
  { name: "Nolwen", hue: 95, radius: 72, ring: false, data: 17, alloy: 2, finding: "moss seas and slow, patient rain" },
  { name: "Rookmere", hue: 225, radius: 80, ring: false, data: 14, alloy: 4, finding: "crater lakes in perfect concentric rings" },
  { name: "Glimmerfall", hue: 310, radius: 62, ring: true, data: 19, alloy: 2, finding: "crystal falls that chime in the thin air" },
];

const SPECIAL_SITES = [
  { type: "depot", name: "Kestrel Depot", radius: 54, data: 0, alloy: 0, finding: "fuel tender still answering on the old channel" },
  { type: "depot", name: "Pale Harbor Depot", radius: 54, data: 0, alloy: 0, finding: "a quiet dock with full tanks and no crew" },
  { type: "derelict", name: "Derelict Meridian", radius: 66, data: 8, alloy: 14, finding: "a survey ship that finished its route long ago" },
  { type: "derelict", name: "Hollow Choir Wreck", radius: 60, data: 9, alloy: 11, finding: "a choir ship, its bells still tuned" },
  { type: "anomaly", name: "Tessell Anomaly", radius: 70, data: 30, alloy: 0, finding: "space folded into a slow, bright knot" },
  { type: "anomaly", name: "Aurora Maw", radius: 76, data: 34, alloy: 0, finding: "a curtain of light that whispers in static" },
  { type: "asteroid", name: "Gilt Asteroid Belt", radius: 110, data: 4, alloy: 22, finding: "gold-veined rocks drifting in a slow river" },
  { type: "asteroid", name: "Ashen Shoals", radius: 100, data: 3, alloy: 18, finding: "dark stones rich with burnable ice" },
];

function placeSite(rng, blueprint, type, placed) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const x = 320 + rng() * (WORLD_WIDTH - 640);
    const y = 320 + rng() * (WORLD_HEIGHT - 640);
    const farEnough = placed.every((other) => {
      const dx = other.x - x;
      const dy = other.y - y;
      return dx * dx + dy * dy > 620 * 620;
    });
    if (farEnough) {
      return { ...blueprint, type, x, y, discovered: false, surveyed: false, seed: Math.floor(rng() * 100000) };
    }
  }
  return { ...blueprint, type, x: 600 + rng() * 800, y: 600 + rng() * 800, discovered: false, surveyed: false, seed: 7 };
}

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const sites = [];
  for (const planet of PLANET_BLUEPRINTS) {
    sites.push(placeSite(rng, planet, "planet", sites));
  }
  for (const special of SPECIAL_SITES) {
    sites.push(placeSite(rng, special, special.type, sites));
  }
  const nebulae = [];
  for (let i = 0; i < 9; i += 1) {
    nebulae.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      radius: 420 + rng() * 620,
      hue: [210, 265, 175, 320, 200][Math.floor(rng() * 5)],
      alpha: 0.10 + rng() * 0.10,
    });
  }
  return { sites, nebulae, width: WORLD_WIDTH, height: WORLD_HEIGHT };
}

export function siteRewardLabel(site) {
  if (site.type === "depot") return "Refuel: trade ALLOY for FUEL";
  if (site.type === "asteroid") return "Mine ALLOY (hold E)";
  if (site.type === "anomaly") return `Survey: +${site.data} DATA, hull risk`;
  if (site.type === "derelict") return `Salvage: +${site.data} DATA, +${site.alloy} ALLOY`;
  return `Survey: +${site.data} DATA, +${site.alloy} ALLOY`;
}
