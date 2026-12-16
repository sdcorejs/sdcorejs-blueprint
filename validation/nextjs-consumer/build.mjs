import { spawnSync } from 'node:child_process';

// Default canonical origin for the local verification build only.
const build = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build', 'generated', '--webpack'], {
  stdio: 'inherit', env: { ...process.env, SITE_ORIGIN: process.env.SITE_ORIGIN ?? 'http://127.0.0.1:4321' },
});
if (build.error) throw build.error;
process.exitCode = build.status ?? 1;
