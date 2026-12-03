import { execFileSync } from 'node:child_process';
import { copyFile, cp, mkdir, rm } from 'node:fs/promises';

const base = '/alur/';
const source = new URL('../apps/alur-workflow/dist/', import.meta.url);
const output = new URL('../dist/alur/', import.meta.url);

execFileSync(process.execPath, [
  process.env.npm_execpath,
  'run', 'build', '--workspace', 'alur-workflow', '--', '--base', base,
], { stdio: 'inherit' });

await rm(output, { recursive: true, force: true });
await cp(source, output, { recursive: true });
await mkdir(new URL('form/', output));
await copyFile(new URL('index.html', output), new URL('form/index.html', output));

// Publish verified artifact packages under the same admin-protected /alur route.
await import('./build-artifacts.mjs');

// Bake the owner-only Tempa geometry candidate on the existing free build worker.
await import('./build-tempa.mjs');

// Publish hash metadata only; MAN payloads remain in the existing private store.
const {buildPreservedReview}=await import('./build-preserved-review.mjs');
await buildPreservedReview(new URL('../',import.meta.url).pathname);
const {buildObjectReview}=await import('./build-object-review.mjs');
await buildObjectReview(new URL('../',import.meta.url).pathname);
const {buildRoomMetadata}=await import('./build-room-metadata.mjs');
await buildRoomMetadata(new URL('../',import.meta.url).pathname);
