import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';

const BASE_CONFIGURATION = { serve: 'development', build: 'production' };

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const [command, ...args] = process.argv.slice(2);
const preview = process.env.PREVIEW_MODE?.toLowerCase() === 'true';
if (preview) {
  const { configuration = BASE_CONFIGURATION[command] } = parseArgs({
    args,
    strict: false,
    options: { configuration: { type: 'string', short: 'c' } },
  }).values;
  // The Angular CLI only keeps the last configuration option.
  args.push('--configuration', `${configuration},preview`);
}

const { status } = spawnSync(
  process.execPath,
  ['node_modules/@angular/cli/bin/ng.js', command, ...args],
  { stdio: 'inherit' },
);
process.exit(status ?? 1);
