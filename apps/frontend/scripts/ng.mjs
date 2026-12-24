import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const BASE_CONFIGURATION = { serve: 'development', build: 'production' };

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const [command, ...args] = process.argv.slice(2);
const preview = process.env.PREVIEW_MODE?.toLowerCase() === 'true';
const configuration = preview ? ['--configuration', `${BASE_CONFIGURATION[command]},preview`] : [];

const { status } = spawnSync(
  process.execPath,
  ['node_modules/@angular/cli/bin/ng.js', command, ...configuration, ...args],
  { stdio: 'inherit' },
);
process.exit(status ?? 1);
