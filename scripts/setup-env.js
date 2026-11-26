import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const INGEST_PLACEHOLDER = 'INGEST_API_KEY=change-me-to-a-long-random-string';
const JWT_PLACEHOLDER = 'JWT_SECRET=change-me-to-a-long-random-string-of-at-least-32-characters';

// Secrets
function fillBackendSecrets(target) {
  const ingestKey = randomBytes(24).toString('hex');
  const jwtSecret = randomBytes(48).toString('hex');
  const text = readFileSync(target, 'utf8')
    .replace(INGEST_PLACEHOLDER, `INGEST_API_KEY=${ingestKey}`)
    .replace(JWT_PLACEHOLDER, `JWT_SECRET=${jwtSecret}`);
  writeFileSync(target, text);
}

// Copy examples
for (const app of ['backend', 'frontend']) {
  const target = `${app}/.env`;
  if (existsSync(target)) {
    console.log(`${target} already exists - left unchanged`);
    continue;
  }
  copyFileSync(`${app}/.env.example`, target);
  if (app === 'backend') fillBackendSecrets(target);
  console.log(`created ${target}`);
}

console.log('Admin login: set ADMIN_USERNAME and ADMIN_PASSWORD_HASH in backend/.env (run: npm run hash-password)');
