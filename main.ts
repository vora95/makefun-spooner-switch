// Spooner Switch entry program (Node 22, standard library only).
// The game is plain static files under game/ (game/index.html and its ES modules,
// no library, no network request). This program copies game/ and screenshots/
// beside it into /output and writes /output/dossier.json with the vendored
// make.fun library, so the judge can read the game from its screenshots and source.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The dossier house caps (gate.json): text_max_bytes shapes the dossier bytes;
// the rest refuse an entry the scorer would refuse outright.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: every cap buildDossier would refuse, listed at once ----

interface TreeEntry {
  rel: string;
  bytes: number;
  isDir: boolean;
  isLink: boolean;
}

function walkTree(root: string): TreeEntry[] {
  const found: TreeEntry[] = [];
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const dir = rel === '' ? root : join(root, rel);
    let names: string[];
    try {
      names = readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      const child = rel === '' ? name : `${rel}/${name}`;
      const st = lstatSync(join(root, child));
      found.push({ rel: child, bytes: st.size, isDir: st.isDirectory(), isLink: !st.isFile() && !st.isDirectory() });
      if (st.isDirectory()) stack.push(child);
    }
  }
  return found;
}

function isImageFile(path: string): boolean {
  const head = readFileSync(path).subarray(0, 8);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return head.equals(png) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff);
}

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line each.
 * buildDossier stops at the first; this lists them all so one run shows the full fix list.
 */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const num = (v: number): string => v.toLocaleString('en-US');

  const gameRoot = join(dir, 'game');
  if (!existsSync(gameRoot) || !lstatSync(gameRoot).isDirectory()) {
    lines.push('dossier: game/ is missing or not a directory');
  } else {
    const entries = walkTree(gameRoot);
    const files = entries.filter((e) => !e.isDir && !e.isLink);
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    for (const entry of entries) {
      if (entry.isLink) lines.push(`dossier: game/${entry.rel} is a link or special file (plain files only)`);
      if (Buffer.byteLength(entry.rel) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
        lines.push(`dossier cap: game/${entry.rel} path is ${num(Buffer.byteLength(entry.rel))} bytes (max ${num(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)})`);
      }
    }
    if (entries.length > (caps.game_max_files ?? 993)) {
      lines.push(`dossier cap: game/ has ${num(entries.length)} files and directories (max ${num(caps.game_max_files ?? 993)})`);
    }
    if (totalBytes > (caps.game_max_bytes ?? 50331648)) {
      lines.push(`dossier cap: game/ files total ${num(totalBytes)} bytes (max ${num(caps.game_max_bytes ?? 50331648)})`);
    }
    const index = files.find((f) => f.rel === 'index.html');
    if (!index) lines.push('dossier: game/index.html is missing');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      lines.push(`dossier cap: game/index.html is ${num(index.bytes)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsRoot = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsRoot) || !lstatSync(shotsRoot).isDirectory()) {
    lines.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsRoot)
      .filter((name) => !name.startsWith('.') && lstatSync(join(shotsRoot, name)).isFile())
      .sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image (first by name is the cover)');
    if (shots.length > maxShots) {
      lines.push(`dossier cap: screenshots/ has ${num(shots.length)} files (max ${num(maxShots)}): ${shots.join(', ')}`);
    }
    for (const name of shots) {
      const path = join(shotsRoot, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        lines.push(`dossier: screenshots/${name}: bad name (letters, digits and . _ -, 1-128 chars)`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        lines.push(`dossier cap: screenshots/${name} is ${num(lstatSync(path).size)} bytes (max ${num(maxShotBytes)})`);
      }
      if (!isImageFile(path)) lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }

  if (lines.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} ${lines.length === 1 ? 'reason' : 'reasons'}):`,
    ...lines.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
