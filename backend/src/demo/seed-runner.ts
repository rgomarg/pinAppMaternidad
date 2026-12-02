import { Injectable } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';

// Ejecuta el mismo seed que "npx prisma db seed" (prisma/seed.ts): borra los datos y los
// vuelve a crear. Con --transpile-only no comprueba tipos y tarda unas tres veces menos.
// El comando es fijo, no incluye nada que venga de la petición.
@Injectable()
export class SeedRunner {
  async run() {
    await promisify(exec)('npx ts-node --transpile-only prisma/seed.ts', {
      cwd: process.cwd(), // el backend se arranca desde /backend
      timeout: 120_000,
      maxBuffer: 10 * 1024 * 1024,
    });
  }
}
