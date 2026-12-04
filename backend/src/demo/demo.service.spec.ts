import { ConflictException, ForbiddenException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DemoService } from './demo.service';
import { SeedRunner } from './seed-runner';

// El seed real borra la base de datos: en los tests siempre se sustituye
describe('DemoService', () => {
  let service: DemoService;
  const seedRunner = { run: jest.fn() };
  const originalKey = process.env.DEMO_RESET_KEY;

  beforeEach(async () => {
    jest.resetAllMocks();
    process.env.DEMO_RESET_KEY = 'clave-demo';
    const module: TestingModule = await Test.createTestingModule({
      providers: [DemoService, { provide: SeedRunner, useValue: seedRunner }],
    }).compile();
    service = module.get(DemoService);
  });

  afterAll(() => {
    if (originalKey === undefined) delete process.env.DEMO_RESET_KEY;
    else process.env.DEMO_RESET_KEY = originalKey;
  });

  it('ejecuta el seed con el código correcto', async () => {
    await expect(service.resetDatabase('clave-demo')).resolves.toEqual({ reset: true });
    expect(seedRunner.run).toHaveBeenCalledTimes(1);
  });

  it('lanza 403 con un código incorrecto y no toca la base de datos', async () => {
    await expect(service.resetDatabase('otra-clave')).rejects.toThrow(ForbiddenException);
    await expect(service.resetDatabase('')).rejects.toThrow(ForbiddenException);
    expect(seedRunner.run).not.toHaveBeenCalled();
  });

  it('lanza 404 si DEMO_RESET_KEY no está configurada (función desactivada)', async () => {
    delete process.env.DEMO_RESET_KEY;

    await expect(service.resetDatabase('clave-demo')).rejects.toThrow(NotFoundException);
    expect(seedRunner.run).not.toHaveBeenCalled();
  });

  it('no permite dos reinicios a la vez', async () => {
    let finish: () => void = () => {};
    seedRunner.run.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));

    const first = service.resetDatabase('clave-demo');
    await expect(service.resetDatabase('clave-demo')).rejects.toThrow(ConflictException);
    finish();

    await expect(first).resolves.toEqual({ reset: true });
    expect(seedRunner.run).toHaveBeenCalledTimes(1);
  });

  it('si el seed falla devuelve error y permite reintentar', async () => {
    seedRunner.run.mockRejectedValueOnce(new Error('fallo'));

    await expect(service.resetDatabase('clave-demo')).rejects.toThrow(InternalServerErrorException);
    await expect(service.resetDatabase('clave-demo')).resolves.toEqual({ reset: true });
  });
});
