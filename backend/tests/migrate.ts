import { execSync } from 'node:child_process';

/** Creates the test database if needed and brings it up to date, once per test run. */
export default function migrate() {
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
}
