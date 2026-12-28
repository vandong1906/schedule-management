import { execSync } from 'node:child_process';

export default function migrate() {
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
}
