// input.js — keyboard and mouse: thrust keys, scan and survey actions,
// and a mouse waypoint the ship can thrust toward while the button is held.

export function createInput(canvas, toWorld) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false,
    interactHeld: false,
    scanPressed: false,
    interactPressed: false,
    pointerThrust: false,
    pointerWorld: null,
    waypoint: null,
  };
  const keys = new Set();
  function refreshKeys() {
    input.left = keys.has("arrowleft") || keys.has("a");
    input.right = keys.has("arrowright") || keys.has("d");
    input.up = keys.has("arrowup") || keys.has("w");
    input.down = keys.has("arrowdown") || keys.has("s");
    input.boost = keys.has("shift");
    input.interactHeld = keys.has("e");
  }
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
    if (key === " " && !keys.has(" ")) input.scanPressed = true;
    if (key === "e" && !keys.has("e")) input.interactPressed = true;
    keys.add(key);
    refreshKeys();
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
    refreshKeys();
  });
  canvas.addEventListener("pointerdown", (event) => {
    const worldPoint = toWorld(event.clientX, event.clientY);
    input.waypoint = worldPoint;
    input.pointerThrust = true;
    updatePointerDirection(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (input.pointerThrust) updatePointerDirection(event);
  });
  window.addEventListener("pointerup", () => {
    input.pointerThrust = false;
  });
  function updatePointerDirection(event) {
    input.pointerWorld = toWorld(event.clientX, event.clientY);
  }
  return input;
}

export function consumePresses(input) {
  const presses = { scan: input.scanPressed, interact: input.interactPressed };
  input.scanPressed = false;
  input.interactPressed = false;
  return presses;
}
