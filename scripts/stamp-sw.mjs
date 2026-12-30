// Run after the build: replaces __BUILD_VERSION__ in the built sw.js with a build-time stamp, so nobody has to bump it by hand.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const file = process.argv[2] ?? 'dist/sw.js';
if (!existsSync(file)) { console.error(`No file at ${file}`); process.exit(1); }
const stamp = process.env.GITHUB_SHA?.slice(0, 8) ?? String(Date.now());
writeFileSync(file, readFileSync(file, 'utf8').replace(/__BUILD_VERSION__/g, stamp));
console.log(`Stamped ${file} with ${stamp}`);
