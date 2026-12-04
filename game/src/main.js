// main.js — Driftward: The Long Survey. Boots the game, runs the loop,
// and owns the survey rules: scan to reveal, survey for DATA, mine alloy,
// trade alloy for fuel at depots, and finish before the sol runs out.

import { generateWorld } from "./world.js";
import { createShip, updateShip, shipSpeed, nearestSite, siteInReach } from "./ship.js";
import { createInput, consumePresses } from "./input.js";
import { buildStarLayers, renderScene } from "./render.js";
import { grabHud, updateHud, addLogEntry, computeScore } from "./hud.js";
import { ensureAudio, playScanPing, playDiscoveryChime, playSurveyTick, playRefuelClunk, playAlarm, playEndJingle } from "./audio.js";

const DATA_GOAL = 120;
const SOL_SECONDS = 300;
const SCAN_RADIUS = 950;
const SCAN_COOLDOWN = 6;
const SURVEY_SECONDS = 2.6;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const hud = grabHud();
const overlay = document.getElementById("overlay");
const overlayButton = document.getElementById("overlay-button");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const overlayStats = document.getElementById("overlay-stats");

const params = new URLSearchParams(window.location.search);
const shotMode = params.get("shot");
const seed = Number(params.get("seed") || 7);

const world = generateWorld(seed);
const ship = createShip();
const starLayers = buildStarLayers(seed, world.width, world.height);

const state = {
  phase: "title",
  time: 0,
  solLeft: SOL_SECONDS,
  scan: { active: false, radius: 0, cooldown: 0 },
  survey: { active: false, site: null, progress: 0 },
  particles: [],
  waypoint: null,
  alarmCooldown: 0,
  mineTimer: 0,
  surveyedCount: 0,
};

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function cameraForShip() {
  const viewWidth = canvas.width;
  const viewHeight = canvas.height;
  const x = Math.max(0, Math.min(world.width - viewWidth, ship.x - viewWidth / 2));
  const y = Math.max(0, Math.min(world.height - viewHeight, ship.y - viewHeight / 2));
  return { x, y, viewWidth, viewHeight };
}

function screenToWorld(clientX, clientY) {
  const camera = cameraForShip();
  return { x: clientX + camera.x, y: clientY + camera.y };
}

const input = createInput(canvas, screenToWorld);

function burstParticles(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * 6.2832;
    const speed = 40 + Math.random() * 170;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.7 + Math.random() * 0.7,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

function discoverSite(site, how) {
  if (site.discovered) return;
  site.discovered = true;
  addLogEntry(hud, site.name, `${how}: ${site.finding}`);
  burstParticles(site.x, site.y, "#8fe3ff", 16);
}

function startScan() {
  if (state.scan.cooldown > 0 || state.phase !== "playing") return;
  state.scan.active = true;
  state.scan.radius = 10;
  state.scan.cooldown = SCAN_COOLDOWN;
  ship.fuel = Math.max(0, ship.fuel - 1.5);
  playScanPing();
}

function finishSurvey(site) {
  site.surveyed = true;
  state.surveyedCount += 1;
  ship.data += site.data;
  ship.alloy += site.alloy;
  if (site.type === "anomaly") {
    ship.hull = Math.max(1, ship.hull - 9);
    addLogEntry(hud, site.name, `surveyed through the static: +${site.data} DATA, hull singed`);
  } else if (site.type === "derelict") {
    ship.hull = Math.min(100, ship.hull + 6);
    addLogEntry(hud, site.name, `salvaged: +${site.data} DATA, +${site.alloy} ALLOY, hull patched`);
  } else {
    addLogEntry(hud, site.name, `surveyed: +${site.data} DATA, +${site.alloy} ALLOY — ${site.finding}`);
  }
  burstParticles(site.x, site.y, "#ffd76a", 30);
  playDiscoveryChime();
}

function refuelAtDepot(site) {
  if (ship.alloy <= 0) {
    addLogEntry(hud, site.name, "no ALLOY to trade — mine an asteroid belt first");
    return;
  }
  const traded = Math.min(ship.alloy, Math.ceil((100 - ship.fuel) / 6));
  if (traded <= 0) {
    addLogEntry(hud, site.name, "tanks already full");
    return;
  }
  ship.alloy -= traded;
  ship.fuel = Math.min(100, ship.fuel + traded * 6);
  addLogEntry(hud, site.name, `traded ${traded} ALLOY for fuel — tanks at ${Math.round(ship.fuel)}`);
  playRefuelClunk();
}

function endSurvey(won, reason) {
  state.phase = "ended";
  overlayTitle.textContent = won ? "SURVEY COMPLETE" : "SURVEY LOST";
  overlayText.textContent = reason;
  const score = computeScore(ship, state.surveyedCount, state.solLeft);
  overlayStats.textContent = `DATA ${ship.data} · ALLOY ${ship.alloy} · Sites ${state.surveyedCount}/14\nFinal score: ${score}`;
  overlayButton.textContent = "Survey Again";
  overlay.classList.remove("hidden");
  playEndJingle(won);
}

function startSurvey() {
  ensureAudio();
  overlay.classList.add("hidden");
  state.phase = "playing";
  addLogEntry(hud, "Driftward", "survey begun — scan with SPACE, survey with E");
}

overlayButton.addEventListener("click", () => {
  if (state.phase === "ended") window.location.reload();
  else startSurvey();
});

function updateGame(dt) {
  state.time += dt;
  if (state.phase !== "playing") return;
  state.solLeft -= dt;
  const presses = consumePresses(input);
  if (presses.scan) startScan();
  state.waypoint = input.waypoint;
  updateShip(ship, input, world, dt);
  if (state.scan.cooldown > 0) state.scan.cooldown -= dt;
  if (state.scan.active) {
    state.scan.radius += 620 * dt;
    for (const site of world.sites) {
      if (!site.discovered && Math.hypot(site.x - ship.x, site.y - ship.y) < state.scan.radius) {
        discoverSite(site, "scan contact");
      }
    }
    if (state.scan.radius > SCAN_RADIUS) state.scan.active = false;
  }
  for (const site of world.sites) {
    if (!site.discovered && Math.hypot(site.x - ship.x, site.y - ship.y) < 430) {
      discoverSite(site, "close approach");
    }
  }
  const nearest = nearestSite(ship, world.sites, false);
  const reachSite = siteInReach(ship, nearest.site) ? nearest.site : null;
  if (reachSite && reachSite.type === "depot" && presses.interact) refuelAtDepot(reachSite);
  if (reachSite && reachSite.type === "asteroid" && !reachSite.surveyed) {
    if (input.interactHeld) {
      state.mineTimer += dt;
      if (state.mineTimer > 0.7) {
        state.mineTimer = 0;
        ship.alloy += 2;
        burstParticles(ship.x, ship.y, "#ffb347", 5);
        playSurveyTick(0.4);
        if (ship.alloy % 10 === 0) addLogEntry(hud, reachSite.name, `mining: ALLOY now ${ship.alloy}`);
      }
    }
  }
  if (reachSite && reachSite.type !== "depot" && reachSite.type !== "asteroid" && !reachSite.surveyed) {
    if (presses.interact && !state.survey.active) {
      state.survey.active = true;
      state.survey.site = reachSite;
      state.survey.progress = 0;
    }
  }
  if (state.survey.active) {
    if (!siteInReach(ship, state.survey.site)) {
      state.survey.active = false;
      addLogEntry(hud, state.survey.site.name, "survey broken off — stay in range");
    } else {
      state.survey.progress += dt / SURVEY_SECONDS;
      playSurveyTick(state.survey.progress);
      if (state.survey.progress >= 1) {
        finishSurvey(state.survey.site);
        state.survey.active = false;
      }
    }
  }
  if (ship.fuel < 20 && state.alarmCooldown <= 0) {
    playAlarm();
    state.alarmCooldown = 4;
    addLogEntry(hud, "Fuel warning", "find a depot or mine alloy to trade");
  }
  if (state.alarmCooldown > 0) state.alarmCooldown -= dt;
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  if (ship.data >= DATA_GOAL) {
    endSurvey(true, "120 DATA secured. The Reach is charted, the log is full, and Driftward turns for home with the sol to spare.");
  } else if (state.solLeft <= 0) {
    endSurvey(false, "The sol ran out with the survey unfinished. The Reach keeps its secrets a little longer.");
  } else if (ship.hull <= 0) {
    endSurvey(false, "Hull failure. The last survey ship drifts silent among the stars it charted.");
  } else if (ship.fuel <= 0 && shipSpeed(ship) < 6) {
    endSurvey(false, "Stranded: tanks dry and no depot in reach. Every burn was a route — this one ended early.");
  }
}

function promptForState() {
  if (state.phase !== "playing") return "";
  const nearest = nearestSite(ship, world.sites, false);
  if (!siteInReach(ship, nearest.site)) return "";
  const site = nearest.site;
  if (site.type === "depot") return `Press E at ${site.name}: trade ALLOY for FUEL`;
  if (site.type === "asteroid") return `Hold E at ${site.name}: mine ALLOY`;
  if (site.surveyed) return `${site.name} surveyed ✓`;
  if (state.survey.active) return `Surveying ${site.name}… stay in range`;
  return `Press E to survey ${site.name}`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  updateGame(dt);
  const camera = cameraForShip();
  renderScene(ctx, { world, ship, camera, starLayers, scan: state.scan, particles: state.particles, survey: state.survey, time: state.time, waypoint: state.waypoint });
  updateHud(hud, {
    ship,
    solLeft: state.solLeft,
    surveyedCount: state.surveyedCount,
    nearest: nearestSite(ship, world.sites, true),
    promptText: promptForState(),
    world,
    waypoint: state.waypoint,
  });
  requestAnimationFrame(frame);
}

function setupShot(mode) {
  overlay.classList.add("hidden");
  state.phase = "playing";
  const planets = world.sites.filter((site) => site.type === "planet");
  const hero = planets.reduce((best, site) => {
    const score = Math.abs(site.x - world.width / 2) + Math.abs(site.y - world.height / 2);
    return score < best.score ? { site, score } : best;
  }, { site: planets[0], score: Infinity }).site;
  for (const site of world.sites.slice(0, 9)) site.discovered = true;
  hero.discovered = true;
  ship.x = hero.x - 150;
  ship.y = hero.y + 55;
  ship.vx = 120;
  ship.vy = -40;
  ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.thrusting = true;
  ship.fuel = 68;
  ship.hull = 86;
  ship.data = 47;
  ship.alloy = 19;
  state.solLeft = 214;
  state.surveyedCount = 3;
  state.time = 12;
  for (let i = 0; i < 40; i += 1) {
    ship.trail.push({ x: ship.x - i * 7, y: ship.y + i * 2.4, life: 1 - i / 45 });
  }
  addLogEntry(hud, "Vaylune", "surveyed: +16 DATA, +2 ALLOY — spore forests breathing in slow green tides");
  addLogEntry(hud, "Kestrel Depot", "traded 5 ALLOY for fuel — tanks at 68");
  addLogEntry(hud, "Derelict Meridian", "salvaged: +8 DATA, +14 ALLOY, hull patched");
  addLogEntry(hud, hero.name, `scan contact: ${hero.finding}`);
  if (mode === "scan") {
    state.scan.active = true;
    state.scan.radius = 520;
    state.survey.active = true;
    state.survey.site = hero;
    state.survey.progress = 0.62;
  }
  if (mode === "map") {
    let pair = null;
    let pairDistance = Infinity;
    for (let i = 0; i < world.sites.length; i += 1) {
      for (let j = i + 1; j < world.sites.length; j += 1) {
        const d = Math.hypot(world.sites[i].x - world.sites[j].x, world.sites[i].y - world.sites[j].y);
        if (d < pairDistance) {
          pairDistance = d;
          pair = [world.sites[i], world.sites[j]];
        }
      }
    }
    ship.x = (pair[0].x + pair[1].x) / 2;
    ship.y = (pair[0].y + pair[1].y) / 2 + 120;
    ship.vx = 90;
    ship.vy = 30;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    state.waypoint = { x: pair[1].x, y: pair[1].y };
    for (const site of world.sites) site.discovered = true;
    world.sites[1].surveyed = true;
    world.sites[4].surveyed = true;
    world.sites[6].surveyed = true;
  }
  if (mode === "end") {
    ship.data = 128;
    state.surveyedCount = 9;
    state.phase = "ended";
    overlayTitle.textContent = "SURVEY COMPLETE";
    overlayText.textContent = "120 DATA secured. The Reach is charted, the log is full, and Driftward turns for home with the sol to spare.";
    overlayStats.textContent = `DATA ${ship.data} · ALLOY ${ship.alloy} · Sites 9/14\nFinal score: ${computeScore(ship, 9, state.solLeft)}`;
    overlayButton.textContent = "Survey Again";
    overlay.classList.remove("hidden");
  }
  const camera = cameraForShip();
  renderScene(ctx, { world, ship, camera, starLayers, scan: state.scan, particles: state.particles, survey: state.survey, time: state.time, waypoint: state.waypoint });
  updateHud(hud, {
    ship,
    solLeft: state.solLeft,
    surveyedCount: state.surveyedCount,
    nearest: nearestSite(ship, world.sites, true),
    promptText: mode === "scan" ? `Surveying ${hero.name}… stay in range` : mode === "cover" ? `Press E to survey ${hero.name}` : "",
    world,
    waypoint: state.waypoint,
  });
}

if (shotMode) {
  setupShot(shotMode);
} else {
  addLogEntry(hud, "Driftward", "systems green — the Reach is uncharted");
  requestAnimationFrame(frame);
}
