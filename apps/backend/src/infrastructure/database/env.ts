import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

let envLoaded = false;

export function loadEnv(): void {
  if (envLoaded) {
    return;
  }

  const candidatePaths = [
    resolve(process.cwd(), '.env.local'),
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env.local'),
    resolve(process.cwd(), '../../.env'),
  ];

  for (const envPath of candidatePaths) {
    if (existsSync(envPath)) {
      process.loadEnvFile(envPath);
    }
  }

  envLoaded = true;
}
