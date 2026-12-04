// render.js — draws the Reach: nebulae, parallax stars, planets and
// stations, the ship with its thrust flame and drift trail, scan pulses,
// discovery bursts and the survey progress ring.

import { makeRng } from "./world.js";

export function buildStarLayers(seed, width, height) {
  const rng = makeRng(seed + 991);
  const layers = [];
  for (const [count, parallax, maxSize] of [[260, 0.25, 1.6], [180, 0.5, 2.4], [90, 0.8, 3.2]]) {
    const stars = [];
    for (let i = 0; i < count; i += 1) {
      stars.push({ x: rng() * width, y: rng() * height, size: 0.6 + rng() * maxSize, twinkle: rng() * 6.28 });
    }
    layers.push({ stars, parallax });
  }
  return layers;
}

function drawNebulae(ctx, world, camera) {
  for (const nebula of world.nebulae) {
    const x = nebula.x - camera.x;
    const y = nebula.y - camera.y;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, nebula.radius);
    gradient.addColorStop(0, `hsla(${nebula.hue}, 80%, 55%, ${nebula.alpha})`);
    gradient.addColorStop(1, "hsla(0, 0%, 0%, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, nebula.radius, 0, 6.2832);
    ctx.fill();
  }
}

function drawStars(ctx, layers, camera, viewWidth, viewHeight, time) {
  for (const layer of layers) {
    ctx.fillStyle = "#cfeaff";
    for (const star of layer.stars) {
      let x = (star.x - camera.x * layer.parallax) % viewWidth;
      let y = (star.y - camera.y * layer.parallax) % viewHeight;
      if (x < 0) x += viewWidth;
      if (y < 0) y += viewHeight;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(time * 1.7 + star.twinkle);
      ctx.fillRect(x, y, star.size, star.size);
    }
  }
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, site, x, y, time) {
  const r = site.radius;
  ctx.save();
  ctx.shadowColor = `hsla(${site.hue}, 90%, 65%, 0.8)`;
  ctx.shadowBlur = 26;
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  body.addColorStop(0, `hsl(${site.hue}, 75%, 72%)`);
  body.addColorStop(0.55, `hsl(${site.hue}, 65%, 46%)`);
  body.addColorStop(1, `hsl(${site.hue}, 70%, 22%)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  ctx.clip();
  ctx.fillStyle = `hsla(${(site.hue + 40) % 360}, 60%, 30%, 0.35)`;
  for (let band = -2; band <= 2; band += 1) {
    ctx.beginPath();
    ctx.ellipse(x, y + band * r * 0.32, r, r * 0.13, 0, 0, 6.2832);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(x + r * 0.45, y, r * 0.72, r, 0, 0, 6.2832);
  ctx.fill();
  ctx.restore();
  if (site.ring) {
    ctx.strokeStyle = `hsla(${site.hue}, 85%, 80%, 0.75)`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.55, r * 0.42, -0.25, 0, 6.2832);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.8, r * 0.5, -0.25, 0, 6.2832);
    ctx.stroke();
  }
}

function drawStation(ctx, site, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.2 + site.seed) * 0.08);
  ctx.fillStyle = "#9fb6c9";
  ctx.fillRect(-34, -10, 68, 20);
  ctx.fillStyle = "#5f7d94";
  ctx.fillRect(-10, -26, 20, 52);
  ctx.fillStyle = "#ffd76a";
  ctx.fillRect(-52, -4, 14, 8);
  ctx.fillRect(38, -4, 14, 8);
  ctx.fillStyle = "#8fe3ff";
  for (let i = -2; i <= 2; i += 1) ctx.fillRect(i * 12 - 3, -3, 6, 6);
  ctx.restore();
}

function drawDerelict(ctx, site, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.6 + Math.sin(time * 0.1 + site.seed) * 0.05);
  ctx.fillStyle = "#7d7468";
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.lineTo(30, -14);
  ctx.lineTo(48, 0);
  ctx.lineTo(28, 16);
  ctx.lineTo(-30, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#574f45";
  ctx.fillRect(-8, -22, 12, 14);
  ctx.fillStyle = "#ffb347";
  ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 3 + site.seed);
  ctx.fillRect(34, -2, 5, 5);
  ctx.restore();
}

function drawAnomaly(ctx, site, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  for (let ring = 0; ring < 3; ring += 1) {
    ctx.strokeStyle = `hsla(${280 + ring * 24}, 90%, 72%, ${0.75 - ring * 0.18})`;
    ctx.lineWidth = 4 - ring;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * (0.45 + ring * 0.22), time * (0.7 + ring * 0.3), time * (0.7 + ring * 0.3) + 4.2);
    ctx.stroke();
  }
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, site.radius * 0.4);
  core.addColorStop(0, "rgba(255, 240, 255, 0.95)");
  core.addColorStop(1, "rgba(160, 90, 255, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 0.4, 0, 6.2832);
  ctx.fill();
  ctx.restore();
}

function drawAsteroids(ctx, site, x, y, time) {
  const rng = makeRng(site.seed);
  ctx.fillStyle = "#8a7f72";
  for (let i = 0; i < 14; i += 1) {
    const ax = x + (rng() - 0.5) * site.radius * 2;
    const ay = y + (rng() - 0.5) * site.radius * 1.4;
    const size = 7 + rng() * 15;
    ctx.beginPath();
    ctx.moveTo(ax - size, ay);
    ctx.lineTo(ax, ay - size * 0.7);
    ctx.lineTo(ax + size, ay - size * 0.2);
    ctx.lineTo(ax + size * 0.5, ay + size * 0.7);
    ctx.lineTo(ax - size * 0.6, ay + size * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "rgba(255, 215, 106, 0.8)";
  ctx.fillRect(x - 3, y - 3, 6, 6);
}

function drawSite(ctx, site, camera, time) {
  const x = site.x - camera.x;
  const y = site.y - camera.y;
  if (x < -260 || y < -260 || x > camera.viewWidth + 260 || y > camera.viewHeight + 260) return;
  if (!site.discovered) {
    ctx.strokeStyle = "rgba(143, 227, 255, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 16 + 3 * Math.sin(time * 2 + site.seed), 0, 6.2832);
    ctx.stroke();
    ctx.fillStyle = "rgba(200, 235, 255, 0.75)";
    ctx.font = "bold 16px Trebuchet MS, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("?", x, y + 6);
    return;
  }
  if (site.type === "planet") drawPlanet(ctx, site, x, y, time);
  else if (site.type === "depot") drawStation(ctx, site, x, y, time);
  else if (site.type === "derelict") drawDerelict(ctx, site, x, y, time);
  else if (site.type === "anomaly") drawAnomaly(ctx, site, x, y, time);
  else drawAsteroids(ctx, site, x, y, time);
  ctx.font = "bold 15px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = site.surveyed ? "#8ff2c0" : "#ffffff";
  ctx.shadowColor = "rgba(0,0,0,0.8)";
  ctx.shadowBlur = 4;
  ctx.fillText(site.surveyed ? `${site.name} ✓` : site.name, x, y - site.radius - 14);
  ctx.shadowBlur = 0;
}

function drawShip(ctx, ship, camera, time) {
  for (const point of ship.trail) {
    ctx.globalAlpha = Math.max(0, point.life) * 0.35;
    ctx.fillStyle = "#6fd3ff";
    ctx.beginPath();
    ctx.arc(point.x - camera.x, point.y - camera.y, 5 * point.life + 1, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(ship.x - camera.x, ship.y - camera.y);
  ctx.rotate(ship.angle);
  ctx.scale(1.35, 1.35);
  if (ship.thrusting) {
    const flame = 22 + Math.sin(time * 34) * 6 + (ship.boosting ? 14 : 0);
    const gradient = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    gradient.addColorStop(0, "#fff3b0");
    gradient.addColorStop(0.5, "#ffb347");
    gradient.addColorStop(1, "rgba(255, 90, 40, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - flame, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#e8f4ff";
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-6, -11);
  ctx.lineTo(-16, -20);
  ctx.lineTo(-11, 0);
  ctx.lineTo(-16, 20);
  ctx.lineTo(-6, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#2b7fb8";
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-2, -5);
  ctx.lineTo(-2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffd76a";
  ctx.fillRect(-14, -3, 5, 6);
  ctx.restore();
}

export function renderScene(ctx, state) {
  const { world, ship, camera, starLayers, scan, particles, survey, time } = state;
  ctx.fillStyle = "#05070f";
  ctx.fillRect(0, 0, camera.viewWidth, camera.viewHeight);
  drawNebulae(ctx, world, camera);
  drawStars(ctx, starLayers, camera, camera.viewWidth, camera.viewHeight, time);
  for (const site of world.sites) drawSite(ctx, site, camera, time);
  if (state.waypoint) {
    const x = state.waypoint.x - camera.x;
    const y = state.waypoint.y - camera.y;
    ctx.strokeStyle = "#ffd76a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + 12, y);
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x, y + 12);
    ctx.stroke();
  }
  if (scan.active) {
    ctx.strokeStyle = `rgba(143, 227, 255, ${Math.max(0, 0.85 - scan.radius / 1100)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x - camera.x, ship.y - camera.y, scan.radius, 0, 6.2832);
    ctx.stroke();
  }
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x - camera.x, particle.y - camera.y, particle.size, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, ship, camera, time);
  if (survey.active && survey.site) {
    const x = survey.site.x - camera.x;
    const y = survey.site.y - camera.y;
    ctx.strokeStyle = "#ffd76a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, survey.site.radius + 26, -1.5708, -1.5708 + 6.2832 * survey.progress);
    ctx.stroke();
  }
}
