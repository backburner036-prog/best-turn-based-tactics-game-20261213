// main.ts — hand-in program for Gong Tempo (make.fun turn-based tactics).
// Copies game/ and screenshots/ from this repository to the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// with buildDossier from the kit vendor file. Node 22 stdlib only, no network,
// deterministic: sorted walk, no timestamps, identical bytes on every run.
import { chmodSync, cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Start from a clean output so stale files can never leak into the dossier.
// Never remove outDir itself: in the grader /output is a root-owned mount
// point (mode 0777) and this program runs as user 65534, which cannot
// delete, rename or chmod /output — only empty what is inside it.
mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(outDir)) {
  rmSync(join(outDir, name), { recursive: true, force: true });
}

for (const part of ["game", "screenshots"]) {
  const src = join(repoDir, part);
  const names = readdirSync(src).sort();
  if (names.length === 0) throw new Error(`main.ts: ${part}/ is empty`);
  cpSync(src, join(outDir, part), { recursive: true });
}

// cpSync carries the source modes across; the repository is read-only in
// the grader (0444 files), so normalise every output mode explicitly:
// directories 0755, files 0644.
function normaliseModes(dir: string): void {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      normaliseModes(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}
normaliseModes(outDir);

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(outDir, "dossier.json"), dossier);
chmodSync(join(outDir, "dossier.json"), 0o644);
console.log(`gong-tempo: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outDir}`);
