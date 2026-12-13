// main.ts — hand-in program for Gong Tempo (make.fun turn-based tactics).
// Copies game/ and screenshots/ from this repository to the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// with buildDossier from the kit vendor file. Node 22 stdlib only, no network,
// deterministic: sorted walk, no timestamps, identical bytes on every run.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Start from a clean output so stale files can never leak into the dossier.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

for (const part of ["game", "screenshots"]) {
  const src = join(repoDir, part);
  const names = readdirSync(src).sort();
  if (names.length === 0) throw new Error(`main.ts: ${part}/ is empty`);
  cpSync(src, join(outDir, part), { recursive: true });
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(outDir, "dossier.json"), dossier);
console.log(`gong-tempo: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outDir}`);
