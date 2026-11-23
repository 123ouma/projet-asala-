import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Let Java close PostgreSQL before Windows terminates the process tree.
export default async function teardown() {
  writeFileSync(resolve(process.cwd(), '../.local/frontend-e2e.stop'), 'stop');
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      await fetch('http://localhost:18080/v3/api-docs', { signal: AbortSignal.timeout(500) });
    } catch {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('Le serveur de test ne s’est pas arrêté proprement.');
}
