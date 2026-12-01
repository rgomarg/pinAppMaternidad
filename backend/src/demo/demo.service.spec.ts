import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'prisma/prisma.service';
import { SEED_ROLES } from './demo-roles';
import { DemoService } from './demo.service';

jest.mock('prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }), { virtual: true });

describe('DemoService', () => {
  let service: DemoService;
  const prisma = {
    user: { updateMany: jest.fn() },
    $transaction: jest.fn(),
  };
  const originalKey = process.env.DEMO_RESET_KEY;

  beforeEach(async () => {
    jest.resetAllMocks();
    process.env.DEMO_RESET_KEY = 'clave-demo';
    prisma.$transaction.mockImplementation((operations: Promise<unknown>[]) => Promise.all(operations));
    const module: TestingModule = await Test.createTestingModule({
      providers: [DemoService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = module.get(DemoService);
  });

  afterAll(() => {
    if (originalKey === undefined) delete process.env.DEMO_RESET_KEY;
    else process.env.DEMO_RESET_KEY = originalKey;
  });

  it('devuelve cada usuario del seed a su rol y suma los cambios reales', async () => {
    prisma.user.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValue({ count: 0 });

    await expect(service.resetRoles('clave-demo')).resolves.toEqual({ updated: 1 });

    expect(prisma.user.updateMany).toHaveBeenCalledTimes(Object.keys(SEED_ROLES).length);
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { email: 'laura.pro@example.com', role: { not: 'USER' } },
      data: { role: 'USER' },
    });
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { email: 'marta.pro@example.com', role: { not: 'PRO' } },
      data: { role: 'PRO' },
    });
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { email: 'admin@example.com', role: { not: 'ADMIN' } },
      data: { role: 'ADMIN' },
    });
  });

  it('lanza 403 con un código incorrecto y no modifica nada', async () => {
    await expect(service.resetRoles('otra-clave')).rejects.toThrow(ForbiddenException);
    await expect(service.resetRoles('')).rejects.toThrow(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('lanza 404 si DEMO_RESET_KEY no está configurada (función desactivada)', async () => {
    delete process.env.DEMO_RESET_KEY;

    await expect(service.resetRoles('clave-demo')).rejects.toThrow(NotFoundException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
