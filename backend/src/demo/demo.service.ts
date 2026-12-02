import { ConflictException, ForbiddenException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { SeedRunner } from './seed-runner';

// Herramientas para las demostraciones. Solo funcionan si el servidor tiene la variable
// DEMO_RESET_KEY en backend/.env; sin ella quedan desactivadas (404).
@Injectable()
export class DemoService {
  private readonly logger = new Logger(DemoService.name);
  private running = false;

  constructor(private readonly seedRunner: SeedRunner) {}

  // ATENCIÓN: borra TODOS los datos de la base de datos y la deja como la crea el seed.
  async resetDatabase(key: string) {
    const expected = process.env.DEMO_RESET_KEY?.trim();
    if (!expected) {
      throw new NotFoundException('El reinicio de demostración no está activado');
    }
    if (!this.sameKey(key, expected)) {
      throw new ForbiddenException('Código incorrecto');
    }
    // Dos seeds a la vez se pisarían entre sí
    if (this.running) {
      throw new ConflictException('Ya hay un reinicio en marcha');
    }

    this.running = true;
    try {
      await this.seedRunner.run();
      return { reset: true };
    } catch (error) {
      this.logger.error('Falló el seed', error instanceof Error ? error.stack : String(error));
      throw new InternalServerErrorException('No se pudo reiniciar la base de datos. Revisa la consola del backend y vuelve a intentarlo.');
    } finally {
      this.running = false;
    }
  }

  private sameKey(received: string, expected: string) {
    const a = Buffer.from(received);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
