import { readFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve, delimiter } from 'node:path';
const root = resolve(process.cwd(), '..');
const stopFile = resolve(root, '.local/frontend-e2e.stop');
rmSync(stopFile, { force: true });
const dependencies = readFileSync(resolve(root, '.local/frontend-test.classpath'), 'utf8').trim();
const classpath = [
  resolve(root, 'target/test-classes'),
  resolve(root, 'target/classes'),
  dependencies,
].join(delimiter);
const child = spawn(
  'java',
  ['-Dfile.encoding=UTF-8', '-cp', classpath, 'com.hotelreservation.FrontendIntegrationServer'],
  { stdio: 'inherit', env: { ...process.env, DEBUG: 'false', E2E_STOP_FILE: stopFile } },
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    child.kill();
  });
child.on('exit', (code) => process.exit(code || 0));
