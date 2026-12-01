import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { PrismaService } from 'prisma/prisma.service';
import { SEED_ROLES } from './demo-roles';

// Herramientas para las demostraciones. Solo funcionan si el servidor tiene la variable
// DEMO_RESET_KEY en backend/.env; sin ella quedan desactivadas (404).
@Injectable()
export class DemoService {
  constructor(private readonly prisma: PrismaService) {}

  // Devuelve a cada usuario del seed al rol con el que se creó. No toca a usuarios que no
  // estén en el seed ni otros datos (bloqueos, hijos...). Devuelve cuántos roles cambiaron.
  async resetRoles(key: string) {
    const expected = process.env.DEMO_RESET_KEY?.trim();
    if (!expected) {
      throw new NotFoundException('El reinicio de demostración no está activado');
    }
    if (!this.sameKey(key, expected)) {
      throw new ForbiddenException('Código incorrecto');
    }

    const results = await this.prisma.$transaction(
      Object.entries(SEED_ROLES).map(([email, role]) =>
        this.prisma.user.updateMany({
          where: { email, role: { not: role } },
          data: { role },
        }),
      ),
    );
    return { updated: results.reduce((total, result) => total + result.count, 0) };
  }

  private sameKey(received: string, expected: string) {
    const a = Buffer.from(received);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
