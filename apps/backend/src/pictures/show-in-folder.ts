import { spawn } from 'node:child_process';
import { dirname } from 'node:path';

/** Opens the file explorer of the machine running the backend. */
export function showInFolder(path: string): void {
  const [command, args] =
    process.platform === 'win32'
      ? ['explorer.exe', [`/select,"${path}"`]]
      : process.platform === 'darwin'
        ? ['open', ['-R', path]]
        : ['xdg-open', [dirname(path)]];
  spawn(command, args, { detached: true, stdio: 'ignore', windowsVerbatimArguments: true })
    .on('error', () => undefined)
    .unref();
}
