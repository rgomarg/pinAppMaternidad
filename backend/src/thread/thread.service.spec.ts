import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'prisma/prisma.service';
import { ThreadService } from './thread.service';

// La config de jest no resuelve el alias 'prisma/...' (baseUrl); se sustituye por un mock
jest.mock('prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }), { virtual: true });

// Autor mínimo que devuelve Prisma: formatAuthor une nombre y apellido
const author = { id: 1, name: 'Ana', surname: null };

describe('ThreadService', () => {
  let service: ThreadService;
  const prisma = {
    $transaction: jest.fn(),
    thread: { findMany: jest.fn(), count: jest.fn(), findFirst: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn() },
    user: { findUnique: jest.fn() },
    tag: { count: jest.fn() },
    hashtag: { createMany: jest.fn() },
    report: { findMany: jest.fn() },
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    prisma.thread.create.mockResolvedValue({ owner: author });
    prisma.thread.update.mockResolvedValue({ owner: author });
    const module: TestingModule = await Test.createTestingModule({
      providers: [ThreadService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<ThreadService>(ThreadService);
  });

  describe('findAll', () => {
    it('pagina, filtra por tag y aplana el contador de mensajes', async () => {
      prisma.$transaction.mockResolvedValue([[{ id: 1, title: 'Hilo', owner: author, _count: { messages: 3 } }], 21]);

      const result = await service.findAll({ tagId: 2, page: 2, limit: 10 });

      expect(prisma.thread.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isHidden: false, deletedAt: null, owner: { blockedAt: null }, tags: { some: { id: 2 } } },
          skip: 10,
          take: 10,
        }),
      );
      expect(result).toEqual({ items: [{ id: 1, title: 'Hilo', owner: { ...author, name: 'Ana' }, messageCount: 3 }], page: 2, limit: 10, total: 21 });
    });

    it('filtra por hashtag normalizado y lo combina con el tag', async () => {
      prisma.$transaction.mockResolvedValue([[], 0]);

      await service.findAll({ tagId: 2, hashtag: '#Cólicos', page: 1, limit: 20 });

      expect(prisma.thread.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            isHidden: false,
            deletedAt: null,
            owner: { blockedAt: null },
            tags: { some: { id: 2 } },
            hashtags: { some: { name: 'colicos' } },
          },
        }),
      );
    });

    it('ignora un hashtag que queda vacío al normalizarlo', async () => {
      prisma.$transaction.mockResolvedValue([[], 0]);
      await service.findAll({ hashtag: '#', page: 1, limit: 20 });
      expect(prisma.thread.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { isHidden: false, deletedAt: null, owner: { blockedAt: null } } }),
      );
    });
  });

  describe('findOne', () => {
    it('solo busca hilos visibles: no eliminados ni de autores bloqueados', async () => {
      prisma.thread.findFirst.mockResolvedValue({ id: 1, owner: author, messages: [] });
      await service.findOne(1);
      expect(prisma.thread.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1, isHidden: false, deletedAt: null, owner: { blockedAt: null } },
          select: expect.objectContaining({
            messages: expect.objectContaining({ where: { isHidden: false, deletedAt: null, author: { blockedAt: null } } }),
          }),
        }),
      );
    });

    it('lanza NotFound si el hilo no existe o está oculto', async () => {
      prisma.thread.findFirst.mockResolvedValue(null);
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });

    it('devuelve los mensajes en árbol con likedByMe', async () => {
      prisma.thread.findFirst.mockResolvedValue({
        id: 1,
        owner: author,
        messages: [
          { id: 10, parentId: null, author, likes: [{ userId: 7 }] },
          { id: 11, parentId: 10, author, likes: [] },
        ],
      });
      prisma.report.findMany.mockResolvedValue([]);

      const result = await service.findOne(1, 7);

      expect(result.messageCount).toBe(2);
      expect(result.messages).toEqual([
        {
          id: 10,
          parentId: null,
          author,
          likedByMe: true,
          reportedByMe: false,
          replies: [{ id: 11, parentId: 10, author, likedByMe: false, reportedByMe: false, replies: [] }],
        },
      ]);
    });
  });

  describe('create', () => {
    it('lanza NotFound si el usuario no existe', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.create({ title: 't', content: 'c', ownerId: 9, tagIds: [1] })).rejects.toThrow(NotFoundException);
      expect(prisma.thread.create).not.toHaveBeenCalled();
    });

    it('lanza BadRequest si algún tag no existe', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1 });
      prisma.tag.count.mockResolvedValue(1);
      await expect(service.create({ title: 't', content: 'c', ownerId: 1, tagIds: [1, 2] })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('lanza Forbidden si el usuario está bloqueado', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1, blockedAt: new Date() });
      await expect(service.create({ title: 't', content: 'c', ownerId: 1, tagIds: [1] })).rejects.toThrow(ForbiddenException);
      expect(prisma.thread.create).not.toHaveBeenCalled();
    });

    it('conecta los tags al crear el hilo', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1 });
      prisma.tag.count.mockResolvedValue(2);

      await service.create({ title: 't', content: 'c', ownerId: 1, tagIds: [1, 2] });

      expect(prisma.thread.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { title: 't', content: 'c', ownerId: 1, tags: { connect: [{ id: 1 }, { id: 2 }] } },
        }),
      );
      expect(prisma.hashtag.createMany).not.toHaveBeenCalled();
    });

    it('crea y conecta los hashtags escritos en el texto', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: 1 });
      prisma.tag.count.mockResolvedValue(1);

      await service.create({ title: 't', content: 'Ayuda con #Cólicos y #porteo', ownerId: 1, tagIds: [1] });

      expect(prisma.hashtag.createMany).toHaveBeenCalledWith({
        data: [{ name: 'colicos' }, { name: 'porteo' }],
        skipDuplicates: true,
      });
      expect(prisma.thread.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ hashtags: { connect: [{ name: 'colicos' }, { name: 'porteo' }] } }),
        }),
      );
    });
  });

  describe('update y remove', () => {
    it('lanza Forbidden si quien edita no es el dueño', async () => {
      prisma.thread.findFirst.mockResolvedValue({ ownerId: 1 });
      await expect(service.update(5, { ownerId: 2, title: 'x' })).rejects.toThrow(ForbiddenException);
      expect(prisma.thread.update).not.toHaveBeenCalled();
    });

    it('reemplaza los tags al editar', async () => {
      prisma.thread.findFirst.mockResolvedValue({ ownerId: 1 });
      prisma.tag.count.mockResolvedValue(1);

      await service.update(5, { ownerId: 1, tagIds: [3] });

      expect(prisma.thread.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 5 }, data: expect.objectContaining({ tags: { set: [{ id: 3 }] } }) }),
      );
    });

    it('recalcula los hashtags si cambia el texto', async () => {
      prisma.thread.findFirst.mockResolvedValue({ ownerId: 1 });

      await service.update(5, { ownerId: 1, content: 'Ahora sin hashtags' });

      expect(prisma.thread.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ hashtags: { set: [] } }) }),
      );
    });

    it('no toca los hashtags si no cambia el texto', async () => {
      prisma.thread.findFirst.mockResolvedValue({ ownerId: 1 });
      await service.update(5, { ownerId: 1, title: 'Nuevo título' });
      expect(prisma.thread.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ hashtags: undefined }) }),
      );
    });

    it('lanza Forbidden si quien borra no es el dueño', async () => {
      prisma.thread.findFirst.mockResolvedValue({ ownerId: 1 });
      await expect(service.remove(5, 2)).rejects.toThrow(ForbiddenException);
      expect(prisma.thread.delete).not.toHaveBeenCalled();
    });

    it('hace borrado lógico del hilo si es el dueño (nunca borrado físico)', async () => {
      prisma.thread.findFirst.mockResolvedValue({ ownerId: 1 });
      await service.remove(5, 1);
      expect(prisma.thread.update).toHaveBeenCalledWith({ where: { id: 5 }, data: { deletedAt: expect.any(Date) } });
      expect(prisma.thread.delete).not.toHaveBeenCalled();
    });
  });
});
