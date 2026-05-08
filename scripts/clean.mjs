#!/usr/bin/env node
/**
 * Deletes Next.js / bundler caches. Fixes missing chunk (*.js), webpack module errors,
 * and devtools/RSC manifest desync after dependency or Next upgrades.
 */
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");

const targets = [
  ".next",
  ".turbo",
  "node_modules/.cache",
  ".eslintcache",
  "tsconfig.tsbuildinfo",
];

for (const rel of targets) {
  const p = join(root, rel);
  if (existsSync(p)) {
    rmSync(p, { recursive: true, force: true });
    console.warn(`removed ${rel}`);
  }
}
