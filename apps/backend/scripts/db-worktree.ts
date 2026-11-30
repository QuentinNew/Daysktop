import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Point this worktree at its own Postgres database.
//
// One shared Postgres container (localhost:5432, started from the main
// worktree's docker-compose.yml), one database per worktree:
//   - the main worktree keeps the original "daysktop" database
//   - every other worktree gets "daysktop_<worktree-dir-name>"
// Override with DB_NAME=<name> npm run db:worktree
//
// Safe to re-run: creates the database if missing, rewrites only the
// DATABASE_URL line in apps/backend/.env, then applies migrations + seed.

function fail(message: string, stderr?: string | null): never {
  console.error(message);
  if (stderr) console.error(stderr);
  process.exit(1);
}

function git(args: string[]): string {
  const res = spawnSync('git', args, { encoding: 'utf8' });
  if (res.status !== 0) fail(`git ${args.join(' ')} failed`, res.stderr);
  return res.stdout.trim();
}

const normalizePath = (p: string) => p.replace(/\\/g, '/').toLowerCase();

const root = git(['rev-parse', '--show-toplevel']);
// First entry of `git worktree list` is the main worktree. All docker compose
// commands target its project directory so every worktree shares the same
// container and volume instead of starting its own on port 5432.
const mainWorktree = git(['worktree', 'list', '--porcelain'])
  .split('\n')
  .find((line) => line.startsWith('worktree '))!
  .slice('worktree '.length);

let db = process.env.DB_NAME;
if (!db) {
  if (normalizePath(root) === normalizePath(mainWorktree)) {
    db = 'daysktop';
  } else {
    const slug =
      path
        .basename(normalizePath(root))
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_{2,}/g, '_')
        .slice(0, 40) || 'wt';
    db = `daysktop_${slug}`;
  }
} else if (!/^[a-z_][a-z0-9_]{0,62}$/.test(db)) {
  fail(
    `Invalid DB_NAME "${db}": must be a lowercase PostgreSQL identifier ` +
      '(start with a letter or underscore, then letters/digits/underscores, at most 63 bytes).',
  );
}

console.log(`Worktree : ${root}`);
console.log(`Database : ${db}`);

function compose(args: string[], capture = false): string {
  const res = spawnSync('docker', ['compose', '--project-directory', mainWorktree, ...args], {
    cwd: root,
    encoding: 'utf8',
  });
  if (res.status !== 0) fail(`docker compose ${args.join(' ')} failed`, res.stderr);
  if (!capture && res.stdout) process.stdout.write(res.stdout);
  return res.stdout ?? '';
}

compose(['up', '-d', 'postgres']);

const exists = compose(
  ['exec', '-T', 'postgres', 'psql', '-U', 'daysktop', '-d', 'postgres', '-tAc', `SELECT 1 FROM pg_database WHERE datname = '${db}'`],
  true,
).trim();
if (exists !== '1') {
  compose(['exec', '-T', 'postgres', 'createdb', '-U', 'daysktop', db]);
  console.log(`Created database "${db}"`);
}

const envFile = path.join(root, 'apps', 'backend', '.env');
const lines = existsSync(envFile) ? readFileSync(envFile, 'utf8').split('\n') : [];
const kept = lines.filter((line) => !line.startsWith('DATABASE_URL='));
while (kept.length > 0 && kept[kept.length - 1] === '') kept.pop();
kept.push(`DATABASE_URL="postgresql://daysktop:daysktop@localhost:5432/${db}?schema=public"`);
writeFileSync(envFile, kept.join('\n') + '\n');
console.log('Updated apps/backend/.env');

const backendDir = path.join(root, 'apps', 'backend');
if (!existsSync(path.join(backendDir, 'node_modules'))) {
  fail('apps/backend/node_modules is missing: run npm install there, then re-run this script.');
}

function npx(args: string[]): void {
  const res =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/c', 'npx', ...args], { cwd: backendDir, stdio: 'inherit' })
      : spawnSync('npx', args, { cwd: backendDir, stdio: 'inherit' });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

npx(['prisma', 'migrate', 'deploy']);
npx(['prisma', 'db', 'seed']);
console.log(`Done. This worktree's backend now uses database "${db}".`);
