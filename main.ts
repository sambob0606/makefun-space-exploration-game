// Driftward: The Long Survey — hand-in program (Node 22, stdlib only).
// Copies game/ and screenshots/ beside this file into the output
// directory and writes dossier.json with the vendored make.fun library,
// so the judge reads exactly the game that ships in this repository.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryFiles(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  if (existsSync(join(repoRoot, "screenshots"))) {
    cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });
  }
}

function writeDossier(): void {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
}

try {
  copyEntryFiles();
  writeDossier();
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
