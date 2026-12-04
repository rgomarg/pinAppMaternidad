import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'prisma/prisma.service';
import { HashtagService } from './hashtag.service';

// La config de jest no resuelve el alias 'prisma/...' (baseUrl); se sustituye por un mock
jest.mock('prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }), { virtual: true });

const visibleThread = { isHidden: false, deletedAt: null, owner: { blockedAt: null } };

describe('HashtagService', () => {
  let service: HashtagService;
  const prisma = { hashtag: { findMany: jest.fn() } };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [HashtagService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<HashtagService>(HashtagService);
  });

  it('busca con el texto normalizado y solo hashtags con hilos visibles', async () => {
    prisma.hashtag.findMany.mockResolvedValue([]);

    await service.search({ q: '#Cóli', limit: 10 });

    expect(prisma.hashtag.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { threads: { some: visibleThread }, name: { contains: 'coli' } },
        select: expect.objectContaining({ _count: { select: { threads: { where: visibleThread } } } }),
      }),
    );
  });

  it('sin texto no filtra por nombre (devuelve los más usados)', async () => {
    prisma.hashtag.findMany.mockResolvedValue([]);
    await service.search({ limit: 10 });
    expect(prisma.hashtag.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { threads: { some: visibleThread } } }),
    );
  });

  it('pone primero los que empiezan por el texto, luego por nº de hilos, y aplica el límite', async () => {
    prisma.hashtag.findMany.mockResolvedValue([
      { id: 1, name: 'sueno_bebe', _count: { threads: 9 } },
      { id: 2, name: 'bebe', _count: { threads: 2 } },
      { id: 3, name: 'bebes', _count: { threads: 5 } },
    ]);

    const result = await service.search({ q: 'bebe', limit: 2 });

    expect(result).toEqual([
      { id: 3, name: 'bebes', threadCount: 5 },
      { id: 2, name: 'bebe', threadCount: 2 },
    ]);
  });
});
