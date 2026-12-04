import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'prisma/prisma.service';
import { UserService } from './user.service';

jest.mock('prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }), { virtual: true });

describe('UserService', () => {
  let service: UserService;
  const prisma = {
    user: { findUnique: jest.fn(), update: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('upgradeToPro', () => {
    it('cambia el rol de USER a PRO y devuelve el perfil', async () => {
      prisma.user.findUnique.mockResolvedValue({ role: 'USER', blockedAt: null });
      prisma.user.update.mockResolvedValue({ id: 3, role: 'PRO' });

      const result = await service.upgradeToPro(3);

      expect(prisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 3 },
          data: { role: 'PRO' },
          select: expect.objectContaining({ id: true, role: true, email: true }),
        }),
      );
      expect(result).toEqual({ id: 3, role: 'PRO' });
    });

    it('lanza 404 si el usuario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.upgradeToPro(99)).rejects.toThrow(NotFoundException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('lanza 403 si el usuario está bloqueado', async () => {
      prisma.user.findUnique.mockResolvedValue({ role: 'USER', blockedAt: new Date() });

      await expect(service.upgradeToPro(3)).rejects.toThrow(ForbiddenException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('lanza 409 si el usuario ya es PRO', async () => {
      prisma.user.findUnique.mockResolvedValue({ role: 'PRO', blockedAt: null });

      await expect(service.upgradeToPro(3)).rejects.toThrow(ConflictException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('lanza 409 si el usuario es ADMIN y no lo degrada', async () => {
      prisma.user.findUnique.mockResolvedValue({ role: 'ADMIN', blockedAt: null });

      await expect(service.upgradeToPro(1)).rejects.toThrow(ConflictException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });
  });
});
