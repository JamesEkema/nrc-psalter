import { spawnSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const revision = spawnSync('git', ['rev-parse', '--short=10', 'HEAD'], { cwd: root, encoding: 'utf8' });
const build = revision.status === 0 ? revision.stdout.trim() : new Date().toISOString();
await writeFile(new URL('public/build.txt', root), build + '\n');
