// ship.js — the survey ship: thrust, drift, fuel burn and hull wear.
// Drift is deliberate: the ship keeps its velocity, so every burn is a
// route decision the player can see in the trail behind the hull.

export const SHIP_START = { x: 900, y: 2100 };

export function createShip() {
  return {
    x: SHIP_START.x,
    y: SHIP_START.y,
    vx: 0,
    vy: 0,
    angle: 0,
    thrusting: false,
    boosting: false,
    fuel: 100,
    hull: 100,
    data: 0,
    alloy: 12,
    trail: [],
  };
}

const THRUST_ACCEL = 300;
const BOOST_MULTIPLIER = 2.3;
const DRAG_PER_SECOND = 0.16;
const FUEL_BURN_PER_SECOND = 2.6;

export function updateShip(ship, input, world, dt) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.pointerThrust && input.pointerWorld) {
    const dx = input.pointerWorld.x - ship.x;
    const dy = input.pointerWorld.y - ship.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 24) {
      ax += dx / distance;
      ay += dy / distance;
    }
  }
  const length = Math.hypot(ax, ay);
  ship.thrusting = length > 0.01 && ship.fuel > 0;
  ship.boosting = ship.thrusting && input.boost;
  if (ship.thrusting) {
    const scale = (THRUST_ACCEL * (ship.boosting ? BOOST_MULTIPLIER : 1)) / length;
    ship.vx += ax * scale * dt;
    ship.vy += ay * scale * dt;
    ship.angle = Math.atan2(ay, ax);
    ship.fuel = Math.max(0, ship.fuel - FUEL_BURN_PER_SECOND * (ship.boosting ? 2.8 : 1) * dt);
  }
  const drag = Math.exp(-DRAG_PER_SECOND * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(world.width - 40, ship.x));
  ship.y = Math.max(40, Math.min(world.height - 40, ship.y));
  if (Math.hypot(ship.vx, ship.vy) > 12) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
  if (ship.trail.length > 90) ship.trail.shift();
  for (const point of ship.trail) point.life -= dt * 0.55;
  ship.trail = ship.trail.filter((point) => point.life > 0);
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

export function nearestSite(ship, sites, onlyUnsurveyed) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of sites) {
    if (onlyUnsurveyed && site.surveyed) continue;
    const distance = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = site;
    }
  }
  return { site: best, distance: bestDistance };
}

export function siteInReach(ship, site) {
  if (!site) return false;
  return Math.hypot(site.x - ship.x, site.y - ship.y) < site.radius + 110;
}
