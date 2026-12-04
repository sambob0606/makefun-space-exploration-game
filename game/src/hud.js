// hud.js — the ship's instruments: resource figures, the discovery log,
// the nearest-site card, the prompt line and the sector minimap.

import { siteRewardLabel } from "./world.js";

export function grabHud() {
  return {
    fuelBar: document.getElementById("bar-fuel"),
    hullBar: document.getElementById("bar-hull"),
    fuelNum: document.getElementById("num-fuel"),
    hullNum: document.getElementById("num-hull"),
    dataNum: document.getElementById("num-data"),
    alloyNum: document.getElementById("num-alloy"),
    solNum: document.getElementById("num-sol"),
    scoreNum: document.getElementById("num-score"),
    surveyedNum: document.getElementById("num-surveyed"),
    logList: document.getElementById("log-list"),
    targetName: document.getElementById("target-name"),
    targetDetail: document.getElementById("target-detail"),
    prompt: document.getElementById("hud-prompt"),
    minimap: document.getElementById("minimap"),
    status: document.getElementById("status"),
  };
}

export function computeScore(ship, surveyedCount, solLeft) {
  return ship.data * 10 + ship.alloy * 5 + surveyedCount * 100 + Math.max(0, Math.floor(solLeft));
}

export function addLogEntry(hud, title, detail) {
  const item = document.createElement("li");
  const strong = document.createElement("strong");
  strong.textContent = title;
  item.appendChild(strong);
  item.appendChild(document.createTextNode(` — ${detail}`));
  hud.logList.prepend(item);
  while (hud.logList.children.length > 7) hud.logList.removeChild(hud.logList.lastChild);
  hud.status.textContent = `${title}: ${detail}`;
}

export function updateHud(hud, state) {
  const { ship, solLeft, surveyedCount, nearest, promptText } = state;
  hud.fuelBar.style.width = `${ship.fuel}%`;
  hud.hullBar.style.width = `${ship.hull}%`;
  hud.fuelBar.classList.toggle("low", ship.fuel < 25);
  hud.hullBar.classList.toggle("low", ship.hull < 30);
  hud.fuelNum.textContent = String(Math.round(ship.fuel));
  hud.hullNum.textContent = String(Math.round(ship.hull));
  hud.dataNum.textContent = String(ship.data);
  hud.alloyNum.textContent = String(ship.alloy);
  hud.solNum.textContent = String(Math.max(0, Math.ceil(solLeft)));
  hud.scoreNum.textContent = String(computeScore(ship, surveyedCount, solLeft));
  hud.surveyedNum.textContent = `${surveyedCount} / 14`;
  if (nearest.site && nearest.site.discovered) {
    hud.targetName.textContent = nearest.site.name;
    hud.targetDetail.textContent = `${Math.round(nearest.distance)} km · ${siteRewardLabel(nearest.site)}`;
  } else if (nearest.site) {
    hud.targetName.textContent = "Uncharted signal";
    hud.targetDetail.textContent = `${Math.round(nearest.distance)} km · scan with SPACE to identify`;
  } else {
    hud.targetName.textContent = "Every site surveyed";
    hud.targetDetail.textContent = "The Reach is charted. Fine flying, surveyor.";
  }
  if (promptText) {
    hud.prompt.textContent = promptText;
    hud.prompt.style.display = "block";
  } else {
    hud.prompt.style.display = "none";
  }
  drawMinimap(hud.minimap, state);
}

const SITE_COLORS = { planet: "#6fd3ff", depot: "#ffd76a", derelict: "#c9b8a3", anomaly: "#d59cff", asteroid: "#ffb347" };

export function drawMinimap(canvas, state) {
  const ctx = canvas.getContext("2d");
  const { world, ship } = state;
  const scaleX = canvas.width / world.width;
  const scaleY = canvas.height / world.height;
  ctx.fillStyle = "#04101f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const site of world.sites) {
    if (!site.discovered) continue;
    ctx.fillStyle = site.surveyed ? "#8ff2c0" : SITE_COLORS[site.type];
    ctx.beginPath();
    ctx.arc(site.x * scaleX, site.y * scaleY, site.surveyed ? 2.5 : 3.5, 0, 6.2832);
    ctx.fill();
  }
  if (state.waypoint) {
    ctx.strokeStyle = "#ffd76a";
    ctx.strokeRect(state.waypoint.x * scaleX - 3, state.waypoint.y * scaleY - 3, 6, 6);
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ship.x * scaleX, ship.y * scaleY, 3.5, 0, 6.2832);
  ctx.fill();
  ctx.strokeStyle = "rgba(143, 227, 255, 0.5)";
  ctx.strokeRect(0.5, 0.5, canvas.width - 1, canvas.height - 1);
}
