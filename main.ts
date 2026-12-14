// Lanternmere — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ into /output (MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json with the kit's vendored buildDossier, exactly as
// the gate rebuilds it. Deterministic: a straight copy, then the dossier.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isImage(head) {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return head.equals(png) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff);
}
function inspect(gameDir, shotsDir) {
  const problems = [];
  if (!existsSync(gameDir)) return ['dossier: game/ is missing'];
  let entries = 0, bytes = 0;
  const walk = (dir, rel) => {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const path = rel ? `${rel}/${item.name}` : item.name;
      entries += 1;
      const full = join(dir, item.name);
      const stat = lstatSync(full);
      if (!stat.isDirectory() && !stat.isFile()) problems.push(`dossier: game/${path} is not a plain file`);
      if (Buffer.byteLength(path) > caps.game_path_max_bytes) problems.push(`dossier cap: game/${path} path too long`);
      if (stat.isDirectory()) walk(full, path); else bytes += stat.size;
    }
  };
  walk(gameDir, '');
  if (entries > caps.game_max_files) problems.push(`dossier cap: game/ has ${entries} entries`);
  if (bytes > caps.game_max_bytes) problems.push(`dossier cap: game/ is ${bytes} bytes`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) problems.push('dossier: game/index.html is missing');
  else if (lstatSync(index).size > 1024 * 1024) problems.push('dossier cap: game/index.html over 1 MiB');
  if (!existsSync(shotsDir)) { problems.push('dossier: screenshots/ is missing'); return problems; }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
  if (shots.length === 0) problems.push('dossier: screenshots/ holds no image');
  if (shots.length > Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)) problems.push('dossier cap: too many screenshots');
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name} bad name`);
    const full = join(shotsDir, name);
    if (lstatSync(full).size > Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES)) {
      problems.push(`dossier cap: screenshots/${name} over ${caps.screenshots.max_bytes} bytes`);
    }
    if (!isImage(readFileSync(full).subarray(0, 8))) problems.push(`dossier: screenshots/${name} not PNG/JPEG`);
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}
const problems = inspect(join(outDir, 'game'), join(outDir, 'screenshots'));
if (problems.length) {
  console.error(`main.ts: refusing to write a dossier:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json: ${Buffer.byteLength(dossier)} bytes, game + screenshots copied to ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) { console.error(`main.ts: ${err.message}`); process.exit(1); }
  throw err;
}
