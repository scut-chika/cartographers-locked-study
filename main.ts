/**
 * main.ts — entry program for "The Cartographer's Locked Study"
 * (make.fun bounty: best-escape-room-game-20261221-1600).
 *
 * Node 22, standard library only, no network. The game itself is the
 * static site in game/ beside this file (game/index.html plus its ES
 * modules); this program hands it in:
 *
 *   1. copies game/ and screenshots/ from beside this file into the
 *      output directory (process.env.MAKEFUN_OUTPUT_DIR, default /output),
 *   2. builds dossier.json there with the vendored make.fun library
 *      (vendor/makefun-game.ts, copied unchanged from the official kit),
 *      under the scorer's caps for this bounty,
 *   3. on a DossierError, prints a refusal report naming every cap or
 *      rule the entry breaks and exits 1 without writing a dossier.
 *
 * Local run:  MAKEFUN_OUTPUT_DIR=out node main.ts
 * Local play: node serve.ts   (or any static server over game/)
 */

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { closeSync, lstatSync, openSync, readdirSync, readSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES } from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot: string = fileURLToPath(new URL(".", import.meta.url));
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The scorer's caps for this bounty. text_max_bytes bounds the dossier
// text the judge reads; the rest mirror the gate's refusals: at most 4
// screenshots of at most 256 KiB each, at most 993 entries under game/,
// at most 48 MiB of game files, no game/ path over 1000 bytes.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryIntoOutput(): void {
  mkdirSync(outputDir, { recursive: true });
  // Start from a clean slate for the parts this program owns, so a stale
  // file from an earlier run can never leak into the submission.
  rmSync(join(outputDir, "game"), { recursive: true, force: true });
  rmSync(join(outputDir, "screenshots"), { recursive: true, force: true });
  rmSync(join(outputDir, "dossier.json"), { force: true });

  const gameSource: string = join(repoRoot, "game");
  if (!existsSync(gameSource)) {
    console.error("main.ts: game/ is missing beside main.ts; nothing to hand in.");
    process.exit(1);
  }
  cpSync(gameSource, join(outputDir, "game"), { recursive: true });

  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  const shotsSource: string = join(repoRoot, "screenshots");
  if (existsSync(shotsSource)) {
    cpSync(shotsSource, join(outputDir, "screenshots"), { recursive: true });
  }
}

function countFilesUnder(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const walk = (current: string): void => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full: string = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) { files++; bytes += lstatSync(full).size; }
    }
  };
  walk(dir);
  return { files, bytes };
}

function main(): void {
  copyEntryIntoOutput();
  try {
    const dossier: Uint8Array = buildDossier(outputDir, CAPS);
    writeFileSync(join(outputDir, "dossier.json"), dossier);
    const game = countFilesUnder(join(outputDir, "game"));
    const shots = countFilesUnder(join(outputDir, "screenshots"));
    console.log("The Cartographer's Locked Study — entry built.");
    console.log("  game/:        " + game.files + " files, " + game.bytes + " bytes");
    console.log("  screenshots/: " + shots.files + " files, " + shots.bytes + " bytes");
    console.log("  dossier.json: " + dossier.byteLength + " bytes (written to " + outputDir + ")");
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(refusalReport(err));
    process.exit(1);
  }
}

/**
 * buildDossier stops at the first refusal it meets. For a useful local
 * report this walks the same ground and lists every refusal: each cap
 * with the measured value, and each structural rule a file breaks.
 * Reads directory listings and each screenshot's first 8 bytes only.
 */
function collectRefusals(): string[] {
  const refusals: string[] = [];
  const num = (v: number): string => v.toLocaleString("en-US");
  const isDir = (path: string): boolean => {
    try { return lstatSync(path).isDirectory(); } catch { return false; }
  };
  const listDir = (path: string, shown: string) => {
    try { return readdirSync(path, { withFileTypes: true }); }
    catch { refusals.push("dossier: " + shown + " cannot be read"); return []; }
  };

  // ---- game/ tree -------------------------------------------------------
  const gameDir: string = join(outputDir, "game");
  const maxEntries: number = CAPS.game_max_files ?? Number.POSITIVE_INFINITY;
  const maxGameBytes: number = CAPS.game_max_bytes ?? Number.POSITIVE_INFINITY;
  const maxPathBytes: number = CAPS.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;
  if (!isDir(gameDir)) {
    refusals.push("dossier: game/ is missing or not a directory (it holds the static game, index.html at its root)");
  } else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    const entriesPerTopDir = new Map<string, number>();
    let entries = 0;
    const pending: string[] = [""];
    while (pending.length > 0) {
      const rel: string = pending.pop() as string;
      for (const entry of listDir(rel === "" ? gameDir : join(gameDir, rel), rel === "" ? "game/" : "game/" + rel + "/")) {
        const path: string = rel === "" ? entry.name : rel + "/" + entry.name;
        const pathBytes: number = Buffer.byteLength(path, "utf8");
        if (pathBytes > maxPathBytes) {
          longPaths.push("dossier cap: game/" + path + " is a path of " + num(pathBytes) + " bytes (max " + num(maxPathBytes) + ")");
        }
        entries++;
        const top: string = path.split("/")[0];
        const stat = lstatSync(join(gameDir, path));
        if (stat.isDirectory()) { directories.push(path); pending.push(path); }
        else if (stat.isFile()) files.push({ path, bytes: stat.size });
        else refusals.push("dossier: game/" + path + " is a symbolic link or special file (game/ holds plain files and directories only)");
        if (rel !== "") entriesPerTopDir.set(top, (entriesPerTopDir.get(top) ?? 0) + 1);
      }
    }
    refusals.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) {
      refusals.push("dossier cap: ... and " + num(longPaths.length - 5) + " more paths under game/ over " + num(maxPathBytes) + " bytes");
    }
    if (entries > maxEntries) {
      const busiest: string[] = [...entriesPerTopDir].sort((a, b) => b[1] - a[1]).slice(0, 3)
        .map(([top, count]) => "game/" + top + "/ (" + num(count) + ")");
      refusals.push("dossier cap: game/ has " + num(entries) + " files and directories (max " + num(maxEntries) + ")"
        + (busiest.length > 0 ? "; the most in " + busiest.join(", ") : ""));
    }
    const totalBytes: number = files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > maxGameBytes) {
      const largest: string[] = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3)
        .map((f) => "game/" + f.path + " (" + num(f.bytes) + " bytes)");
      refusals.push("dossier cap: game/'s files come to " + num(totalBytes) + " bytes (max " + num(maxGameBytes) + "); the largest: " + largest.join(", "));
    }
    const indexFile = files.find((f) => f.path === "index.html");
    if (directories.includes("index.html")) {
      refusals.push("dossier: game/index.html is a directory, not the page");
    } else if (indexFile === undefined) {
      refusals.push("dossier: game/index.html is missing (the page a browser opens, at game's root)");
    } else if (indexFile.bytes > INDEX_HTML_MAX_BYTES) {
      refusals.push("dossier cap: game/index.html is " + num(indexFile.bytes) + " bytes (max " + num(INDEX_HTML_MAX_BYTES) + ")");
    }
  }

  // ---- screenshots/ -----------------------------------------------------
  const shotsDir: string = join(outputDir, "screenshots");
  const maxShots: number = Math.min(CAPS.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes: number = Math.min(CAPS.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    refusals.push("dossier: screenshots/ is missing or not a directory (it holds the PNG or JPEG screenshots, the first by name the cover)");
  } else {
    const shots: string[] = listDir(shotsDir, "screenshots/")
      .filter((e) => e.isFile() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) refusals.push("dossier: screenshots/ holds no image (the first by name is the cover)");
    if (shots.length > maxShots) {
      refusals.push("dossier cap: screenshots/ has " + num(shots.length) + " files (max " + num(maxShots) + "): " + shots.join(", "));
    }
    const pngMagic: Buffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path: string = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        refusals.push("dossier: screenshots/" + name + ": a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -");
      }
      const bytes: number = lstatSync(path).size;
      if (bytes > maxShotBytes) {
        refusals.push("dossier cap: screenshots/" + name + " is " + num(bytes) + " bytes (max " + num(maxShotBytes) + ")");
      }
      const head: Buffer = Buffer.alloc(8);
      const fd: number = openSync(path, "r");
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      const isPng: boolean = head.equals(pngMagic);
      const isJpeg: boolean = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        refusals.push("dossier: screenshots/" + name + " is neither a PNG nor a JPEG (screenshots/ holds only the images)");
      }
    }
  }
  return refusals;
}

function refusalReport(err: DossierError): string {
  let refusals: string[] = [];
  try { refusals = collectRefusals(); } catch { /* fall back to buildDossier's own words */ }
  if (refusals.length === 0) return "main.ts: no dossier.json written: " + err.message;
  const lines: string[] = [
    "main.ts: no dossier.json written: buildDossier refuses this entry ("
      + (refusals.length === 1 ? "1 reason" : refusals.length + " reasons") + "):",
    ...refusals.map((line) => "  " + line),
    "(buildDossier stopped at the first it met: " + err.message + ")",
  ];
  return lines.join("\n");
}

main();
